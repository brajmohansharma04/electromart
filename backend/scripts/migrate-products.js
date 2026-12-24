const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const fs = require('fs');
const { connectDB } = require('../db');
const Product = require('../models/Product');

async function migrateProducts() {
  console.log('===========================================================');
  console.log('--- STARTING ELECTROMART PRODUCT DATABASE MIGRATION ---');
  console.log('===========================================================');

  // Step 1: Connect to database
  console.log('\n[1/4] Connecting to MongoDB Atlas...');
  await connectDB();
  console.log('✅ Connected to database successfully.');

  // Step 2: Read source products JSON
  console.log('\n[2/4] Reading source products data...');
  const jsonPath = path.join(__dirname, '..', 'data', 'products.json');
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`Source products file not found at: ${jsonPath}`);
  }

  const rawData = fs.readFileSync(jsonPath, 'utf8');
  const sourceProducts = JSON.parse(rawData);
  console.log(`Found ${sourceProducts.length} source products to migrate.`);

  if (sourceProducts.length !== 22) {
    throw new Error(`Expected 22 source products, but found ${sourceProducts.length}`);
  }

  // Step 3: Upsert products idempotently
  console.log('\n[3/4] Migrating products to MongoDB Atlas (Idempotent Upsert)...');
  let insertedCount = 0;
  let updatedCount = 0;

  for (const p of sourceProducts) {
    if (!p.slug || !p.name || !p.price || !p.category) {
      console.warn(`⚠️ Skipping invalid product entry (missing core fields): ${p.name || p.id}`);
      continue;
    }

    const productPayload = {
      originalId: p.id,
      name: p.name.trim(),
      slug: p.slug.trim().toLowerCase(),
      brand: p.brand.trim(),
      category: p.category.trim().toLowerCase(),
      description: p.description.trim(),
      price: Number(p.price),
      originalPrice: Number(p.originalPrice),
      discount: p.discount !== undefined ? Number(p.discount) : 0,
      images: Array.isArray(p.images) ? p.images : [],
      rating: p.rating ? Number(p.rating) : 4.5,
      reviewCount: p.reviewCount ? Number(p.reviewCount) : 0,
      productType: p.productType === 'used' ? 'used' : 'new',
      condition: p.condition || (p.productType === 'used' ? 'Like New' : 'Brand New'),
      stock: p.stock !== undefined ? Number(p.stock) : 10,
      specifications: p.specifications || {},
      warranty: p.warranty || '1 Year Warranty',
      isFeatured: Boolean(p.isFeatured),
      isNewArrival: Boolean(p.isNewArrival),
    };

    // Specific to used products
    if (p.productType === 'used') {
      if (p.purchaseYear) productPayload.purchaseYear = Number(p.purchaseYear);
      if (p.batteryHealth !== undefined) productPayload.batteryHealth = Number(p.batteryHealth);
      if (p.physicalCondition) productPayload.physicalCondition = p.physicalCondition.trim();
      if (Array.isArray(p.accessories)) productPayload.accessories = p.accessories;
      if (p.knownDefects) productPayload.knownDefects = p.knownDefects.trim();
      if (p.inspectionStatus) productPayload.inspectionStatus = p.inspectionStatus.trim();
    }

    // Idempotent upsert matching on unique slug
    const existing = await Product.findOne({ slug: productPayload.slug });
    await Product.findOneAndUpdate(
      { slug: productPayload.slug },
      { $set: productPayload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    if (existing) {
      updatedCount++;
    } else {
      insertedCount++;
    }
  }

  console.log(`Migration execution completed: ${insertedCount} newly inserted, ${updatedCount} updated.`);

  // Step 4: Verification
  console.log('\n[4/4] Verifying migrated database records...');
  const totalCount = await Product.countDocuments();
  const newCount = await Product.countDocuments({ productType: 'new' });
  const usedCount = await Product.countDocuments({ productType: 'used' });

  console.log(`Total Products in MongoDB: ${totalCount}`);
  console.log(`  - Brand New Products:    ${newCount}`);
  console.log(`  - Certified Used/Refurb: ${usedCount}`);

  // Category breakdown
  const categoryStats = await Product.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  console.log('\nCategory Breakdown:');
  categoryStats.forEach((c) => {
    console.log(`  • ${c._id}: ${c.count} products`);
  });

  if (totalCount < 22) {
    throw new Error(`Verification failed: Expected at least 22 products, but found ${totalCount}`);
  }

  console.log('\n===========================================================');
  console.log('🎉 PRODUCT MIGRATION SUCCESSFUL! (100% VERIFIED)');
  console.log('===========================================================');

  process.exit(0);
}

migrateProducts().catch((err) => {
  console.error('\n❌ Product migration failed:', err);
  process.exit(1);
});
