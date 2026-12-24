const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Campaign name is required'],
      trim: true,
    },
    subject: {
      type: String,
      required: [true, 'Email subject is required'],
      trim: true,
    },
    heading: {
      type: String,
      required: [true, 'Email heading is required'],
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Campaign message content is required'],
      trim: true,
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    productName: {
      type: String,
      default: '',
      trim: true,
    },
    productPrice: {
      type: Number,
      default: 0,
    },
    productDiscount: {
      type: Number,
      default: 0,
    },
    productDescription: {
      type: String,
      default: '',
      trim: true,
    },
    ctaText: {
      type: String,
      default: 'Shop Exclusive Deals',
      trim: true,
    },
    ctaUrl: {
      type: String,
      default: '/products',
      trim: true,
    },
    status: {
      type: String,
      enum: ['draft', 'sending', 'completed', 'failed'],
      default: 'draft',
      index: true,
    },
    recipientsCount: {
      type: Number,
      default: 0,
    },
    successCount: {
      type: Number,
      default: 0,
    },
    failureCount: {
      type: Number,
      default: 0,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    testSentAt: {
      type: Date,
      default: null,
    },
    testEmail: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports =
  mongoose.models.Campaign || mongoose.model('Campaign', campaignSchema);
