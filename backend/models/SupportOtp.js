const mongoose = require('mongoose');

const supportOtpSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      trim: true,
      default: 'Customer',
    },
    otpHash: {
      type: String,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 5,
    },
    lastResentAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // Auto-deletes from MongoDB when expired
    },
  },
  {
    timestamps: true,
  }
);

supportOtpSchema.index({ sessionId: 1, phone: 1 }, { unique: true });

module.exports =
  mongoose.models.SupportOtp ||
  mongoose.model('SupportOtp', supportOtpSchema);
