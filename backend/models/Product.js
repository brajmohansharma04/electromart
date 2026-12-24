const mongoose = require('mongoose');

// Product Schema
const productSchema = new mongoose.Schema(
  {
    originalId: {
      type: String,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      index: true,
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    brand: {
      type: String,
      required: [true, 'Product brand is required'],
      trim: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Product category is required'],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price must be a positive number'],
    },
    originalPrice: {
      type: Number,
      required: [true, 'Original price is required'],
      min: [0, 'Original price must be a positive number'],
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
    },
    images: {
      type: [String],
      required: [true, 'At least one product image is required'],
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length > 0;
        },
        message: 'Product must have at least one image',
      },
    },
    rating: {
      type: Number,
      default: 4.5,
      min: [1, 'Rating must be at least 1.0'],
      max: [5, 'Rating cannot exceed 5.0'],
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: [0, 'Review count cannot be negative'],
    },
    productType: {
      type: String,
      enum: ['new', 'used'],
      default: 'new',
      required: true,
      index: true,
    },
    condition: {
      type: String,
      enum: ['Brand New', 'Like New', 'Excellent', 'Good', 'Fair', 'Refurbished'],
      default: 'Brand New',
    },
    stock: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    specifications: {
      type: Map,
      of: String,
      default: {},
    },
    warranty: {
      type: String,
      default: '1 Year Warranty',
      trim: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isNewArrival: {
      type: Boolean,
      default: false,
      index: true,
    },

    // Pre-Owned / Refurbished Specific Fields
    purchaseYear: {
      type: Number,
    },
    batteryHealth: {
      type: Number,
      min: [0, 'Battery health cannot be below 0%'],
      max: [100, 'Battery health cannot exceed 100%'],
    },
    physicalCondition: {
      type: String,
      trim: true,
    },
    accessories: {
      type: [String],
      default: [],
    },
    knownDefects: {
      type: String,
      default: 'None',
      trim: true,
    },
    inspectionStatus: {
      type: String,
      default: '30-Point Verified Inspection Pass',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound text index for fast search queries
productSchema.index({
  name: 'text',
  brand: 'text',
  category: 'text',
  description: 'text',
});

module.exports = mongoose.models.Product || mongoose.model('Product', productSchema);
