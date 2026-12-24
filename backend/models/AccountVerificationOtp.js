const mongoose = require('mongoose');

const accountVerificationOtpSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['email', 'phone'],
      required: true,
    },
    targetValue: {
      type: String,
      required: true,
      trim: true,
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
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // Auto-expire in MongoDB
    },
  },
  {
    timestamps: true,
  }
);

accountVerificationOtpSchema.index({ userId: 1, type: 1 }, { unique: true });

module.exports =
  mongoose.models.AccountVerificationOtp ||
  mongoose.model('AccountVerificationOtp', accountVerificationOtpSchema);
