const express = require('express');
const Category = require('../models/Category');
const Product = require('../models/Product');
const { connectDB } = require('../db');
const { protect, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Helper to format category for client consistency
function formatCategory(doc) {
  const c = doc.toObject ? doc.toObject() : doc;
  return {
    ...c,
    id: c.originalId || c._id.toString(),
  };
}

// ----------------------------------------------------
// 1. GET /api/categories - Fetch all categories
// ----------------------------------------------------
router.get('/', async (req, res) => {
  try {
    await connectDB();

    const { activeOnly = 'true' } = req.query;
    const filter = {};
    if (activeOnly === 'true') {
      filter.isActive = true;
    }

    const categories = await Category.find(filter).sort({ name: 1 });

    // Ensure item counts reflect live products
    const formatted = await Promise.all(
      categories.map(async (cat) => {
        const liveCount = await Product.countDocuments({ category: cat.slug });
        const obj = formatCategory(cat);
        obj.itemCount = liveCount > 0 ? liveCount : (cat.itemCount || 0);
        return obj;
      })
    );

    return res.status(200).json({
      success: true,
      count: formatted.length,
      data: formatted,
    });
  } catch (error) {
    console.error('Error fetching categories:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch categories.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 2. GET /api/categories/:identifier - Single category & its products
// ----------------------------------------------------
router.get('/:identifier', async (req, res) => {
  try {
    await connectDB();
    const identifier = req.params.identifier.trim();

    let category = null;

    // 1. Try finding by slug
    category = await Category.findOne({ slug: identifier.toLowerCase() });

    // 2. Try by originalId (e.g. cat-smartphones)
    if (!category) {
      category = await Category.findOne({ originalId: identifier });
    }

    // 3. Try by _id
    if (!category && identifier.match(/^[0-9a-fA-F]{24}$/)) {
      category = await Category.findById(identifier);
    }

    if (!category) {
      return res.status(404).json({
        success: false,
        message: `Category with identifier "${identifier}" not found.`,
      });
    }

    // Find all products in this category
    const products = await Product.find({ category: category.slug }).sort({ isFeatured: -1, price: 1 });

    const formattedCategory = formatCategory(category);
    formattedCategory.itemCount = products.length;

    return res.status(200).json({
      success: true,
      data: formattedCategory,
      productsCount: products.length,
      products: products.map((p) => {
        const obj = p.toObject ? p.toObject() : p;
        return { ...obj, id: obj.originalId || obj._id.toString() };
      }),
    });
  } catch (error) {
    console.error('Error fetching single category:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch category details.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 3. POST /api/categories - Create new category (Admin only)
// ----------------------------------------------------
router.post('/', protect, requireAdmin, async (req, res) => {
  try {
    await connectDB();
    const { name, slug, description, icon, image } = req.body || {};

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required.',
      });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Category name must be at least 2 characters long.',
      });
    }

    // Generate slug if not provided
    const targetSlug = (slug || name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');

    // Check duplicate slug
    const existing = await Category.findOne({ slug: targetSlug });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Category with slug "${targetSlug}" already exists.`,
      });
    }

    const newCategory = new Category({
      name: name.trim(),
      slug: targetSlug,
      description: description ? description.trim() : '',
      icon: icon ? icon.trim() : 'tag',
      image: image ? image.trim() : '',
      itemCount: 0,
      isActive: true,
    });

    const savedCategory = await newCategory.save();

    return res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      data: formatCategory(savedCategory),
    });
  } catch (error) {
    console.error('Error creating category:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to create category.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 4. PUT /api/categories/:id - Update category (Admin only)
// ----------------------------------------------------
router.put('/:id', protect, requireAdmin, async (req, res) => {
  try {
    await connectDB();
    const id = req.params.id.trim();
    const { name, description, icon, image, isActive } = req.body || {};

    let category = null;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      category = await Category.findById(id);
    }
    if (!category) {
      category = await Category.findOne({ slug: id.toLowerCase() });
    }

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    if (name && name.trim()) {
      if (name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Category name must be at least 2 characters long.',
        });
      }
      category.name = name.trim();
    }

    if (description !== undefined) category.description = description.trim();
    if (icon !== undefined) category.icon = icon.trim();
    if (image !== undefined) category.image = image.trim();
    if (isActive !== undefined) category.isActive = Boolean(isActive);

    const updated = await category.save();

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully.',
      data: formatCategory(updated),
    });
  } catch (error) {
    console.error('Error updating category:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to update category.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 5. DELETE /api/categories/:id - Safe deletion (Admin only, blocks if products exist)
// ----------------------------------------------------
router.delete('/:id', protect, requireAdmin, async (req, res) => {
  try {
    await connectDB();
    const id = req.params.id.trim();

    let category = null;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      category = await Category.findById(id);
    }
    if (!category) {
      category = await Category.findOne({ slug: id.toLowerCase() });
    }

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    // Safety constraint: Prevent deletion if products exist in this category
    const linkedProductsCount = await Product.countDocuments({ category: category.slug });
    if (linkedProductsCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category "${category.name}" because ${linkedProductsCount} product(s) are currently assigned to it. Please reassign or delete those products first.`,
      });
    }

    await Category.findByIdAndDelete(category._id);

    return res.status(200).json({
      success: true,
      message: `Category "${category.name}" deleted successfully.`,
    });
  } catch (error) {
    console.error('Error deleting category:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete category.',
      error: error.message,
    });
  }
});

module.exports = router;
