const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const Category = require('../models/Category');
const Subscriber = require('../models/Subscriber');
const Campaign = require('../models/Campaign');
const FraudLog = require('../models/FraudLog');
const { protect, requireAdmin } = require('../middleware/auth');
const { validateStatusTransition } = require('../utils/orderStatusRules');
const { sendCampaignEmail, sendCampaignTestEmail } = require('../utils/mailer');
const { getPrimaryFrontendUrl, devErrorDetail } = require('../utils/securityHelpers');
const {
  MAX_IMAGE_SIZE_BYTES,
  getCloudinaryConfig,
  validateImageFile,
  uploadProductImageBuffer,
} = require('../utils/cloudinaryUpload');

const router = express.Router();

const productImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
}).single('image');

/**
 * Normalizes and validates product image URLs supplied by admin forms.
 */
function sanitizeImageList(images) {
  if (!Array.isArray(images)) return [];
  return images
    .map((img) => (typeof img === 'string' ? img.trim() : ''))
    .filter((img) => img.startsWith('https://') || img.startsWith('/'));
}

/**
 * All admin routes require authenticated session with 'admin' role
 */
router.use(protect, requireAdmin);

/**
 * Helper to check valid MongoDB ObjectId
 */
function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);
}

/**
 * Helper to safely escape user input for RegExp queries
 */
function escapeRegex(str) {
  return typeof str === 'string' ? str.trim().replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&') : '';
}

/**
 * Format order for frontend compatibility
 */
function formatOrder(orderDoc) {
  const obj = orderDoc.toObject ? orderDoc.toObject() : orderDoc;
  const created = new Date(obj.createdAt || Date.now());
  const dateFormatted = created.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return {
    ...obj,
    id: obj._id ? obj._id.toString() : obj.orderNumber,
    date: dateFormatted,
    status: obj.orderStatus,
    shipping: obj.deliveryCharge,
  };
}

/**
 * Format product for frontend compatibility
 */
function formatProduct(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    ...obj,
    id: obj.originalId || (obj._id ? obj._id.toString() : ''),
    _id: obj._id ? obj._id.toString() : '',
  };
}

// =========================================================================
// 1. ADMIN DASHBOARD METRICS (Real MongoDB Aggregations & Real-Time Analytics)
// =========================================================================
router.get('/dashboard', async (req, res) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    const [
      totalProducts,
      totalOrders,
      totalCustomers,
      revenueAgg,
      inStockCount,
      lowStockCount,
      outOfStockCount,
      categoryAgg,
      recentOrdersRaw,
      allValidOrders,
      allProducts,
      allCategories,
      recentOrdersCount,
      priorOrdersCount,
      recentRevenueAgg,
      priorRevenueAgg,
      recentProductsCount,
      priorProductsCount,
      recentCustomersCount,
      priorCustomersCount,
      monthlyAgg,
    ] = await Promise.all([
      // Overall Counts & Totals
      Product.countDocuments(),
      Order.countDocuments({ orderStatus: { $ne: 'Cancelled' } }),
      User.countDocuments({ role: 'customer' }),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      // Stock counts
      Product.countDocuments({ stock: { $gt: 5 } }),
      Product.countDocuments({ stock: { $gt: 0, $lte: 5 } }),
      Product.countDocuments({ stock: 0 }),
      // Product count by category
      Product.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      // Recent orders (formatted for table)
      Order.find().sort({ createdAt: -1 }).limit(10),
      // All non-cancelled orders for category sales breakdown
      Order.find({ orderStatus: { $ne: 'Cancelled' } }).lean(),
      // Products mapping for category identification
      Product.find({}, 'name originalId slug category price').lean(),
      // All categories from DB
      Category.find().lean(),
      // Period comparisons: Last 30 days vs prior 30 days
      Order.countDocuments({ orderStatus: { $ne: 'Cancelled' }, createdAt: { $gte: thirtyDaysAgo } }),
      Order.countDocuments({ orderStatus: { $ne: 'Cancelled' }, createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' }, createdAt: { $gte: thirtyDaysAgo } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' }, createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Product.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Product.countDocuments({ createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
      User.countDocuments({ role: 'customer', createdAt: { $gte: thirtyDaysAgo } }),
      User.countDocuments({ role: 'customer', createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
      // Monthly sales aggregation for trailing 6 months
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
      ]),
    ]);

    const totalRevenue = revenueAgg[0]?.total || 0;
    const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

    // Helper for safe percentage change calculation with division-by-zero protection
    const calcChange = (curr, prior) => {
      if (prior === 0) {
        return curr > 0 ? 100.0 : 0.0;
      }
      return Number((((curr - prior) / prior) * 100).toFixed(1));
    };

    const currentRevenue = recentRevenueAgg[0]?.total || 0;
    const priorRevenue = priorRevenueAgg[0]?.total || 0;

    const revenueChange = calcChange(currentRevenue, priorRevenue);
    const ordersChange = calcChange(recentOrdersCount, priorOrdersCount);
    const productsChange = calcChange(recentProductsCount, priorProductsCount);
    const customersChange = calcChange(recentCustomersCount, priorCustomersCount);

    // Trailing 6 months chronological breakdown
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyMap = new Map();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mName = monthNames[d.getMonth()];
      const year = d.getFullYear();
      const key = `${year}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, { month: mName, year, revenue: 0, orders: 0 });
    }

    monthlyAgg.forEach((item) => {
      const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
      if (monthlyMap.has(key)) {
        const entry = monthlyMap.get(key);
        entry.revenue = item.revenue;
        entry.orders = item.orders;
      }
    });
    const monthlySales = Array.from(monthlyMap.values());

    // Category Sales and Units Sold Calculation from Order Line Items
    // Build quick product lookup maps by id, originalId, and slug
    const productCategoryMap = new Map();
    allProducts.forEach((p) => {
      const cat = p.category || 'Uncategorized';
      if (p._id) productCategoryMap.set(p._id.toString(), cat);
      if (p.originalId) productCategoryMap.set(p.originalId, cat);
      if (p.slug) productCategoryMap.set(p.slug, cat);
    });

    // Product count map per category
    const productCountByCat = new Map();
    categoryAgg.forEach((item) => {
      if (item._id) productCountByCat.set(item._id, item.count);
    });

    // Category sales accumulators
    const catSalesAccum = new Map(); // key -> { salesCount, revenue }
    allValidOrders.forEach((order) => {
      if (Array.isArray(order.items)) {
        order.items.forEach((item) => {
          const itemCat =
            productCategoryMap.get(item.productId) ||
            productCategoryMap.get(item.slug) ||
            'Uncategorized';

          const current = catSalesAccum.get(itemCat) || { salesCount: 0, revenue: 0 };
          const itemQty = Number(item.quantity) || 1;
          const itemRevenue = (Number(item.price) || 0) * itemQty;
          current.salesCount += itemQty;
          current.revenue += itemRevenue;
          catSalesAccum.set(itemCat, current);
        });
      }
    });

    // Format category breakdown matching both Category and Product collections
    const knownCategories = allCategories.length > 0
      ? allCategories.map((c) => ({
          name: c.name,
          slug: c.slug,
          count: productCountByCat.get(c.slug) || productCountByCat.get(c.name) || 0,
        }))
      : categoryAgg.map((cat) => ({
          name: cat._id || 'Uncategorized',
          slug: (cat._id || 'uncategorized').toLowerCase().replace(/\s+/g, '-'),
          count: cat.count,
        }));

    const categoryBreakdown = knownCategories.map((cat) => {
      const sales =
        catSalesAccum.get(cat.slug) ||
        catSalesAccum.get(cat.name) ||
        { salesCount: 0, revenue: 0 };

      const percentage = totalRevenue > 0
        ? Math.round((sales.revenue / totalRevenue) * 100)
        : (totalProducts > 0 ? Math.round((cat.count / totalProducts) * 100) : 0);

      return {
        category: cat.name,
        slug: cat.slug,
        count: cat.count,
        salesCount: sales.salesCount,
        revenue: sales.revenue,
        percentage,
      };
    });

    // Sort by revenue descending, then count descending
    categoryBreakdown.sort((a, b) => b.revenue - a.revenue || b.count - a.count);

    const formattedRecentOrders = recentOrdersRaw.map(formatOrder);

    return res.json({
      success: true,
      stats: {
        totalRevenue,
        revenueChange,
        totalOrders,
        ordersChange,
        totalProducts,
        productsChange,
        totalCustomers,
        customersChange,
        avgOrderValue,
        conversionRate: 3.4,
        inStockCount,
        lowStockCount,
        outOfStockCount,
      },
      monthlySales,
      categoryBreakdown,
      categorySales: categoryBreakdown,
      recentOrders: formattedRecentOrders,
    });
  } catch (error) {
    console.error('Error generating admin dashboard stats:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve dashboard analytics.',
      error: error.message,
    });
  }
});

// =========================================================================
// 2. PRODUCT MANAGEMENT APIS (CRUD + SECURE IMAGE UPLOAD)
// =========================================================================

/**
 * POST /api/admin/products/upload-image - Upload product image to Cloudinary (Admin only)
 */
router.post('/products/upload-image', (req, res) => {
  const cloudinaryStatus = getCloudinaryConfig();
  if (!cloudinaryStatus.configured) {
    return res.status(503).json({
      success: false,
      code: 'CLOUDINARY_NOT_CONFIGURED',
      message: `Image upload service is not configured. Please set ${cloudinaryStatus.missing.join(', ')} in backend environment variables.`,
    });
  }

  productImageUpload(req, res, async (multerErr) => {
    if (multerErr) {
      if (multerErr instanceof multer.MulterError) {
        if (multerErr.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'Image size must not exceed 5 MB.',
          });
        }
        return res.status(400).json({
          success: false,
          message: `Upload error: ${multerErr.message}`,
        });
      }
      return res.status(400).json({
        success: false,
        message: 'Failed to process uploaded image.',
      });
    }

    const validation = validateImageFile(req.file);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    try {
      const uploaded = await uploadProductImageBuffer(req.file.buffer);
      return res.status(200).json({
        success: true,
        message: 'Product image uploaded to Cloudinary successfully.',
        secure_url: uploaded.secure_url,
        public_id: uploaded.public_id,
        width: uploaded.width,
        height: uploaded.height,
        format: uploaded.format,
      });
    } catch (uploadError) {
      console.error('Admin product image upload error:', uploadError.message);
      return res.status(uploadError.statusCode || 500).json({
        success: false,
        code: uploadError.code || 'IMAGE_UPLOAD_FAILED',
        message: uploadError.message || 'Failed to upload product image.',
      });
    }
  });
});

/**
 * GET /api/admin/products - List all products with management filters
 */
router.get('/products', async (req, res) => {
  try {
    const { q, category, stockStatus, sort = 'newest', page = 1, limit = 50 } = req.query;
    const filter = {};

    if (q && q.trim()) {
      const regex = new RegExp(q.trim().replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { brand: regex }, { category: regex }, { slug: regex }];
    }

    if (category && category !== 'all') {
      filter.category = category.trim().toLowerCase();
    }

    if (stockStatus === 'out_of_stock') {
      filter.stock = 0;
    } else if (stockStatus === 'low_stock') {
      filter.stock = { $gt: 0, $lte: 5 };
    } else if (stockStatus === 'in_stock') {
      filter.stock = { $gt: 5 };
    }

    let sortQuery = { createdAt: -1 };
    if (sort === 'price-asc') sortQuery = { price: 1 };
    if (sort === 'price-desc') sortQuery = { price: -1 };
    if (sort === 'stock-asc') sortQuery = { stock: 1 };
    if (sort === 'stock-desc') sortQuery = { stock: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter).sort(sortQuery).skip(skip).limit(limitNum);

    return res.json({
      success: true,
      count: products.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      products: products.map(formatProduct),
    });
  } catch (error) {
    console.error('Admin list products error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve products for admin.',
      error: error.message,
    });
  }
});

/**
 * POST /api/admin/products - Create a new product
 */
router.post('/products', async (req, res) => {
  try {
    const {
      name,
      brand,
      category,
      price,
      originalPrice,
      description,
      productType,
      condition,
      stock,
      images,
      warranty,
      specifications,
    } = req.body || {};

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Product name is required.' });
    }
    if (!brand || !brand.trim()) {
      return res.status(400).json({ success: false, message: 'Brand is required.' });
    }
    if (!category || !category.trim()) {
      return res.status(400).json({ success: false, message: 'Category is required.' });
    }
    if (price === undefined || price === null || isNaN(price) || Number(price) < 0) {
      return res.status(400).json({ success: false, message: 'Valid non-negative price is required.' });
    }

    const numPrice = Number(price);
    const numOrig = originalPrice && !isNaN(originalPrice) ? Number(originalPrice) : numPrice;
    const numStock = stock !== undefined && !isNaN(stock) ? Math.max(0, parseInt(stock, 10)) : 10;

    // Generate unique slug
    let baseSlug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');

    let uniqueSlug = baseSlug;
    let counter = 1;
    while (await Product.findOne({ slug: uniqueSlug })) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter++;
    }

    const sanitizedImages = sanitizeImageList(images);
    const productImages = sanitizedImages.length > 0
      ? sanitizedImages
      : ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80'];

    const newProduct = new Product({
      originalId: `prod-admin-${Date.now().toString().slice(-6)}`,
      name: name.trim(),
      slug: uniqueSlug,
      brand: brand.trim(),
      category: category.trim().toLowerCase(),
      price: numPrice,
      originalPrice: numOrig,
      discount: numOrig > numPrice ? numOrig - numPrice : 0,
      description: description ? description.trim() : `${name.trim()} by ${brand.trim()}`,
      productType: productType === 'used' ? 'used' : 'new',
      condition: condition || 'Brand New',
      stock: numStock,
      images: productImages,
      warranty: warranty || '1 Year Official Warranty',
      specifications: specifications || {},
    });

    await newProduct.save();

    // Increment category itemCount if category exists
    await Category.findOneAndUpdate(
      { slug: category.trim().toLowerCase() },
      { $inc: { itemCount: 1 } }
    );

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product: formatProduct(newProduct),
    });
  } catch (error) {
    console.error('Admin create product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create product.',
      error: error.message,
    });
  }
});

/**
 * PUT /api/admin/products/:id - Update product
 */
router.put('/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body || {};

    const orConditions = [{ originalId: id }, { slug: id.toLowerCase() }];
    if (isValidObjectId(id)) {
      orConditions.push({ _id: id });
    }

    const product = await Product.findOne({ $or: orConditions });
    if (!product) {
      return res.status(404).json({ success: false, message: `Product "${id}" not found.` });
    }

    // Apply allowed updates
    if (updates.name && updates.name.trim()) product.name = updates.name.trim();
    if (updates.brand && updates.brand.trim()) product.brand = updates.brand.trim();
    if (updates.category && updates.category.trim()) product.category = updates.category.trim().toLowerCase();
    if (updates.description && updates.description.trim()) product.description = updates.description.trim();
    if (updates.productType) product.productType = updates.productType;
    if (updates.condition) product.condition = updates.condition;
    if (updates.warranty) product.warranty = updates.warranty;

    if (updates.price !== undefined && !isNaN(updates.price)) {
      product.price = Number(updates.price);
    }
    if (updates.originalPrice !== undefined && !isNaN(updates.originalPrice)) {
      product.originalPrice = Number(updates.originalPrice);
    }
    if (product.originalPrice && product.price) {
      product.discount = product.originalPrice > product.price ? product.originalPrice - product.price : 0;
    }
    if (updates.stock !== undefined && !isNaN(updates.stock)) {
      product.stock = Math.max(0, parseInt(updates.stock, 10));
    }
    if (Array.isArray(updates.images)) {
      const sanitizedImages = sanitizeImageList(updates.images);
      if (sanitizedImages.length > 0) {
        product.images = sanitizedImages;
      }
    }

    await product.save();

    return res.json({
      success: true,
      message: 'Product updated successfully.',
      product: formatProduct(product),
    });
  } catch (error) {
    console.error('Admin update product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update product.',
      error: error.message,
    });
  }
});

/**
 * DELETE /api/admin/products/:id - Delete product safely
 */
router.delete('/products/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const orConditions = [{ originalId: id }, { slug: id.toLowerCase() }];
    if (isValidObjectId(id)) {
      orConditions.push({ _id: id });
    }

    const product = await Product.findOne({ $or: orConditions });
    if (!product) {
      return res.status(404).json({ success: false, message: `Product "${id}" not found.` });
    }

    // Check if active orders contain this product
    const activeOrder = await Order.findOne({
      'items.productId': { $in: [product.originalId, product._id.toString()] },
      orderStatus: { $in: ['Processing', 'Confirmed', 'Shipped'] },
    });

    if (activeOrder) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete "${product.name}" because it is part of active order #${activeOrder.orderNumber}. Set stock to 0 instead.`,
      });
    }

    await Product.deleteOne({ _id: product._id });

    // Decrement category item count
    await Category.findOneAndUpdate(
      { slug: product.category },
      { $inc: { itemCount: -1 } }
    );

    return res.json({
      success: true,
      message: `Product "${product.name}" deleted successfully.`,
    });
  } catch (error) {
    console.error('Admin delete product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete product.',
      error: error.message,
    });
  }
});

// =========================================================================
// 3. ORDER MANAGEMENT APIS
// =========================================================================

/**
 * GET /api/admin/orders - List all orders with advanced search, filters, pagination, and sorting
 */
router.get('/orders', async (req, res) => {
  try {
    const {
      q,
      orderNumber,
      customerName,
      customerEmail,
      status,
      orderStatus,
      paymentStatus,
      startDate,
      endDate,
      sort = 'newest',
      page = 1,
      limit = 50,
    } = req.query;

    const andConditions = [];

    // Global text search across key order identifiers and customer info
    if (q && q.trim()) {
      const regex = new RegExp(escapeRegex(q), 'i');
      andConditions.push({
        $or: [
          { orderNumber: regex },
          { customerName: regex },
          { customerEmail: regex },
          { 'shippingAddress.phone': regex },
          { trackingNumber: regex },
        ],
      });
    }

    // Specific field filters
    if (orderNumber && orderNumber.trim()) {
      andConditions.push({ orderNumber: new RegExp(escapeRegex(orderNumber), 'i') });
    }
    if (customerName && customerName.trim()) {
      andConditions.push({ customerName: new RegExp(escapeRegex(customerName), 'i') });
    }
    if (customerEmail && customerEmail.trim()) {
      andConditions.push({ customerEmail: new RegExp(escapeRegex(customerEmail), 'i') });
    }

    // Order status filter (support both 'status' and 'orderStatus')
    const targetStatus = status || orderStatus;
    if (targetStatus && targetStatus !== 'all') {
      const validStatuses = ['Processing', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
      if (validStatuses.includes(targetStatus)) {
        andConditions.push({ orderStatus: targetStatus });
      }
    }

    // Payment status filter
    if (paymentStatus && paymentStatus !== 'all') {
      const validPaymentStatuses = ['Pending', 'Paid', 'Failed', 'Refunded'];
      if (validPaymentStatuses.includes(paymentStatus)) {
        andConditions.push({ paymentStatus });
      }
    }

    // Date range filtering
    if (startDate || endDate) {
      const dateCond = {};
      if (startDate) {
        const start = new Date(startDate);
        if (!isNaN(start.getTime())) {
          dateCond.$gte = start;
        }
      }
      if (endDate) {
        const end = new Date(endDate);
        if (!isNaN(end.getTime())) {
          // If YYYY-MM-DD string without time was passed, cover through end of day
          if (typeof endDate === 'string' && endDate.trim().length <= 10) {
            end.setHours(23, 59, 59, 999);
          }
          dateCond.$lte = end;
        }
      }
      if (Object.keys(dateCond).length > 0) {
        andConditions.push({ createdAt: dateCond });
      }
    }

    const filter = andConditions.length > 0 ? { $and: andConditions } : {};

    // Sort mapping
    let sortQuery = { createdAt: -1 };
    if (sort === 'oldest') sortQuery = { createdAt: 1 };
    else if (sort === 'amount-desc' || sort === 'total-desc') sortQuery = { totalAmount: -1 };
    else if (sort === 'amount-asc' || sort === 'total-asc') sortQuery = { totalAmount: 1 };
    else if (sort === 'status') sortQuery = { orderStatus: 1 };
    else if (sort === 'newest') sortQuery = { createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const total = await Order.countDocuments(filter);
    const orders = await Order.find(filter).sort(sortQuery).skip(skip).limit(limitNum);

    return res.json({
      success: true,
      count: orders.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      orders: orders.map(formatOrder),
    });
  } catch (error) {
    console.error('Admin list orders error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve orders for admin.',
      error: error.message,
    });
  }
});

/**
 * GET /api/admin/orders/:id - Get individual order details
 */
router.get('/orders/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const orConditions = [{ orderNumber: id }];
    if (isValidObjectId(id)) {
      orConditions.push({ _id: id });
    }

    const order = await Order.findOne({ $or: orConditions });
    if (!order) {
      return res.status(404).json({ success: false, message: `Order "${id}" not found.` });
    }

    return res.json({
      success: true,
      order: formatOrder(order),
    });
  } catch (error) {
    console.error('Admin get single order error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve order details.',
      error: error.message,
    });
  }
});

/**
 * PATCH & PUT /api/admin/orders/:id/status - Update order status, payment status, or fulfillment logistics
 */
const updateOrderStatusHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { orderStatus, paymentStatus, carrier, trackingNumber, estimatedDelivery } = req.body || {};

    const orConditions = [{ orderNumber: id }];
    if (isValidObjectId(id)) {
      orConditions.push({ _id: id });
    }

    const order = await Order.findOne({ $or: orConditions });
    if (!order) {
      return res.status(404).json({ success: false, message: `Order "${id}" not found.` });
    }

    const previousStatus = order.orderStatus;

    if (orderStatus !== undefined) {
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

      // If valid status change (not no-op)
      if (!transition.isNoOp) {
        // Stock management upon cancellation:
        // Restore stock when moving to Cancelled (idempotent: only if previous was not Cancelled and still reserved)
        if (orderStatus === 'Cancelled' && previousStatus !== 'Cancelled' && order.stockReserved !== false) {
          for (const item of order.items) {
            await Product.findOneAndUpdate(
              { $or: [{ originalId: item.productId }, { slug: item.slug }] },
              { $inc: { stock: item.quantity } }
            );
          }
          order.stockReserved = false;
        }

        order.orderStatus = orderStatus;

        // Automatically append a tracking event for this status change
        const statusTitles = {
          Confirmed: 'Order Confirmed & Payment Verified',
          Shipped: `Dispatched with ${order.carrier || 'BlueDart Express'}`,
          'Out for Delivery': 'Out for Delivery to Destination',
          Delivered: 'Delivered Successfully to Customer',
          Cancelled: 'Order Cancelled by Customer / Support',
        };
        const defaultDesc = {
          Confirmed: 'Order quality checked and packed securely in tamper-proof package.',
          Shipped: `Tracking AWB: ${order.trackingNumber || 'BD-TRK-LIVE'}. Handed over to logistics carrier.`,
          'Out for Delivery': 'Delivery executive is out for delivery to your shipping address.',
          Delivered: 'Order marked delivered and fulfilled.',
          Cancelled: 'Order cancelled.',
        };

        if (!Array.isArray(order.trackingEvents)) {
          order.trackingEvents = [];
        }

        order.trackingEvents.push({
          status: orderStatus,
          title: req.body.eventTitle || statusTitles[orderStatus] || `Order ${orderStatus}`,
          description: req.body.eventDescription || defaultDesc[orderStatus] || `Status updated to ${orderStatus}`,
          location: req.body.eventLocation || (order.shippingAddress?.city ? `${order.shippingAddress.city} Logistics Hub` : 'Central Logistics Facility'),
          timestamp: new Date(),
        });
      }
    }

    if (paymentStatus !== undefined) {
      const validPaymentStatuses = ['Pending', 'Paid', 'Failed', 'Refunded'];
      if (!validPaymentStatuses.includes(paymentStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid paymentStatus "${paymentStatus}". Allowed values: ${validPaymentStatuses.join(', ')}`,
        });
      }

      // Prevent marking unpaid Razorpay orders as Paid manually without verified Razorpay payment ID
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

      // Prevent manually reverting a verified Paid Razorpay order back to Pending or Failed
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

    // Logistics fields validation and trimming
    if (carrier !== undefined) {
      const trimmedCarrier = typeof carrier === 'string' ? carrier.trim() : '';
      if (trimmedCarrier.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Carrier name cannot exceed 100 characters.',
        });
      }
      order.carrier = trimmedCarrier;
    }

    if (trackingNumber !== undefined) {
      const trimmedTracking = typeof trackingNumber === 'string' ? trackingNumber.trim() : '';
      if (trimmedTracking.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Tracking number cannot exceed 100 characters.',
        });
      }
      order.trackingNumber = trimmedTracking;
    }

    if (estimatedDelivery !== undefined) {
      const trimmedEst = typeof estimatedDelivery === 'string' ? estimatedDelivery.trim() : '';
      if (trimmedEst.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Estimated delivery cannot exceed 100 characters.',
        });
      }
      order.estimatedDelivery = trimmedEst;
    }

    await order.save();

    return res.json({
      success: true,
      message: 'Order updated successfully.',
      order: formatOrder(order),
    });
  } catch (error) {
    console.error('Admin update order status error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update order.',
      ...(devErrorDetail(error) ? { error: devErrorDetail(error) } : {}),
    });
  }
};

router.patch('/orders/:id/status', updateOrderStatusHandler);
router.put('/orders/:id/status', updateOrderStatusHandler);
router.patch('/orders/:id', updateOrderStatusHandler);
router.put('/orders/:id', updateOrderStatusHandler);

/**
 * POST /api/admin/orders/:id/tracking-events - Add a real tracking event checkpoint
 */
router.post('/orders/:id/tracking-events', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, location, status } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Event title is required.',
      });
    }

    const orConditions = [{ orderNumber: id }];
    if (isValidObjectId(id)) {
      orConditions.push({ _id: id });
    }

    const order = await Order.findOne({ $or: orConditions });
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (!Array.isArray(order.trackingEvents)) {
      order.trackingEvents = [];
    }

    const newEvent = {
      status: status || order.orderStatus,
      title: title.trim(),
      description: description ? description.trim() : '',
      location: location ? location.trim() : 'Logistics Hub',
      timestamp: new Date(),
    };

    order.trackingEvents.push(newEvent);
    await order.save();

    return res.json({
      success: true,
      message: 'Tracking event recorded successfully.',
      event: newEvent,
      trackingEvents: order.trackingEvents,
    });
  } catch (error) {
    console.error('Error adding tracking event:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to record tracking event.',
      error: error.message,
    });
  }
});

// =========================================================================
// 3.5. FRAUD DETECTION & RISK INTELLIGENCE APIS
// =========================================================================

/**
 * GET /api/admin/fraud/stats - Overview aggregate statistics
 */
router.get('/fraud/stats', async (req, res) => {
  try {
    const [totalLogs, highRiskCount, mediumRiskCount, pendingReviewCount, clearedCount] = await Promise.all([
      FraudLog.countDocuments(),
      FraudLog.countDocuments({ riskLevel: 'High' }),
      FraudLog.countDocuments({ riskLevel: 'Medium' }),
      FraudLog.countDocuments({ status: 'pending_review' }),
      FraudLog.countDocuments({ status: 'cleared' }),
    ]);

    return res.json({
      success: true,
      stats: {
        totalScreened: totalLogs,
        highRisk: highRiskCount,
        mediumRisk: mediumRiskCount,
        pendingReview: pendingReviewCount,
        cleared: clearedCount,
      },
    });
  } catch (error) {
    console.error('Error fetching fraud stats:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch fraud stats.' });
  }
});

/**
 * GET /api/admin/fraud - List fraud logs with filtering & search
 */
router.get('/fraud', async (req, res) => {
  try {
    const { status, riskLevel, q, page = 1, limit = 50 } = req.query;
    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }
    if (riskLevel && riskLevel !== 'all') {
      query.riskLevel = riskLevel;
    }
    if (q && typeof q === 'string' && q.trim()) {
      const escaped = escapeRegex(q);
      query.$or = [
        { orderNumber: new RegExp(escaped, 'i') },
        { userEmail: new RegExp(escaped, 'i') },
        { customerName: new RegExp(escaped, 'i') },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [logs, total] = await Promise.all([
      FraudLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .populate('reviewedBy', 'name email')
        .lean(),
      FraudLog.countDocuments(query),
    ]);

    return res.json({
      success: true,
      count: logs.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)) || 1,
      logs,
    });
  } catch (error) {
    console.error('Error fetching fraud logs:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch fraud logs.' });
  }
});

/**
 * PATCH /api/admin/fraud/:id - Update fraud status and admin investigation notes
 */
router.patch('/fraud/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid fraud log ID format.' });
    }

    const log = await FraudLog.findById(id);
    if (!log) {
      return res.status(404).json({ success: false, message: 'Fraud log entry not found.' });
    }

    if (status) {
      if (!['pending_review', 'cleared', 'flagged_fraud'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid fraud status.' });
      }
      log.status = status;
      log.reviewedBy = req.user._id;
      log.reviewedAt = new Date();
    }

    if (adminNotes !== undefined) {
      log.adminNotes = String(adminNotes).trim();
    }

    await log.save();

    return res.json({
      success: true,
      message: `Fraud log status updated to "${log.status}".`,
      log,
    });
  } catch (error) {
    console.error('Error updating fraud log:', error);
    return res.status(500).json({ success: false, message: 'Failed to update fraud log.' });
  }
});

// =========================================================================
// 4. CUSTOMER MANAGEMENT APIS (With Privacy Protections)
// =========================================================================

/**
 * GET /api/admin/customers - List registered customers with order aggregates
 */
router.get('/customers', async (req, res) => {
  try {
    const { q, page = 1, limit = 50 } = req.query;
    const filter = { role: 'customer' };

    if (q && q.trim()) {
      const regex = new RegExp(q.trim().replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const total = await User.countDocuments(filter);
    // Explicitly exclude passwords, hashes, and internal tokens
    const customers = await User.find(filter)
      .select('-password -__v')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    // Aggregate orders & total spend for each customer from MongoDB Order collection
    const customerIds = customers.map((c) => c._id);
    const customerEmails = customers.map((c) => c.email.toLowerCase());

    const orderAgg = await Order.aggregate([
      {
        $match: {
          $or: [
            { user: { $in: customerIds } },
            { customerEmail: { $in: customerEmails } },
          ],
          orderStatus: { $ne: 'Cancelled' },
        },
      },
      {
        $group: {
          _id: { $ifNull: ['$user', '$customerEmail'] },
          totalOrders: { $sum: 1 },
          totalSpent: { $sum: '$totalAmount' },
        },
      },
    ]);

    const orderStatsMap = new Map();
    orderAgg.forEach((agg) => {
      orderStatsMap.set(String(agg._id), agg);
    });

    const formattedCustomers = customers.map((c) => {
      const stats = orderStatsMap.get(String(c._id)) || orderStatsMap.get(c.email.toLowerCase()) || {
        totalOrders: 0,
        totalSpent: 0,
      };

      const primaryAddress = c.addresses && c.addresses.length > 0 ? c.addresses[0] : null;

      const createdDate = new Date(c.createdAt || Date.now()).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

      return {
        id: c._id.toString(),
        name: c.name,
        email: c.email,
        phone: c.phone || 'N/A',
        city: primaryAddress?.city || 'Bengaluru',
        state: primaryAddress?.state || 'Karnataka',
        totalOrders: stats.totalOrders,
        totalSpent: stats.totalSpent,
        status: c.isActive ? 'Active' : 'Inactive',
        joinedDate: createdDate,
        avatarUrl: c.avatarUrl || '',
      };
    });

    return res.json({
      success: true,
      count: formattedCustomers.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      customers: formattedCustomers,
    });
  } catch (error) {
    console.error('Admin list customers error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve customers for admin.',
      error: error.message,
    });
  }
});

/**
 * GET /api/admin/customers/:id - View individual customer details and their orders
 */
router.get('/customers/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid customer ID format.' });
    }

    const customer = await User.findById(id).select('-password -__v');
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }

    const customerOrders = await Order.find({
      $or: [{ user: customer._id }, { customerEmail: customer.email.toLowerCase() }],
    }).sort({ createdAt: -1 });

    const totalSpent = customerOrders
      .filter((o) => o.orderStatus !== 'Cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    return res.json({
      success: true,
      customer: {
        id: customer._id.toString(),
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
        isActive: customer.isActive,
        addresses: customer.addresses || [],
        createdAt: customer.createdAt,
        totalOrders: customerOrders.length,
        totalSpent,
      },
      orders: customerOrders.map(formatOrder),
    });
  } catch (error) {
    console.error('Admin get single customer error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve customer details.',
      error: error.message,
    });
  }
});

// =========================================================================
// 5. NEWSLETTER SUBSCRIBERS & CAMPAIGNS (ADMIN MANAGEMENT)
// =========================================================================

/**
 * GET /api/admin/newsletter/subscribers - List all subscribers with search, filters & pagination
 */
router.get('/newsletter/subscribers', async (req, res) => {
  try {
    const { search = '', status = 'all', page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (status && status !== 'all') {
      filter.status = status;
    }
    if (search && search.trim()) {
      filter.email = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    const [subscribers, totalCount, totalAll, totalActive, totalUnsubscribed] = await Promise.all([
      Subscriber.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      Subscriber.countDocuments(filter),
      Subscriber.countDocuments(),
      Subscriber.countDocuments({ status: 'active' }),
      Subscriber.countDocuments({ status: 'unsubscribed' }),
    ]);

    const formattedSubscribers = subscribers.map((sub) => ({
      id: sub._id.toString(),
      email: sub.email,
      status: sub.status,
      subscriptionConsent: sub.subscriptionConsent,
      subscribedAt: sub.subscribedAt || sub.createdAt,
      unsubscribedAt: sub.unsubscribedAt,
      source: sub.source || 'footer',
      unsubscribeToken: sub.unsubscribeToken,
    }));

    return res.json({
      success: true,
      stats: {
        total: totalAll,
        active: totalActive,
        unsubscribed: totalUnsubscribed,
      },
      subscribers: formattedSubscribers,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(totalCount / limitNum) || 1,
        totalCount,
        limit: limitNum,
      },
    });
  } catch (error) {
    console.error('Admin get subscribers error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve newsletter subscribers.',
      error: error.message,
    });
  }
});

/**
 * GET /api/admin/newsletter/subscribers/export - Export subscribers as CSV
 */
router.get('/newsletter/subscribers/export', async (req, res) => {
  try {
    const subscribers = await Subscriber.find({}).sort({ createdAt: -1 }).lean();

    const headers = ['Email', 'Status', 'Consent', 'Subscribed Date', 'Unsubscribed Date', 'Source'];
    const rows = subscribers.map((sub) => [
      `"${sub.email}"`,
      `"${sub.status}"`,
      `"${sub.subscriptionConsent ? 'Yes' : 'No'}"`,
      `"${sub.subscribedAt ? new Date(sub.subscribedAt).toISOString() : ''}"`,
      `"${sub.unsubscribedAt ? new Date(sub.unsubscribedAt).toISOString() : ''}"`,
      `"${sub.source || 'footer'}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="electromart_subscribers.csv"');
    return res.send(csvContent);
  } catch (error) {
    console.error('Admin export subscribers error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to export subscribers as CSV.',
    });
  }
});

/**
 * PATCH /api/admin/newsletter/subscribers/:id/status - Toggle subscriber status
 */
router.patch('/newsletter/subscribers/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid subscriber ID.' });
    }

    if (!['active', 'unsubscribed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status. Must be active or unsubscribed.' });
    }

    const subscriber = await Subscriber.findById(id);
    if (!subscriber) {
      return res.status(404).json({ success: false, message: 'Subscriber not found.' });
    }

    subscriber.status = status;
    if (status === 'unsubscribed') {
      subscriber.subscriptionConsent = false;
      subscriber.unsubscribedAt = new Date();
    } else {
      subscriber.subscriptionConsent = true;
      subscriber.unsubscribedAt = null;
      subscriber.subscribedAt = new Date();
    }

    await subscriber.save();

    return res.json({
      success: true,
      message: `Subscriber marked as ${status}.`,
      subscriber: {
        id: subscriber._id.toString(),
        email: subscriber.email,
        status: subscriber.status,
        subscriptionConsent: subscriber.subscriptionConsent,
        subscribedAt: subscriber.subscribedAt,
        unsubscribedAt: subscriber.unsubscribedAt,
      },
    });
  } catch (error) {
    console.error('Admin update subscriber status error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update subscriber status.',
    });
  }
});

/**
 * GET /api/admin/newsletter/campaigns - List all email campaigns
 */
router.get('/newsletter/campaigns', async (req, res) => {
  try {
    const campaigns = await Campaign.find({}).sort({ createdAt: -1 }).lean();

    const formattedCampaigns = campaigns.map((camp) => ({
      id: camp._id.toString(),
      name: camp.name,
      subject: camp.subject,
      heading: camp.heading,
      message: camp.message,
      imageUrl: camp.imageUrl || '',
      productName: camp.productName || '',
      productPrice: camp.productPrice || 0,
      productDiscount: camp.productDiscount || 0,
      productDescription: camp.productDescription || '',
      ctaText: camp.ctaText || 'Shop Exclusive Deals',
      ctaUrl: camp.ctaUrl || '/products',
      status: camp.status,
      recipientsCount: camp.recipientsCount || 0,
      successCount: camp.successCount || 0,
      failureCount: camp.failureCount || 0,
      sentAt: camp.sentAt,
      testSentAt: camp.testSentAt,
      testEmail: camp.testEmail,
      createdAt: camp.createdAt,
    }));

    return res.json({
      success: true,
      campaigns: formattedCampaigns,
    });
  } catch (error) {
    console.error('Admin get campaigns error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve email campaigns.',
    });
  }
});

/**
 * POST /api/admin/newsletter/campaigns - Create a new email campaign draft
 */
router.post('/newsletter/campaigns', async (req, res) => {
  try {
    const {
      name,
      subject,
      heading,
      message,
      imageUrl = '',
      productName = '',
      productPrice = 0,
      productDiscount = 0,
      productDescription = '',
      ctaText = 'Shop Exclusive Deals',
      ctaUrl = '/products',
    } = req.body || {};

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Campaign name is required.' });
    }
    if (!subject || !subject.trim()) {
      return res.status(400).json({ success: false, message: 'Email subject is required.' });
    }
    if (!heading || !heading.trim()) {
      return res.status(400).json({ success: false, message: 'Email heading is required.' });
    }
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Campaign message is required.' });
    }

    const campaign = new Campaign({
      name: name.trim(),
      subject: subject.trim(),
      heading: heading.trim(),
      message: message.trim(),
      imageUrl: imageUrl.trim(),
      productName: productName.trim(),
      productPrice: Number(productPrice) || 0,
      productDiscount: Number(productDiscount) || 0,
      productDescription: productDescription.trim(),
      ctaText: ctaText.trim() || 'Shop Exclusive Deals',
      ctaUrl: ctaUrl.trim() || '/products',
      status: 'draft',
    });

    await campaign.save();

    return res.status(201).json({
      success: true,
      message: 'Campaign created successfully in draft status.',
      campaign: {
        id: campaign._id.toString(),
        name: campaign.name,
        subject: campaign.subject,
        heading: campaign.heading,
        message: campaign.message,
        imageUrl: campaign.imageUrl,
        productName: campaign.productName,
        productPrice: campaign.productPrice,
        productDiscount: campaign.productDiscount,
        productDescription: campaign.productDescription,
        ctaText: campaign.ctaText,
        ctaUrl: campaign.ctaUrl,
        status: campaign.status,
        createdAt: campaign.createdAt,
      },
    });
  } catch (error) {
    console.error('Admin create campaign error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create campaign.',
      error: error.message,
    });
  }
});

/**
 * POST /api/admin/newsletter/campaigns/:id/test - Send preview test email to admin
 */
router.post('/newsletter/campaigns/:id/test', async (req, res) => {
  try {
    const { id } = req.params;
    const { testEmail } = req.body || {};

    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid campaign ID.' });
    }

    const recipient = (testEmail || req.user.email || '').trim().toLowerCase();
    if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      return res.status(400).json({ success: false, message: 'Valid recipient email address is required.' });
    }

    const campaign = await Campaign.findById(id);
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    const mailResult = await sendCampaignTestEmail({
      to: recipient,
      campaign: campaign.toObject(),
    });

    if (!mailResult || !mailResult.success) {
      return res.status(500).json({
        success: false,
        message: `Failed to dispatch test email to ${recipient}. Please check SMTP configuration.`,
        error: mailResult?.error || 'SMTP delivery failed',
      });
    }

    campaign.testSentAt = new Date();
    campaign.testEmail = recipient;
    await campaign.save();

    return res.json({
      success: true,
      message: `Test email successfully dispatched to ${recipient}!`,
      testEmail: recipient,
    });
  } catch (error) {
    console.error('Admin test campaign error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to dispatch test email.',
      error: error.message,
    });
  }
});

/**
 * POST /api/admin/newsletter/campaigns/:id/send - Broadcast campaign to active consenting subscribers
 */
router.post('/newsletter/campaigns/:id/send', async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid campaign ID.' });
    }

    const campaign = await Campaign.findById(id);
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    // Duplicate sending guard
    if (campaign.status === 'completed' || campaign.status === 'sending') {
      return res.status(400).json({
        success: false,
        message: 'This campaign has already been broadcasted or is currently being sent.',
      });
    }

    // Query active subscribers with explicit consent
    const activeSubscribers = await Subscriber.find({
      status: 'active',
      subscriptionConsent: true,
    });

    if (activeSubscribers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No active consenting subscribers found in database to broadcast this campaign.',
      });
    }

    // Update status to sending
    campaign.status = 'sending';
    campaign.recipientsCount = activeSubscribers.length;
    await campaign.save();

    const siteUrl = getPrimaryFrontendUrl();
    let successes = 0;
    let failures = 0;

    // Send emails in controlled batches with delay to respect SMTP rate limits
    for (const sub of activeSubscribers) {
      const unsubscribeUrl = `${siteUrl}/unsubscribe?email=${encodeURIComponent(sub.email)}&token=${encodeURIComponent(sub.unsubscribeToken)}`;
      const result = await sendCampaignEmail({
        to: sub.email,
        campaign: campaign.toObject(),
        unsubscribeUrl,
      });

      if (result && result.success) {
        successes++;
      } else {
        failures++;
      }

      // Small throttling delay (50ms) to prevent SMTP socket saturation
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    campaign.status = 'completed';
    campaign.successCount = successes;
    campaign.failureCount = failures;
    campaign.sentAt = new Date();
    await campaign.save();

    console.log(`[CAMPAIGN COMPLETED] Campaign "${campaign.name}" sent to ${activeSubscribers.length} subscribers (${successes} succeeded, ${failures} failed).`);

    return res.json({
      success: true,
      message: `Campaign broadcast completed! ${successes} delivered, ${failures} failed.`,
      summary: {
        campaignId: campaign._id.toString(),
        recipientsCount: activeSubscribers.length,
        successCount: successes,
        failureCount: failures,
        sentAt: campaign.sentAt,
      },
    });
  } catch (error) {
    console.error('Admin broadcast campaign error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to broadcast campaign.',
      error: error.message,
    });
  }
});

module.exports = router;
