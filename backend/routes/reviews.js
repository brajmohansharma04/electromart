const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { protect, optionalAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * Helper to update Product collection rating & reviewCount aggregate
 */
async function updateProductRatingAggregate(slug) {
  try {
    const stats = await Review.aggregate([
      { $match: { productSlug: slug, status: 'published' } },
      {
        $group: {
          _id: '$productSlug',
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    if (stats.length > 0) {
      await Product.findOneAndUpdate(
        { slug },
        {
          rating: Math.round(stats[0].avgRating * 10) / 10,
          reviewCount: stats[0].count,
        }
      );
    }
  } catch (err) {
    console.error('Error updating product rating aggregate:', err);
  }
}

/**
 * @route   GET /api/reviews/product/:slug
 * @desc    Fetch reviews for a product with breakdown & average
 * @access  Public / Optional Auth
 */
router.get('/product/:slug', optionalAuth, async (req, res) => {
  try {
    const { slug } = req.params;
    const { sort = 'recent', rating } = req.query;

    const query = { productSlug: slug, status: 'published' };
    if (rating) {
      query.rating = Number(rating);
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'highest') sortOption = { rating: -1, createdAt: -1 };
    if (sort === 'lowest') sortOption = { rating: 1, createdAt: -1 };
    if (sort === 'helpful') sortOption = { helpfulVotes: -1, createdAt: -1 };

    const [reviews, allReviewsForStats] = await Promise.all([
      Review.find(query).sort(sortOption).lean(),
      Review.find({ productSlug: slug, status: 'published' }).select('rating').lean(),
    ]);

    // Calculate rating distribution breakdown
    const totalCount = allReviewsForStats.length;
    const ratingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let ratingSum = 0;

    for (const r of allReviewsForStats) {
      const star = Math.min(5, Math.max(1, Math.round(r.rating)));
      ratingBreakdown[star] = (ratingBreakdown[star] || 0) + 1;
      ratingSum += r.rating;
    }

    const averageRating = totalCount > 0 ? Math.round((ratingSum / totalCount) * 10) / 10 : 4.8;

    // Check if current user has already reviewed
    let userHasReviewed = false;
    let userReviewId = null;
    if (req.user) {
      const existing = await Review.findOne({ productSlug: slug, user: req.user._id });
      if (existing) {
        userHasReviewed = true;
        userReviewId = existing._id;
      }
    }

    return res.json({
      success: true,
      count: reviews.length,
      totalCount,
      averageRating,
      ratingBreakdown,
      userHasReviewed,
      userReviewId,
      reviews,
    });
  } catch (error) {
    console.error('Get reviews error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve product reviews.',
      error: error.message,
    });
  }
});

/**
 * @route   POST /api/reviews
 * @desc    Submit a verified customer review
 * @access  Private (Authenticated users)
 */
router.post('/', protect, async (req, res) => {
  try {
    const { productSlug, rating, title, comment, images } = req.body || {};

    if (
      typeof productSlug !== 'string' ||
      !productSlug.trim() ||
      !rating ||
      typeof title !== 'string' ||
      !title.trim() ||
      typeof comment !== 'string' ||
      !comment.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Product slug, rating (1-5), title, and comment are required.',
      });
    }

    const numRating = Number(rating);
    if (numRating < 1 || numRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be an integer between 1 and 5.',
      });
    }

    // Check for existing review by this user on this product (prevent duplicate)
    const existing = await Review.findOne({ productSlug, user: req.user._id });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted a review for this product. You can update your existing review.',
      });
    }

    // Verify purchase status against MongoDB Orders collection
    const userEmail = (req.user.email || '').toLowerCase().trim();
    const orderWithProduct = await Order.findOne({
      $or: [{ user: req.user._id }, { customerEmail: userEmail }],
      orderStatus: { $ne: 'Cancelled' },
      'items.slug': productSlug,
    });

    const isVerifiedPurchase = Boolean(orderWithProduct);

    const newReview = new Review({
      productSlug: productSlug.trim(),
      user: req.user._id,
      userName: req.user.name || 'ElectroMart Customer',
      userEmail,
      rating: numRating,
      title: title.trim(),
      comment: comment.trim(),
      images: Array.isArray(images) ? images : [],
      isVerifiedPurchase,
      status: 'published',
    });

    await newReview.save();

    // Update product rating aggregate in background
    updateProductRatingAggregate(productSlug);

    return res.status(201).json({
      success: true,
      message: 'Your review has been successfully posted. Thank you for your feedback!',
      review: newReview,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted a review for this product.',
      });
    }
    console.error('Submit review error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit review.',
      error: error.message,
    });
  }
});

/**
 * @route   POST /api/reviews/:id/vote
 * @desc    Upvote "Was this helpful?"
 * @access  Private
 */
router.post('/:id/vote', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const review = await Review.findById(id);

    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    const userIdStr = req.user._id.toString();
    const hasVoted = (review.votedUsers || []).some((u) => u.toString() === userIdStr);

    if (hasVoted) {
      // Toggle off
      review.votedUsers = review.votedUsers.filter((u) => u.toString() !== userIdStr);
      review.helpfulVotes = Math.max(0, review.helpfulVotes - 1);
    } else {
      // Vote up
      review.votedUsers.push(req.user._id);
      review.helpfulVotes += 1;
    }

    await review.save();

    return res.json({
      success: true,
      helpfulVotes: review.helpfulVotes,
      hasVoted: !hasVoted,
    });
  } catch (error) {
    console.error('Vote review error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to record vote.',
      error: error.message,
    });
  }
});

/**
 * @route   DELETE /api/reviews/:id
 * @desc    Delete review (Author or Admin only)
 * @access  Private
 */
router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const review = await Review.findById(id);

    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    const isAuthor = review.user.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this review.' });
    }

    const slug = review.productSlug;
    await Review.findByIdAndDelete(id);

    updateProductRatingAggregate(slug);

    return res.json({
      success: true,
      message: 'Review deleted successfully.',
    });
  } catch (error) {
    console.error('Delete review error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete review.',
      error: error.message,
    });
  }
});

/**
 * @route   GET /api/reviews/admin/all
 * @desc    Admin: List all customer reviews with moderation filters
 * @access  Admin only
 */
router.get('/admin/all', protect, requireAdmin, async (req, res) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }

    const reviews = await Review.find(query).sort({ createdAt: -1 }).limit(Number(limit)).lean();
    const count = await Review.countDocuments(query);

    return res.json({
      success: true,
      count,
      reviews,
    });
  } catch (error) {
    console.error('Admin list reviews error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve reviews for moderation.',
      error: error.message,
    });
  }
});

/**
 * @route   PATCH /api/reviews/:id/status
 * @desc    Admin: Moderate review status (published, flagged)
 * @access  Admin only
 */
router.patch('/:id/status', protect, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['published', 'pending', 'flagged'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid review status.' });
    }

    const review = await Review.findByIdAndUpdate(id, { status }, { new: true });
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    updateProductRatingAggregate(review.productSlug);

    return res.json({
      success: true,
      message: `Review marked as "${status}".`,
      review,
    });
  } catch (error) {
    console.error('Moderate review error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update review status.',
      error: error.message,
    });
  }
});

module.exports = router;
