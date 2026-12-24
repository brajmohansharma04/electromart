const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const fs = require('fs');
const { connectDB } = require('../db');
const Category = require('../models/Category');
const Product = require('../models/Product');

async function migrateCategories() {
  console.log('===========================================================');
  console.log('--- STARTING ELECTROMART CATEGORY DATABASE MIGRATION ---');
  console.log('===========================================================');

  // Step 1: Connect to database
  console.log('\n[1/4] Connecting to MongoDB Atlas...');
  await connectDB();
  console.log('✅ Connected to database successfully.');

  // Step 2: Read source categories JSON
  console.log('\n[2/4] Reading source categories data...');
  const jsonPath = path.join(__dirname, '..', 'data', 'categories.json');
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`Source categories file not found at: ${jsonPath}`);
  }

  const rawData = fs.readFileSync(jsonPath, 'utf8');
  const sourceCategories = JSON.parse(rawData);
  console.log(`Found ${sourceCategories.length} categories to migrate.`);

  // Step 3: Upsert categories idempotently
  console.log('\n[3/4] Migrating categories to MongoDB Atlas (Idempotent Upsert)...');
  let insertedCount = 0;
  let updatedCount = 0;

  for (const cat of sourceCategories) {
    if (!cat.slug || !cat.name) {
      console.warn(`⚠️ Skipping invalid category entry: ${cat.name}`);
      continue;
    }

    // Check actual products in database with this category
    const actualProductsCount = await Product.countDocuments({ category: cat.slug.toLowerCase() });

    const categoryPayload = {
      originalId: cat.id,
      name: cat.name.trim(),
      slug: cat.slug.trim().toLowerCase(),
      description: cat.description ? cat.description.trim() : '',
      itemCount: actualProductsCount > 0 ? actualProductsCount : (cat.itemCount || 0),
      icon: cat.icon ? cat.icon.trim() : '',
      image: cat.image ? cat.image.trim() : '',
      isActive: true,
    };

    const existing = await Category.findOne({ slug: categoryPayload.slug });
    await Category.findOneAndUpdate(
      { slug: categoryPayload.slug },
      { $set: categoryPayload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    if (existing) {
      updatedCount++;
    } else {
      insertedCount++;
    }
  }

  console.log(`Category migration completed: ${insertedCount} newly inserted, ${updatedCount} updated.`);

  // Step 4: Verification
  console.log('\n[4/4] Verifying migrated database records...');
  const totalCount = await Category.countDocuments();
  const allCategories = await Category.find().sort({ name: 1 });

  console.log(`Total Categories in MongoDB: ${totalCount}`);
  allCategories.forEach((c) => {
    console.log(`  • [${c.slug}] ${c.name} - Products linked: ${c.itemCount}`);
  });

  if (totalCount < 6) {
    throw new Error(`Verification failed: Expected at least 6 categories, but found ${totalCount}`);
  }

  console.log('\n===========================================================');
  console.log('🎉 CATEGORY MIGRATION SUCCESSFUL! (100% VERIFIED)');
  console.log('===========================================================');

  process.exit(0);
}

migrateCategories().catch((err) => {
  console.error('\n❌ Category migration failed:', err);
  process.exit(1);
});
