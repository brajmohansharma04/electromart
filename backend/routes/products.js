const express = require('express');
const Product = require('../models/Product');
const { connectDB } = require('../db');

const router = express.Router();

// Helper to format product for client consistency
function formatProduct(doc) {
  const p = doc.toObject ? doc.toObject() : doc;
  return {
    ...p,
    id: p.originalId || p._id.toString(),
  };
}

// ----------------------------------------------------
// 1. GET /api/products - Query, Filter, Search, Sort & Paginate
// ----------------------------------------------------
router.get('/', async (req, res) => {
  try {
    await connectDB();

    const {
      q,
      search,
      category,
      brand,
      productType,
      condition,
      minPrice,
      maxPrice,
      isFeatured,
      isNewArrival,
      sort,
      page = 1,
      limit = 24,
    } = req.query;

    const filter = {};

    // 1. Search Query (name, brand, category, description)
    const searchTerm = (q || search || '').trim();
    if (searchTerm) {
      const searchRegex = new RegExp(searchTerm.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'i');
      filter.$or = [
        { name: searchRegex },
        { brand: searchRegex },
        { category: searchRegex },
        { description: searchRegex },
      ];
    }

    // 2. Category Filter
    if (category && category !== 'all') {
      if (category.includes(',')) {
        filter.category = { $in: category.split(',').map((c) => c.trim().toLowerCase()) };
      } else {
        filter.category = category.trim().toLowerCase();
      }
    }

    // 3. Product Type Filter ('new' | 'used')
    if (productType && productType !== 'all') {
      filter.productType = productType.trim().toLowerCase();
    }

    // 4. Brand Filter
    if (brand && brand !== 'all') {
      if (brand.includes(',')) {
        filter.brand = { $in: brand.split(',').map((b) => b.trim()) };
      } else {
        filter.brand = brand.trim();
      }
    }

    // 5. Condition Filter
    if (condition && condition !== 'all') {
      if (condition.includes(',')) {
        filter.condition = { $in: condition.split(',').map((c) => c.trim()) };
      } else {
        filter.condition = condition.trim();
      }
    }

    // 6. Price Range Filter
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && !isNaN(Number(minPrice))) {
        filter.price.$gte = Number(minPrice);
      }
      if (maxPrice !== undefined && !isNaN(Number(maxPrice))) {
        filter.price.$lte = Number(maxPrice);
      }
    }

    // 7. Customer Rating Filter
    if (req.query.minRating !== undefined && !isNaN(Number(req.query.minRating)) && Number(req.query.minRating) > 0) {
      filter.rating = { $gte: Number(req.query.minRating) };
    }

    // 8. Stock Availability Filter
    if (req.query.inStockOnly === 'true' || req.query.inStock === 'true') {
      filter.stock = { $gt: 0 };
    }

    // 9. Featured / New Arrival flags
    if (isFeatured === 'true') {
      filter.isFeatured = true;
    }
    if (isNewArrival === 'true') {
      filter.isNewArrival = true;
    }

    // 10. Sorting options
    let sortQuery = { isFeatured: -1, createdAt: -1 };
    switch (sort) {
      case 'price-asc':
      case 'price_asc':
        sortQuery = { price: 1 };
        break;
      case 'price-desc':
      case 'price_desc':
        sortQuery = { price: -1 };
        break;
      case 'rating':
      case 'rating-desc':
      case 'highest-rated':
        sortQuery = { rating: -1, reviewCount: -1 };
        break;
      case 'best-selling':
      case 'bestselling':
        sortQuery = { reviewCount: -1, rating: -1 };
        break;
      case 'discount':
        sortQuery = { discount: -1 };
        break;
      case 'newest':
        sortQuery = { createdAt: -1 };
        break;
      case 'name-asc':
        sortQuery = { name: 1 };
        break;
      case 'name-desc':
        sortQuery = { name: -1 };
        break;
      default:
        sortQuery = { isFeatured: -1, createdAt: -1 };
    }

    // 9. Pagination
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 24));
    const skip = (pageNum - 1) * limitNum;

    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .sort(sortQuery)
      .skip(skip)
      .limit(limitNum);

    const formattedProducts = products.map(formatProduct);

    return res.status(200).json({
      success: true,
      count: formattedProducts.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      data: formattedProducts,
    });
  } catch (error) {
    console.error('Error fetching products:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch products.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 2. GET /api/products/meta/filters & /api/products/filters - Get aggregate filter options
// ----------------------------------------------------
router.get(['/meta/filters', '/filters'], async (req, res) => {
  try {
    await connectDB();

    const [categories, brands, priceStats] = await Promise.all([
      Product.distinct('category'),
      Product.distinct('brand'),
      Product.aggregate([
        {
          $group: {
            _id: null,
            minPrice: { $min: '$price' },
            maxPrice: { $max: '$price' },
          },
        },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      categories,
      brands,
      priceRange: {
        min: priceStats[0]?.minPrice || 0,
        max: priceStats[0]?.maxPrice || 100000,
      },
    });
  } catch (error) {
    console.error('Error fetching filter metadata:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch filter metadata.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 3. GET /api/products/:identifier - Single product by slug or ID
// ----------------------------------------------------
router.get('/:identifier', async (req, res) => {
  try {
    await connectDB();
    const identifier = req.params.identifier.trim();

    let product = null;

    // 1. Try finding by slug
    product = await Product.findOne({ slug: identifier.toLowerCase() });

    // 2. If not found, try by originalId (e.g. prod-phone-1)
    if (!product) {
      product = await Product.findOne({ originalId: identifier });
    }

    // 3. If not found and valid ObjectId, try by _id
    if (!product && identifier.match(/^[0-9a-fA-F]{24}$/)) {
      product = await Product.findById(identifier);
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product with identifier "${identifier}" not found.`,
      });
    }

    return res.status(200).json({
      success: true,
      data: formatProduct(product),
    });
  } catch (error) {
    console.error('Error fetching product by identifier:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch product details.',
      error: error.message,
    });
  }
});

module.exports = router;
