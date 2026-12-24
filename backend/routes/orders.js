const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const FraudLog = require('../models/FraudLog');
const { evaluateOrderFraud } = require('../utils/fraudEngine');
const { protect, optionalAuth } = require('../middleware/auth');
const { orderCreateLimiter, paymentActionLimiter } = require('../middleware/otpRateLimiter');
const { validateStatusTransition } = require('../utils/orderStatusRules');
const { sendOrderConfirmation } = require('../utils/mailer');
const { devErrorDetail } = require('../utils/securityHelpers');
const {
  getRazorpayConfig,
  getRazorpayClient,
  toPaise,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} = require('../utils/razorpayService');

const router = express.Router();

/**
 * Helper to check valid MongoDB ObjectId
 */
function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);
}

/**
 * Format order for frontend compatibility
 */
function formatOrderResponse(orderDoc) {
  const obj = orderDoc.toObject ? orderDoc.toObject() : orderDoc;
  const created = new Date(obj.createdAt || Date.now());
  const dateFormatted = created.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const safeItems = (obj.items || []).map((item) => ({
    productId: item.productId || 'prod-unknown',
    name: item.name || 'Electronics Product',
    slug: item.slug || '',
    price: Number(item.price) || 0,
    quantity: Number(item.quantity) || 1,
    image: item.image || '',
    condition: item.condition || 'Verified',
  }));

  return {
    ...obj,
    id: obj._id ? obj._id.toString() : obj.orderNumber,
    date: dateFormatted,
    status: obj.orderStatus || 'Processing',
    items: safeItems,
    shipping: obj.deliveryCharge !== undefined ? obj.deliveryCharge : (obj.shipping || 0),
    deliveryCharge: obj.deliveryCharge !== undefined ? obj.deliveryCharge : (obj.shipping || 0),
    paymentStatus: obj.paymentStatus || 'Pending',
    paymentMethod: obj.paymentMethod || 'Cash on Delivery',
    paymentProvider: obj.paymentProvider || 'cod',
    razorpayOrderId: obj.razorpayOrderId || '',
    razorpayPaymentId: obj.razorpayPaymentId || '',
    transactionReference: obj.transactionReference || obj.razorpayPaymentId || '',
  };
}

/**
 * Validates checkout inputs and computes authoritative server-side totals from MongoDB.
 */
async function validateAndCalculateOrder({ items, shippingAddress, couponCode, user }) {
  if (!Array.isArray(items) || items.length === 0) {
    return { errorStatus: 400, errorMessage: 'Order must contain at least one item.' };
  }

  if (!shippingAddress || typeof shippingAddress !== 'object') {
    return { errorStatus: 400, errorMessage: 'Shipping address is required.' };
  }

  const { fullName, street, city, state, pinCode, phone } = shippingAddress;

  if (
    typeof fullName !== 'string' ||
    typeof street !== 'string' ||
    typeof city !== 'string' ||
    typeof state !== 'string'
  ) {
    return { errorStatus: 400, errorMessage: 'Shipping address fields must be valid text values.' };
  }

  if (fullName.trim().length < 2) {
    return { errorStatus: 400, errorMessage: 'Valid recipient full name is required (min 2 characters).' };
  }
  if (!street.trim()) {
    return { errorStatus: 400, errorMessage: 'Street address is required.' };
  }
  if (!city.trim()) {
    return { errorStatus: 400, errorMessage: 'City is required.' };
  }
  if (!state.trim()) {
    return { errorStatus: 400, errorMessage: 'State is required.' };
  }

  if (
    (pinCode !== undefined && typeof pinCode !== 'string' && typeof pinCode !== 'number') ||
    (phone !== undefined && typeof phone !== 'string' && typeof phone !== 'number')
  ) {
    return { errorStatus: 400, errorMessage: 'PIN code and phone must be valid values.' };
  }

  const cleanPin = String(pinCode || '').replace(/\D/g, '');
  if (cleanPin.length !== 6) {
    return { errorStatus: 400, errorMessage: 'A valid 6-digit PIN code is required.' };
  }

  const cleanPhone = String(phone || '').replace(/\D/g, '');
  if (cleanPhone.length < 10) {
    return { errorStatus: 400, errorMessage: 'A valid 10-digit phone number is required.' };
  }

  const customerEmail = user.email.trim().toLowerCase();

  const verifiedItems = [];
  let calculatedSubtotal = 0;
  let calculatedOriginalSubtotal = 0;

  for (const item of items) {
    const pId = item.productId || item.id || item._id;
    const slug = item.slug;
    const quantity = parseInt(item.quantity, 10);

    if (!quantity || quantity < 1) {
      return {
        errorStatus: 400,
        errorMessage: `Invalid quantity for item ${pId || slug || 'unknown'}. Must be at least 1.`,
      };
    }

    const orConditions = [];
    if (pId && isValidObjectId(pId)) {
      orConditions.push({ _id: pId });
    }
    if (pId) {
      orConditions.push({ originalId: pId });
      orConditions.push({ slug: pId });
    }
    if (slug) {
      orConditions.push({ slug });
    }

    const product = await Product.findOne({ $or: orConditions });
    if (!product) {
      return {
        errorStatus: 404,
        errorMessage: `Product "${item.name || pId || slug}" was not found in catalog.`,
      };
    }

    if (product.stock < quantity) {
      return {
        errorStatus: 400,
        errorMessage: `Product "${product.name}" has only ${product.stock} units in stock, but ${quantity} were requested.`,
      };
    }

    const serverPrice = product.price;
    const serverOriginalPrice = product.originalPrice || product.price;

    calculatedSubtotal += serverPrice * quantity;
    calculatedOriginalSubtotal += serverOriginalPrice * quantity;

    verifiedItems.push({
      dbId: product._id,
      productId: product.originalId || product._id.toString(),
      name: product.name,
      slug: product.slug,
      price: serverPrice,
      quantity,
      image: Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : '',
      condition: product.condition || 'Brand New',
    });
  }

  const productDiscount =
    calculatedOriginalSubtotal > calculatedSubtotal
      ? calculatedOriginalSubtotal - calculatedSubtotal
      : 0;

  let appliedCoupon = null;
  let couponDiscount = 0;
  const submittedCouponCode = couponCode ? String(couponCode).trim().toUpperCase() : '';

  if (submittedCouponCode) {
    const foundCoupon = await Coupon.findOne({ code: submittedCouponCode });
    if (
      foundCoupon &&
      foundCoupon.isActive &&
      new Date() < new Date(foundCoupon.expiryDate) &&
      foundCoupon.usedCount < foundCoupon.usageLimit &&
      calculatedSubtotal >= (foundCoupon.minOrderValue || 0)
    ) {
      const timesUsed = (foundCoupon.usedBy || []).filter(
        (u) =>
          (user && u.userId && u.userId.toString() === user._id.toString()) ||
          (u.email && u.email === customerEmail)
      ).length;

      if (timesUsed < (foundCoupon.userUsageLimit || 1)) {
        appliedCoupon = foundCoupon;
        if (foundCoupon.discountType === 'percentage') {
          couponDiscount = Math.round((calculatedSubtotal * foundCoupon.discountValue) / 100);
          if (foundCoupon.maxDiscountLimit && foundCoupon.maxDiscountLimit > 0) {
            couponDiscount = Math.min(couponDiscount, foundCoupon.maxDiscountLimit);
          }
        } else {
          couponDiscount = Math.min(foundCoupon.discountValue, calculatedSubtotal);
        }
      }
    }
  }

  const deliveryCharge = calculatedSubtotal > 999 || calculatedSubtotal === 0 ? 0 : 99;
  const totalAmount = Math.max(0, calculatedSubtotal - couponDiscount) + deliveryCharge;

  return {
    customerEmail,
    cleanShippingAddress: {
      fullName: fullName.trim(),
      street: street.trim(),
      city: city.trim(),
      state: state.trim(),
      pinCode: cleanPin,
      phone: cleanPhone,
    },
    verifiedItems,
    calculatedSubtotal,
    productDiscount,
    appliedCoupon,
    couponDiscount,
    deliveryCharge,
    totalAmount,
  };
}

/**
 * Atomically decrements stock for a list of items with rollback on any shortfall.
 */
async function reserveStockAtomically(items) {
  const decremented = [];
  for (const item of items) {
    const queryFilter = item.dbId
      ? { _id: item.dbId, stock: { $gte: item.quantity } }
      : {
          $or: [{ originalId: item.productId }, { slug: item.slug }],
          stock: { $gte: item.quantity },
        };

    const updated = await Product.findOneAndUpdate(
      queryFilter,
      { $inc: { stock: -item.quantity } },
      { new: true }
    );

    if (!updated) {
      for (const dec of decremented) {
        await Product.findByIdAndUpdate(dec._id, { $inc: { stock: dec.quantity } });
      }
      return {
        success: false,
        message: `Stock reservation failed for "${item.name}". Insufficient inventory available.`,
      };
    }

    decremented.push({ _id: updated._id, quantity: item.quantity });
  }

  return { success: true, decremented };
}

/**
 * Restores stock for all items in an order.
 */
async function restoreStockForItems(items) {
  for (const item of items || []) {
    await Product.findOneAndUpdate(
      { $or: [{ originalId: item.productId }, { slug: item.slug }] },
      { $inc: { stock: item.quantity } }
    );
  }
}

/**
 * Generates a unique ElectroMart order number.
 */
async function generateUniqueOrderNumber() {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  let orderNumber = '';
  let isUnique = false;
  let attempts = 0;

  while (!isUnique && attempts < 10) {
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    orderNumber = `EM-${dateStr}-${randomPart}`;
    const existing = await Order.findOne({ orderNumber });
    if (!existing) {
      isUnique = true;
    }
    attempts++;
  }

  if (!isUnique) {
    orderNumber = `EM-${dateStr}-${Date.now().toString().slice(-4)}`;
  }

  return { orderNumber, dateStr };
}

/**
 * Idempotently records coupon redemption and dispatches confirmation email once an order is finalized.
 */
async function finalizeCouponAndEmail(order, appliedCoupon = null) {
  if (!order.couponRecorded && order.couponCode) {
    const couponDoc = appliedCoupon || (await Coupon.findOne({ code: order.couponCode }));
    if (couponDoc) {
      await Coupon.findByIdAndUpdate(couponDoc._id, {
        $inc: { usedCount: 1 },
        $push: {
          usedBy: {
            userId: order.user,
            email: order.customerEmail,
            usedAt: new Date(),
          },
        },
      });
    }
    order.couponRecorded = true;
  }

  if (!order.confirmationEmailSent) {
    order.confirmationEmailSent = true;
    sendOrderConfirmation(order, order.customerEmail, order.customerName).catch((mailErr) => {
      console.error('[SMTP ORDER ERROR] Could not dispatch order confirmation email:', mailErr.message);
    });
  }
}

/**
 * Marks a Razorpay order as Paid + Confirmed idempotently and ensures inventory is reserved.
 */
async function markRazorpayOrderPaid(order, { razorpayPaymentId, eventLabel = 'Payment Verified via Razorpay' }) {
  if (order.paymentStatus === 'Paid' && order.razorpayPaymentId === razorpayPaymentId) {
    return { alreadyPaid: true, stockConflict: false };
  }

  if (!order.stockReserved) {
    const reservation = await reserveStockAtomically(order.items);
    if (!reservation.success) {
      return { alreadyPaid: false, stockConflict: true, message: reservation.message };
    }
    order.stockReserved = true;
  }

  order.paymentStatus = 'Paid';
  order.paymentProvider = 'razorpay';
  order.paymentMethod = 'Razorpay Online';
  order.razorpayPaymentId = razorpayPaymentId;
  order.transactionReference = razorpayPaymentId;
  order.paidAt = order.paidAt || new Date();
  order.paymentFailureReason = '';

  if (order.orderStatus === 'Processing') {
    order.orderStatus = 'Confirmed';
  }

  if (!Array.isArray(order.trackingEvents)) {
    order.trackingEvents = [];
  }
  order.trackingEvents.push({
    status: order.orderStatus,
    title: eventLabel,
    description: `Online payment verified (Ref: ${razorpayPaymentId}). Order confirmed for dispatch.`,
    location: `${order.shippingAddress?.city || 'Mumbai'}, ${order.shippingAddress?.state || 'Maharashtra'}`,
    timestamp: new Date(),
  });

  await finalizeCouponAndEmail(order);
  await order.save();

  return { alreadyPaid: false, stockConflict: false };
}

/**
 * @route   POST /api/orders
 * @desc    Create a Cash on Delivery (COD) order with server-side price calculation and stock validation
 * @access  Private (Authenticated customers only)
 */
router.post('/', protect, orderCreateLimiter, async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod, couponCode, idempotencyKey } = req.body || {};

    const authenticatedUser = req.user;
    if (!authenticatedUser) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in to place your order.',
      });
    }

    const cleanIdempotencyKey =
      typeof idempotencyKey === 'string' && idempotencyKey.trim()
        ? idempotencyKey.trim().slice(0, 100)
        : '';

    if (cleanIdempotencyKey) {
      const existingOrder = await Order.findOne({
        user: authenticatedUser._id,
        idempotencyKey: cleanIdempotencyKey,
      });
      if (existingOrder) {
        return res.status(200).json({
          success: true,
          duplicate: true,
          message: 'Order already created.',
          order: formatOrderResponse(existingOrder),
        });
      }
    }

    // Strict payment method guard: online payments must go through Razorpay order + HMAC verification
    const normalizedMethod = String(paymentMethod || 'Cash on Delivery').trim().toLowerCase();
    const isCod =
      normalizedMethod === 'cod' ||
      normalizedMethod === 'cash on delivery' ||
      normalizedMethod.includes('cash on delivery');

    if (!isCod) {
      return res.status(400).json({
        success: false,
        message: 'Online payments must be completed and verified via Razorpay Checkout.',
      });
    }

    const calc = await validateAndCalculateOrder({
      items,
      shippingAddress,
      couponCode,
      user: authenticatedUser,
    });

    if (calc.errorStatus) {
      return res.status(calc.errorStatus).json({
        success: false,
        message: calc.errorMessage,
      });
    }

    const reservation = await reserveStockAtomically(calc.verifiedItems);
    if (!reservation.success) {
      return res.status(400).json({
        success: false,
        message: reservation.message,
      });
    }

    const { orderNumber, dateStr } = await generateUniqueOrderNumber();

    const fraudEvaluation = await evaluateOrderFraud({
      user: authenticatedUser,
      customerEmail: calc.customerEmail,
      customerPhone: calc.cleanShippingAddress.phone,
      items: calc.verifiedItems,
      totalAmount: calc.totalAmount,
      shippingAddress: calc.cleanShippingAddress,
    });

    const newOrder = new Order({
      orderNumber,
      user: authenticatedUser._id,
      customerName: calc.cleanShippingAddress.fullName,
      customerEmail: calc.customerEmail,
      customerPhone: calc.cleanShippingAddress.phone,
      items: calc.verifiedItems.map(({ dbId, ...rest }) => rest),
      shippingAddress: calc.cleanShippingAddress,
      subtotal: calc.calculatedSubtotal,
      discount: calc.productDiscount + calc.couponDiscount,
      couponCode: calc.appliedCoupon ? calc.appliedCoupon.code : '',
      couponDiscount: calc.couponDiscount,
      deliveryCharge: calc.deliveryCharge,
      totalAmount: calc.totalAmount,
      paymentMethod: 'Cash on Delivery',
      paymentProvider: 'cod',
      paymentStatus: 'Pending', // COD remains Pending until actual collection at delivery
      transactionReference: `COD-${orderNumber}`,
      stockReserved: true,
      idempotencyKey: cleanIdempotencyKey,
      orderStatus: 'Processing',
      trackingNumber: `TRK-${dateStr.slice(2)}-${Math.floor(100000 + Math.random() * 900000)}`,
      carrier: 'BlueDart Express',
      estimatedDelivery: '3–5 business days',
      fraudScore: fraudEvaluation.riskScore,
      fraudRiskLevel: fraudEvaluation.riskLevel,
      fraudFlags: fraudEvaluation.flags,
      trackingEvents: [
        {
          status: 'Processing',
          title: 'Order Placed (Cash on Delivery)',
          description: `Order #${orderNumber} received via Cash on Delivery. Inventory reserved and warehouse packing scheduled.`,
          location: `${calc.cleanShippingAddress.city}, ${calc.cleanShippingAddress.state}`,
          timestamp: new Date(),
        },
      ],
    });

    try {
      await newOrder.save();
    } catch (saveErr) {
      await restoreStockForItems(calc.verifiedItems);
      if (saveErr && saveErr.code === 11000 && cleanIdempotencyKey) {
        const existingOrder = await Order.findOne({
          user: authenticatedUser._id,
          idempotencyKey: cleanIdempotencyKey,
        });
        if (existingOrder) {
          return res.status(200).json({
            success: true,
            duplicate: true,
            message: 'Order already created.',
            order: formatOrderResponse(existingOrder),
          });
        }
      }
      throw saveErr;
    }

    await finalizeCouponAndEmail(newOrder, calc.appliedCoupon);
    await newOrder.save();

    await FraudLog.create({
      orderId: newOrder._id,
      orderNumber: newOrder.orderNumber,
      user: authenticatedUser._id,
      userEmail: calc.customerEmail,
      customerName: calc.cleanShippingAddress.fullName,
      customerPhone: calc.cleanShippingAddress.phone,
      orderAmount: calc.totalAmount,
      paymentMethod: 'Cash on Delivery',
      riskScore: fraudEvaluation.riskScore,
      riskLevel: fraudEvaluation.riskLevel,
      flags: fraudEvaluation.flags,
      status: fraudEvaluation.riskScore >= 70 ? 'flagged_fraud' : fraudEvaluation.riskScore >= 35 ? 'pending_review' : 'cleared',
    }).catch((fErr) => console.error('Fraud log saving error:', fErr.message));

    return res.status(201).json({
      success: true,
      message: 'Cash on Delivery order placed successfully.',
      order: formatOrderResponse(newOrder),
    });
  } catch (error) {
    console.error('Error creating COD order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process order. Please try again.',
      ...(devErrorDetail(error) ? { error: devErrorDetail(error) } : {}),
    });
  }
});

/**
 * @route   POST /api/orders/razorpay/create-order
 * @desc    Create (or safely retry) a Razorpay order with server-calculated INR paise amount
 * @access  Private (Authenticated customers only)
 */
router.post('/razorpay/create-order', protect, paymentActionLimiter, async (req, res) => {
  try {
    const authenticatedUser = req.user;
    if (!authenticatedUser) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in to pay with Razorpay.',
      });
    }

    const { client: razorpayClient, keyId, isTestMode } = getRazorpayClient();
    const {
      items,
      shippingAddress,
      couponCode,
      idempotencyKey,
      existingOrderNumber,
    } = req.body || {};

    // Retry path for an existing unpaid Razorpay order owned by this customer
    if (existingOrderNumber && typeof existingOrderNumber === 'string') {
      const retryOrder = await Order.findOne({ orderNumber: existingOrderNumber.trim() });
      if (!retryOrder) {
        return res.status(404).json({
          success: false,
          message: 'Original order for payment retry was not found.',
        });
      }

      const isOwner = retryOrder.user && retryOrder.user.toString() === authenticatedUser._id.toString();
      if (!isOwner) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to retry payment for this order.',
        });
      }

      if (retryOrder.paymentStatus === 'Paid') {
        return res.status(400).json({
          success: false,
          message: 'This order has already been paid.',
          order: formatOrderResponse(retryOrder),
        });
      }

      if (retryOrder.orderStatus === 'Cancelled') {
        return res.status(400).json({
          success: false,
          message: 'Cancelled orders cannot be retried.',
        });
      }

      if (!retryOrder.stockReserved) {
        const reReserve = await reserveStockAtomically(retryOrder.items);
        if (!reReserve.success) {
          return res.status(400).json({
            success: false,
            message: reReserve.message,
          });
        }
        retryOrder.stockReserved = true;
      }

      const retryAmountPaise = toPaise(retryOrder.totalAmount);
      if (retryAmountPaise <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Order total must be greater than ₹0 for online payment.',
        });
      }

      const rzpRetryOrder = await razorpayClient.orders.create({
        amount: retryAmountPaise,
        currency: 'INR',
        receipt: retryOrder.orderNumber,
        notes: {
          orderNumber: retryOrder.orderNumber,
          customerEmail: retryOrder.customerEmail,
          retry: 'true',
        },
      });

      retryOrder.paymentProvider = 'razorpay';
      retryOrder.paymentMethod = 'Razorpay Online';
      retryOrder.paymentStatus = 'Pending';
      retryOrder.paymentFailureReason = '';
      retryOrder.razorpayOrderId = rzpRetryOrder.id;
      await retryOrder.save();

      return res.status(200).json({
        success: true,
        keyId,
        testMode: isTestMode,
        orderNumber: retryOrder.orderNumber,
        razorpayOrderId: rzpRetryOrder.id,
        amount: rzpRetryOrder.amount,
        currency: rzpRetryOrder.currency,
        totalAmount: retryOrder.totalAmount,
      });
    }

    // Idempotency guard against accidental double-clicks on checkout submit
    const cleanIdempotencyKey =
      typeof idempotencyKey === 'string' && idempotencyKey.trim()
        ? idempotencyKey.trim().slice(0, 100)
        : '';

    if (cleanIdempotencyKey) {
      const existingOrder = await Order.findOne({
        user: authenticatedUser._id,
        idempotencyKey: cleanIdempotencyKey,
      });
      if (existingOrder) {
        if (existingOrder.paymentStatus === 'Paid') {
          return res.status(400).json({
            success: false,
            message: 'Payment for this order is already completed.',
            order: formatOrderResponse(existingOrder),
          });
        }
        if (existingOrder.razorpayOrderId && existingOrder.paymentStatus === 'Pending') {
          return res.status(200).json({
            success: true,
            duplicate: true,
            keyId,
            testMode: isTestMode,
            orderNumber: existingOrder.orderNumber,
            razorpayOrderId: existingOrder.razorpayOrderId,
            amount: toPaise(existingOrder.totalAmount),
            currency: 'INR',
            totalAmount: existingOrder.totalAmount,
          });
        }
      }
    }

    // Fresh Razorpay order creation: validate catalog prices, stock, and coupons on server
    const calc = await validateAndCalculateOrder({
      items,
      shippingAddress,
      couponCode,
      user: authenticatedUser,
    });

    if (calc.errorStatus) {
      return res.status(calc.errorStatus).json({
        success: false,
        message: calc.errorMessage,
      });
    }

    const amountInPaise = toPaise(calc.totalAmount);
    if (amountInPaise <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Order total must be greater than ₹0 for Razorpay payment.',
      });
    }

    const reservation = await reserveStockAtomically(calc.verifiedItems);
    if (!reservation.success) {
      return res.status(400).json({
        success: false,
        message: reservation.message,
      });
    }

    const { orderNumber, dateStr } = await generateUniqueOrderNumber();

    let rzpOrder;
    try {
      rzpOrder = await razorpayClient.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: orderNumber,
        notes: {
          orderNumber,
          customerEmail: calc.customerEmail,
        },
      });
    } catch (rzpErr) {
      // Roll back reserved stock if Razorpay API rejects order creation
      await restoreStockForItems(calc.verifiedItems);
      console.error('Razorpay order creation failed:', rzpErr.message || rzpErr);
      return res.status(502).json({
        success: false,
        message: 'Unable to initialize Razorpay payment session. Please try again or use Cash on Delivery.',
      });
    }

    const fraudEvaluation = await evaluateOrderFraud({
      user: authenticatedUser,
      customerEmail: calc.customerEmail,
      customerPhone: calc.cleanShippingAddress.phone,
      items: calc.verifiedItems,
      totalAmount: calc.totalAmount,
      shippingAddress: calc.cleanShippingAddress,
    });

    const newOrder = new Order({
      orderNumber,
      user: authenticatedUser._id,
      customerName: calc.cleanShippingAddress.fullName,
      customerEmail: calc.customerEmail,
      customerPhone: calc.cleanShippingAddress.phone,
      items: calc.verifiedItems.map(({ dbId, ...rest }) => rest),
      shippingAddress: calc.cleanShippingAddress,
      subtotal: calc.calculatedSubtotal,
      discount: calc.productDiscount + calc.couponDiscount,
      couponCode: calc.appliedCoupon ? calc.appliedCoupon.code : '',
      couponDiscount: calc.couponDiscount,
      deliveryCharge: calc.deliveryCharge,
      totalAmount: calc.totalAmount,
      paymentMethod: 'Razorpay Online',
      paymentProvider: 'razorpay',
      paymentStatus: 'Pending',
      razorpayOrderId: rzpOrder.id,
      stockReserved: true,
      idempotencyKey: cleanIdempotencyKey,
      orderStatus: 'Processing',
      trackingNumber: `TRK-${dateStr.slice(2)}-${Math.floor(100000 + Math.random() * 900000)}`,
      carrier: 'BlueDart Express',
      estimatedDelivery: '3–5 business days',
      fraudScore: fraudEvaluation.riskScore,
      fraudRiskLevel: fraudEvaluation.riskLevel,
      fraudFlags: fraudEvaluation.flags,
      trackingEvents: [
        {
          status: 'Processing',
          title: 'Order Initiated (Awaiting Razorpay Payment)',
          description: `Order #${orderNumber} created. Awaiting Razorpay payment confirmation.`,
          location: `${calc.cleanShippingAddress.city}, ${calc.cleanShippingAddress.state}`,
          timestamp: new Date(),
        },
      ],
    });

    try {
      await newOrder.save();
    } catch (saveErr) {
      await restoreStockForItems(calc.verifiedItems);
      if (saveErr && saveErr.code === 11000 && cleanIdempotencyKey) {
        const existingOrder = await Order.findOne({
          user: authenticatedUser._id,
          idempotencyKey: cleanIdempotencyKey,
        });
        if (existingOrder) {
          if (existingOrder.paymentStatus === 'Paid') {
            return res.status(400).json({
              success: false,
              message: 'Payment for this order is already completed.',
              order: formatOrderResponse(existingOrder),
            });
          }
          if (existingOrder.razorpayOrderId) {
            return res.status(200).json({
              success: true,
              duplicate: true,
              keyId,
              testMode: isTestMode,
              orderNumber: existingOrder.orderNumber,
              razorpayOrderId: existingOrder.razorpayOrderId,
              amount: toPaise(existingOrder.totalAmount),
              currency: 'INR',
              totalAmount: existingOrder.totalAmount,
            });
          }
        }
      }
      throw saveErr;
    }

    await FraudLog.create({
      orderId: newOrder._id,
      orderNumber: newOrder.orderNumber,
      user: authenticatedUser._id,
      userEmail: calc.customerEmail,
      customerName: calc.cleanShippingAddress.fullName,
      customerPhone: calc.cleanShippingAddress.phone,
      orderAmount: calc.totalAmount,
      paymentMethod: 'Razorpay Online',
      riskScore: fraudEvaluation.riskScore,
      riskLevel: fraudEvaluation.riskLevel,
      flags: fraudEvaluation.flags,
      status: fraudEvaluation.riskScore >= 70 ? 'flagged_fraud' : fraudEvaluation.riskScore >= 35 ? 'pending_review' : 'cleared',
    }).catch((fErr) => console.error('Fraud log saving error:', fErr.message));

    return res.status(201).json({
      success: true,
      keyId,
      testMode: isTestMode,
      orderNumber: newOrder.orderNumber,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      totalAmount: newOrder.totalAmount,
    });
  } catch (error) {
    console.error('Razorpay create-order error:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      code: error.code || 'RAZORPAY_ORDER_ERROR',
      message: error.message || 'Failed to initiate Razorpay payment.',
    });
  }
});

/**
 * @route   POST /api/orders/razorpay/verify
 * @desc    Verify Razorpay payment signature (HMAC SHA256), payment IDs, and expected INR amount
 * @access  Private (Order owner only)
 */
router.post('/razorpay/verify', protect, paymentActionLimiter, async (req, res) => {
  try {
    const {
      orderNumber,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body || {};

    if (!orderNumber || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing required Razorpay verification fields.',
      });
    }

    const order = await Order.findOne({ orderNumber: String(orderNumber).trim() });
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found for payment verification.',
      });
    }

    const isOwner = order.user && order.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to verify payment for this order.',
      });
    }

    if (order.razorpayOrderId !== String(razorpay_order_id).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Razorpay order ID mismatch detected.',
      });
    }

    if (order.paymentStatus === 'Paid' && order.razorpayPaymentId === String(razorpay_payment_id).trim()) {
      return res.status(200).json({
        success: true,
        duplicate: true,
        message: 'Payment already verified.',
        order: formatOrderResponse(order),
      });
    }

    const sigCheck = verifyRazorpayPaymentSignature({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!sigCheck.valid) {
      order.paymentStatus = 'Failed';
      order.paymentFailureReason = 'Payment signature verification failed.';
      if (order.stockReserved) {
        await restoreStockForItems(order.items);
        order.stockReserved = false;
      }
      await order.save();

      return res.status(400).json({
        success: false,
        message: 'Payment verification failed: Invalid Razorpay signature.',
      });
    }

    // Double-check payment details directly with Razorpay API (amount, currency, order_id, status)
    const { client: razorpayClient } = getRazorpayClient();
    const expectedPaise = toPaise(order.totalAmount);
    let paymentDetails;
    try {
      paymentDetails = await razorpayClient.payments.fetch(String(razorpay_payment_id).trim());
    } catch (fetchErr) {
      console.error('Razorpay payment fetch failed:', fetchErr.message || fetchErr);
      return res.status(502).json({
        success: false,
        message: 'Unable to confirm payment status with Razorpay right now. Please try again.',
      });
    }

    if (
      !paymentDetails ||
      paymentDetails.order_id !== order.razorpayOrderId ||
      Number(paymentDetails.amount) !== expectedPaise ||
      paymentDetails.currency !== 'INR'
    ) {
      order.paymentStatus = 'Failed';
      order.paymentFailureReason = 'Razorpay payment amount, currency, or order mismatch.';
      if (order.stockReserved) {
        await restoreStockForItems(order.items);
        order.stockReserved = false;
      }
      await order.save();

      return res.status(400).json({
        success: false,
        message: 'Payment verification failed due to amount or order mismatch with Razorpay.',
      });
    }

    // Never treat authorized-but-not-captured payments as Paid
    if (paymentDetails.status === 'authorized') {
      return res.status(402).json({
        success: false,
        pendingCapture: true,
        message: 'Payment is authorized but not yet captured. Order will be confirmed automatically once funds are captured.',
      });
    }

    if (paymentDetails.status !== 'captured') {
      order.paymentStatus = 'Failed';
      order.paymentFailureReason = `Razorpay payment status is "${paymentDetails.status || 'unknown'}", not captured.`;
      if (order.stockReserved) {
        await restoreStockForItems(order.items);
        order.stockReserved = false;
      }
      await order.save();

      return res.status(400).json({
        success: false,
        message: 'Payment was not captured by Razorpay. Please retry your payment.',
      });
    }

    const result = await markRazorpayOrderPaid(order, {
      razorpayPaymentId: String(razorpay_payment_id).trim(),
      eventLabel: 'Payment Verified via Razorpay',
    });

    if (result.stockConflict) {
      return res.status(409).json({
        success: false,
        message: result.message || 'Stock is no longer available for this order.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Payment verified and order confirmed successfully.',
      order: formatOrderResponse(order),
    });
  } catch (error) {
    console.error('Razorpay verify error:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: 'Failed to verify Razorpay payment.',
    });
  }
});

/**
 * @route   POST /api/orders/razorpay/failure
 * @desc    Handle failed or user-cancelled Razorpay checkout safely and release reserved stock
 * @access  Private (Order owner only)
 */
router.post('/razorpay/failure', protect, async (req, res) => {
  try {
    const { orderNumber, reason } = req.body || {};
    if (!orderNumber) {
      return res.status(400).json({
        success: false,
        message: 'Order number is required.',
      });
    }

    const order = await Order.findOne({ orderNumber: String(orderNumber).trim() });
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    const isOwner = order.user && order.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this order.',
      });
    }

    if (order.paymentStatus === 'Paid') {
      return res.status(400).json({
        success: false,
        message: 'Paid orders cannot be marked as failed.',
        order: formatOrderResponse(order),
      });
    }

    order.paymentStatus = 'Failed';
    order.paymentFailureReason =
      typeof reason === 'string' && reason.trim()
        ? reason.trim().slice(0, 250)
        : 'Payment cancelled or failed during Razorpay checkout.';

    if (order.stockReserved) {
      await restoreStockForItems(order.items);
      order.stockReserved = false;
    }

    await order.save();

    return res.status(200).json({
      success: true,
      message: 'Payment failure recorded and reserved inventory released.',
      order: formatOrderResponse(order),
    });
  } catch (error) {
    console.error('Razorpay failure handler error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to record payment failure.',
    });
  }
});

/**
 * @route   POST /api/orders/razorpay/webhook
 * @desc    Idempotent Razorpay webhook listener with HMAC SHA256 signature verification
 * @access  Public (Verified strictly via x-razorpay-signature)
 */
router.post('/razorpay/webhook', async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const config = getRazorpayConfig();

    if (!config.webhookConfigured) {
      return res.status(503).json({
        success: false,
        message: 'Razorpay webhook secret is not configured on the server.',
      });
    }

    const rawBody = req.rawBody || req.body;
    const check = verifyRazorpayWebhookSignature({ rawBody, signature });
    if (!check.valid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Razorpay webhook signature.',
      });
    }

    const payload =
      typeof req.body === 'object' && req.body !== null
        ? req.body
        : JSON.parse(rawBody.toString('utf8'));

    const eventName = payload.event || '';
    const paymentEntity = payload.payload?.payment?.entity || {};
    const orderEntity = payload.payload?.order?.entity || {};
    const razorpayOrderId = paymentEntity.order_id || orderEntity.id || '';
    const razorpayPaymentId = paymentEntity.id || '';
    const eventId =
      req.headers['x-razorpay-event-id'] ||
      `${eventName}:${razorpayPaymentId || razorpayOrderId}`;

    if (!razorpayOrderId) {
      return res.status(200).json({ success: true, ignored: true });
    }

    const order = await Order.findOne({ razorpayOrderId });
    if (!order) {
      return res.status(200).json({ success: true, ignored: true });
    }

    // Idempotent duplicate webhook guard
    if (Array.isArray(order.processedWebhookEvents) && order.processedWebhookEvents.includes(eventId)) {
      return res.status(200).json({ success: true, duplicate: true });
    }

    if (eventName === 'payment.captured' || eventName === 'order.paid') {
      const expectedPaise = toPaise(order.totalAmount);
      if (
        Number(paymentEntity.amount) !== expectedPaise ||
        (paymentEntity.currency && paymentEntity.currency !== 'INR')
      ) {
        return res.status(400).json({
          success: false,
          message: 'Webhook payment amount or currency mismatch.',
        });
      }

      if (!Array.isArray(order.processedWebhookEvents)) {
        order.processedWebhookEvents = [];
      }
      order.processedWebhookEvents.push(eventId);

      await markRazorpayOrderPaid(order, {
        razorpayPaymentId: razorpayPaymentId || order.razorpayPaymentId,
        eventLabel: 'Payment Confirmed via Razorpay Webhook',
      });

      return res.status(200).json({ success: true, processed: eventName });
    }

    if (eventName === 'payment.failed') {
      if (order.paymentStatus !== 'Paid') {
        order.paymentStatus = 'Failed';
        order.paymentFailureReason =
          paymentEntity.error_description ||
          paymentEntity.error_reason ||
          'Payment failed at Razorpay.';
        if (order.stockReserved) {
          await restoreStockForItems(order.items);
          order.stockReserved = false;
        }
      }
      if (!Array.isArray(order.processedWebhookEvents)) {
        order.processedWebhookEvents = [];
      }
      order.processedWebhookEvents.push(eventId);
      await order.save();

      return res.status(200).json({ success: true, processed: eventName });
    }

    return res.status(200).json({ success: true, ignored: true });
  } catch (error) {
    console.error('Razorpay webhook error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Webhook processing error.',
    });
  }
});

/**
 * @route   GET /api/orders/my-orders
 * @desc    Get order history for the authenticated user
 * @access  Private (Authenticated users only)
 */
router.get('/my-orders', protect, async (req, res) => {
  try {
    const userEmail = req.user.email ? req.user.email.toLowerCase().trim() : '';
    const userId = req.user._id;

    // Search by user ID or customer email (case-insensitive safe match)
    const escapedEmail = userEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const query = {
      $or: [
        { user: userId },
        { customerEmail: { $regex: new RegExp(`^${escapedEmail}$`, 'i') } },
      ],
    };

    const orders = await Order.find(query).sort({ createdAt: -1 });

    const formatted = orders.map(formatOrderResponse);

    return res.json({
      success: true,
      count: formatted.length,
      orders: formatted,
    });
  } catch (error) {
    console.error('Error fetching my-orders:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve order history.',
      error: error.message,
    });
  }
});

/**
 * @route   GET /api/orders/:identifier/tracking
 * @desc    Public / Customer order live tracking timeline & logistics status
 * @access  Public (Order Number matching, optional email/phone verification)
 */
router.get('/:identifier/tracking', optionalAuth, async (req, res) => {
  try {
    const { identifier } = req.params;
    const { email, phone } = req.query;

    const orConditions = [{ orderNumber: identifier.trim() }];
    if (isValidObjectId(identifier)) {
      orConditions.push({ _id: identifier.trim() });
    }

    const order = await Order.findOne({ $or: orConditions });
    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order "${identifier}" was not found. Please verify your Order Number.`,
      });
    }

    // If customer provided email or phone for verification, check match
    if (email) {
      if (order.customerEmail.toLowerCase() !== email.toLowerCase().trim()) {
        return res.status(403).json({
          success: false,
          message: 'The email address provided does not match the order record.',
        });
      }
    }

    if (phone) {
      const cleanInputPhone = phone.replace(/\D/g, '').slice(-10);
      const cleanOrderPhone = (order.customerPhone || '').replace(/\D/g, '').slice(-10);
      if (cleanInputPhone !== cleanOrderPhone) {
        return res.status(403).json({
          success: false,
          message: 'The phone number provided does not match the order record.',
        });
      }
    }

    // Build timeline events
    let events = Array.isArray(order.trackingEvents) && order.trackingEvents.length > 0
      ? order.trackingEvents
      : [];

    if (events.length === 0) {
      const createdTime = new Date(order.createdAt || Date.now()).getTime();
      const city = order.shippingAddress?.city || 'Mumbai';
      const state = order.shippingAddress?.state || 'Maharashtra';
      
      events = [
        {
          status: 'Processing',
          title: 'Order Placed & Payment Registered',
          description: `Order #${order.orderNumber} placed via ${order.paymentMethod}. Fulfillment initiated.`,
          location: 'ElectroMart Central Warehouse, Mumbai',
          timestamp: new Date(createdTime),
        }
      ];

      const status = order.orderStatus || 'Processing';
      if (['Confirmed', 'Shipped', 'Out for Delivery', 'Delivered'].includes(status)) {
        events.push({
          status: 'Confirmed',
          title: 'Order Confirmed & Quality Inspected',
          description: 'Electronic components inspected and packaged in secure anti-static tamper-proof box.',
          location: 'ElectroMart Central Warehouse, Mumbai',
          timestamp: new Date(createdTime + 2 * 3600 * 1000),
        });
      }
      if (['Shipped', 'Out for Delivery', 'Delivered'].includes(status)) {
        events.push({
          status: 'Shipped',
          title: 'Dispatched & In Transit',
          description: `Package handed over to ${order.carrier || 'BlueDart Express'} (AWB: ${order.trackingNumber || 'BD-882193'}).`,
          location: `Regional Sorting Hub, ${city}`,
          timestamp: new Date(createdTime + 12 * 3600 * 1000),
        });
      }
      if (['Out for Delivery', 'Delivered'].includes(status)) {
        events.push({
          status: 'Out for Delivery',
          title: 'Out for Delivery',
          description: 'Courier delivery agent has departed the local fulfillment center and is on route.',
          location: `Local Distribution Hub, ${city}`,
          timestamp: new Date(createdTime + 26 * 3600 * 1000),
        });
      }
      if (status === 'Delivered') {
        events.push({
          status: 'Delivered',
          title: 'Package Delivered Successfully',
          description: `Delivered to recipient at ${order.shippingAddress?.street || city}. Verified with OTP signature.`,
          location: `${city}, ${state}`,
          timestamp: new Date(createdTime + 30 * 3600 * 1000),
        });
      }
      if (status === 'Cancelled') {
        events.push({
          status: 'Cancelled',
          title: 'Order Cancelled',
          description: 'Order was cancelled and inventory has been returned to stock.',
          location: 'ElectroMart Customer Operations',
          timestamp: new Date(order.updatedAt || Date.now()),
        });
      }
    }

    return res.json({
      success: true,
      tracking: {
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        createdAt: order.createdAt,
        estimatedDelivery: order.estimatedDelivery || '3–4 business days',
        carrier: order.carrier || 'BlueDart Express',
        trackingNumber: order.trackingNumber || 'TRK-IN-001',
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        totalAmount: order.totalAmount,
        destination: {
          city: order.shippingAddress?.city,
          state: order.shippingAddress?.state,
          pinCode: order.shippingAddress?.pinCode,
        },
        items: (order.items || []).map((i) => ({
          name: i.name,
          slug: i.slug,
          price: i.price,
          quantity: i.quantity,
          image: i.image,
        })),
        events: events.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)),
      },
    });
  } catch (error) {
    console.error('Tracking endpoint error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve live tracking details.',
      error: error.message,
    });
  }
});

/**
 * @route   GET /api/orders/:identifier
 * @desc    Get a single order by orderNumber or MongoDB _id
 * @access  Private (Owner of the order or Admin only)
 */
router.get('/:identifier', protect, async (req, res) => {
  try {
    const { identifier } = req.params;

    const orConditions = [{ orderNumber: identifier }];
    if (isValidObjectId(identifier)) {
      orConditions.push({ _id: identifier });
    }

    const order = await Order.findOne({ $or: orConditions });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order "${identifier}" not found.`,
      });
    }

    // Strict access control: Customers can ONLY access their own orders
    const userEmail = req.user.email ? req.user.email.toLowerCase().trim() : '';
    const orderCustomerEmail = order.customerEmail ? order.customerEmail.toLowerCase().trim() : '';
    const isOwner =
      (order.user && order.user.toString() === req.user._id.toString()) ||
      (orderCustomerEmail && orderCustomerEmail === userEmail);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own orders.',
      });
    }

    return res.json({
      success: true,
      order: formatOrderResponse(order),
    });
  } catch (error) {
    console.error('Error fetching single order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve order details.',
      error: error.message,
    });
  }
});

/**
 * @route   PATCH /api/orders/:identifier/status
 * @desc    Update order status or cancel order (with stock restoration on cancellation)
 * @access  Private
 */
router.patch('/:identifier/status', protect, async (req, res) => {
  try {
    const { identifier } = req.params;
    const { orderStatus, paymentStatus } = req.body || {};

    const orConditions = [{ orderNumber: identifier }];
    if (isValidObjectId(identifier)) {
      orConditions.push({ _id: identifier });
    }

    const order = await Order.findOne({ $or: orConditions });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order "${identifier}" not found.`,
      });
    }

    // Only order owner or admin can update
    const userEmail = req.user.email ? req.user.email.toLowerCase().trim() : '';
    const orderCustomerEmail = order.customerEmail ? order.customerEmail.toLowerCase().trim() : '';
    const isOwner =
      (order.user && order.user.toString() === req.user._id.toString()) ||
      (orderCustomerEmail && orderCustomerEmail === userEmail);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this order.',
      });
    }

    const previousStatus = order.orderStatus;

    if (orderStatus) {
      // Non-admin customers can only cancel orders in Processing state
      if (!isAdmin) {
        if (orderStatus !== 'Cancelled') {
          return res.status(403).json({
            success: false,
            message: 'Customers are only permitted to cancel pending orders.',
          });
        }
        if (previousStatus !== 'Processing') {
          return res.status(400).json({
            success: false,
            message: `Only orders in "Processing" status can be cancelled. Orders in "${previousStatus}" status cannot be cancelled.`,
          });
        }
      }

      // Enforce status progression and prevent backward transitions
      const transition = validateStatusTransition(previousStatus, orderStatus);
      if (!transition.valid) {
        return res.status(400).json({
          success: false,
          message: transition.message,
          currentStatus: previousStatus,
          requestedStatus: orderStatus,
        });
      }

      if (!transition.isNoOp) {
        // If cancelling for the first time, restore stock to products
        if (orderStatus === 'Cancelled' && previousStatus !== 'Cancelled' && order.stockReserved !== false) {
          await restoreStockForItems(order.items);
          order.stockReserved = false;
        }

        order.orderStatus = orderStatus;
      }
    }

    if (paymentStatus && isAdmin) {
      const validPaymentStatuses = ['Pending', 'Paid', 'Failed', 'Refunded'];
      if (!validPaymentStatuses.includes(paymentStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid paymentStatus "${paymentStatus}". Allowed values: ${validPaymentStatuses.join(', ')}`,
        });
      }

      if (
        order.paymentProvider === 'razorpay' &&
        paymentStatus === 'Paid' &&
        !order.razorpayPaymentId
      ) {
        return res.status(400).json({
          success: false,
          message: 'Unverified Razorpay orders cannot be manually marked as Paid without a verified transaction ID.',
        });
      }

      if (
        order.paymentProvider === 'razorpay' &&
        order.paymentStatus === 'Paid' &&
        (paymentStatus === 'Pending' || paymentStatus === 'Failed')
      ) {
        return res.status(400).json({
          success: false,
          message: 'Verified Paid Razorpay orders cannot be manually reverted to Pending or Failed.',
        });
      }

      order.paymentStatus = paymentStatus;
      if (paymentStatus === 'Paid' && !order.paidAt) {
        order.paidAt = new Date();
      }
    }

    await order.save();

    return res.json({
      success: true,
      message: 'Order updated successfully.',
      order: formatOrderResponse(order),
    });
  } catch (error) {
    console.error('Error updating order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update order.',
      ...(devErrorDetail(error) ? { error: devErrorDetail(error) } : {}),
    });
  }
});

/**
 * @route   POST /api/orders/:identifier/cancel
 * @desc    Dedicated endpoint to cancel an order and restore stock (owner or admin only)
 * @access  Private
 */
router.post('/:identifier/cancel', protect, async (req, res) => {
  try {
    const { identifier } = req.params;

    const orConditions = [{ orderNumber: identifier }];
    if (isValidObjectId(identifier)) {
      orConditions.push({ _id: identifier });
    }

    const order = await Order.findOne({ $or: orConditions });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order "${identifier}" not found.`,
      });
    }

    // Strict access control: Customers can ONLY cancel their own orders
    const userEmail = req.user.email ? req.user.email.toLowerCase().trim() : '';
    const orderCustomerEmail = order.customerEmail ? order.customerEmail.toLowerCase().trim() : '';
    const isOwner =
      (order.user && order.user.toString() === req.user._id.toString()) ||
      (orderCustomerEmail && orderCustomerEmail === userEmail);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this order.',
      });
    }

    const previousStatus = order.orderStatus;

    // Strict rule: Non-admins can only cancel orders in "Processing" status
    if (!isAdmin && previousStatus !== 'Processing') {
      return res.status(400).json({
        success: false,
        message: `Only orders in "Processing" status can be cancelled. Orders in "${previousStatus}" status cannot be cancelled.`,
      });
    }

    // Terminal status checks
    if (previousStatus === 'Cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Order is already cancelled.',
      });
    }

    if (previousStatus === 'Delivered') {
      return res.status(400).json({
        success: false,
        message: 'Delivered orders cannot be cancelled.',
      });
    }

    if (previousStatus === 'Shipped') {
      return res.status(400).json({
        success: false,
        message: 'Shipped orders cannot be cancelled directly.',
      });
    }

    // Restore stock for all items if still reserved
    if (order.stockReserved !== false) {
      await restoreStockForItems(order.items);
      order.stockReserved = false;
    }

    order.orderStatus = 'Cancelled';
    await order.save();

    return res.json({
      success: true,
      message: `Order #${order.orderNumber} has been successfully cancelled and stock restored.`,
      order: formatOrderResponse(order),
    });
  } catch (error) {
    console.error('Error cancelling order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to cancel order.',
      error: error.message,
    });
  }
});

module.exports = router;
