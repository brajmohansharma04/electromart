const express = require('express');
const Coupon = require('../models/Coupon');
const { protect, optionalAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/coupons/active
 * @desc    Fetch all active, valid coupons for display in available coupons modal
 * @access  Public
 */
router.get('/active', async (req, res) => {
  try {
    const now = new Date();
    const coupons = await Coupon.find({
      isActive: true,
      expiryDate: { $gt: now },
      $expr: { $lt: ['$usedCount', '$usageLimit'] },
    })
      .select('code description discountType discountValue minOrderValue maxDiscountLimit expiryDate')
      .sort({ discountValue: -1 })
      .lean();

    return res.json({
      success: true,
      count: coupons.length,
      coupons,
    });
  } catch (error) {
    console.error('Fetch active coupons error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve active coupons.',
      error: error.message,
    });
  }
});

/**
 * @route   POST /api/coupons/validate
 * @desc    Validate a coupon code against a subtotal and customer profile
 * @access  Public / Optional Auth
 */
router.post('/validate', optionalAuth, async (req, res) => {
  try {
    const { code, subtotal } = req.body;

    if (!code || typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: 'Please enter a coupon code.',
      });
    }

    const numericSubtotal = Number(subtotal) || 0;
    if (numericSubtotal <= 0) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: 'Your cart is empty.',
      });
    }

    const cleanCode = code.trim().toUpperCase();
    const coupon = await Coupon.findOne({ code: cleanCode });

    if (!coupon) {
      return res.status(404).json({
        success: false,
        valid: false,
        message: `Coupon code "${cleanCode}" is invalid.`,
      });
    }

    if (!coupon.isActive) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: `Coupon "${cleanCode}" is no longer active.`,
      });
    }

    if (new Date() > new Date(coupon.expiryDate)) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: `Coupon "${cleanCode}" has expired.`,
      });
    }

    if (coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: `Coupon "${cleanCode}" has reached its total usage limit.`,
      });
    }

    // Minimum order value check
    if (numericSubtotal < coupon.minOrderValue) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: `Coupon "${cleanCode}" requires a minimum order of ₹${coupon.minOrderValue.toLocaleString('en-IN')}. (Cart subtotal: ₹${numericSubtotal.toLocaleString('en-IN')})`,
      });
    }

    // Check user per-customer usage limit if user is identified
    const user = req.user;
    const bodyEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const userEmail = (user && user.email ? user.email : bodyEmail).toLowerCase().trim();
    if (userEmail && Array.isArray(coupon.usedBy)) {
      const timesUsed = coupon.usedBy.filter(
        (u) =>
          (user && u.userId && u.userId.toString() === user._id.toString()) ||
          (u.email && u.email === userEmail)
      ).length;

      if (timesUsed >= (coupon.userUsageLimit || 1)) {
        return res.status(400).json({
          success: false,
          valid: false,
          message: `You have already used coupon "${cleanCode}" the maximum allowed times (${coupon.userUsageLimit}).`,
        });
      }
    }

    // Calculate discount amount
    let discountAmount = 0;
    if (coupon.discountType === 'percentage') {
      discountAmount = Math.round((numericSubtotal * coupon.discountValue) / 100);
      if (coupon.maxDiscountLimit && coupon.maxDiscountLimit > 0) {
        discountAmount = Math.min(discountAmount, coupon.maxDiscountLimit);
      }
    } else {
      discountAmount = Math.min(coupon.discountValue, numericSubtotal);
    }

    return res.json({
      success: true,
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount,
      finalSubtotal: Math.max(0, numericSubtotal - discountAmount),
      description: coupon.description,
      message: `Coupon "${coupon.code}" applied! You saved ₹${discountAmount.toLocaleString('en-IN')}.`,
    });
  } catch (error) {
    console.error('Validate coupon error:', error);
    return res.status(500).json({
      success: false,
      valid: false,
      message: 'Failed to validate coupon.',
      error: error.message,
    });
  }
});

/**
 * @route   GET /api/coupons
 * @desc    Admin: List all coupons with usage statistics
 * @access  Admin only
 */
router.get('/', protect, requireAdmin, async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
    return res.json({
      success: true,
      coupons,
    });
  } catch (error) {
    console.error('Admin list coupons error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch coupons.',
      error: error.message,
    });
  }
});

/**
 * @route   POST /api/coupons
 * @desc    Admin: Create a new coupon
 * @access  Admin only
 */
router.post('/', protect, requireAdmin, async (req, res) => {
  try {
    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderValue,
      maxDiscountLimit,
      expiryDate,
      usageLimit,
      userUsageLimit,
      isActive,
    } = req.body;

    if (!code || !code.trim()) {
      return res.status(400).json({ success: false, message: 'Coupon code is required.' });
    }

    const cleanCode = code.trim().toUpperCase();
    const existing = await Coupon.findOne({ code: cleanCode });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Coupon with code "${cleanCode}" already exists.`,
      });
    }

    const newCoupon = new Coupon({
      code: cleanCode,
      description: description ? description.trim() : '',
      discountType: discountType || 'percentage',
      discountValue: Number(discountValue) || 10,
      minOrderValue: Number(minOrderValue) || 0,
      maxDiscountLimit: Number(maxDiscountLimit) || 0,
      expiryDate: expiryDate ? new Date(expiryDate) : new Date(Date.now() + 30 * 24 * 3600 * 1000),
      usageLimit: Number(usageLimit) || 500,
      userUsageLimit: Number(userUsageLimit) || 1,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    await newCoupon.save();

    return res.status(201).json({
      success: true,
      message: `Coupon "${cleanCode}" created successfully.`,
      coupon: newCoupon,
    });
  } catch (error) {
    console.error('Create coupon error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create coupon.',
      error: error.message,
    });
  }
});

/**
 * @route   PATCH /api/coupons/:id
 * @desc    Admin: Update coupon
 * @access  Admin only
 */
router.patch('/:id', protect, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    if (updates.code) {
      updates.code = updates.code.trim().toUpperCase();
    }

    const coupon = await Coupon.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found.' });
    }

    return res.json({
      success: true,
      message: `Coupon "${coupon.code}" updated.`,
      coupon,
    });
  } catch (error) {
    console.error('Update coupon error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update coupon.',
      error: error.message,
    });
  }
});

/**
 * @route   DELETE /api/coupons/:id
 * @desc    Admin: Delete coupon
 * @access  Admin only
 */
router.delete('/:id', protect, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Coupon.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Coupon not found.' });
    }

    return res.json({
      success: true,
      message: `Coupon "${deleted.code}" deleted.`,
    });
  } catch (error) {
    console.error('Delete coupon error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete coupon.',
      error: error.message,
    });
  }
});

module.exports = router;
