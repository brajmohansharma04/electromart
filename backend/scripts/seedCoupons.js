const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { connectDB } = require('../db');
const Coupon = require('../models/Coupon');

async function seedCoupons() {
  await connectDB();
  console.log('Connected to MongoDB. Seeding initial coupons...');

  const sampleCoupons = [
    {
      code: 'ELECTRO10',
      description: 'Get 10% OFF on smartphones, audio & computer accessories up to ₹1,000.',
      discountType: 'percentage',
      discountValue: 10,
      minOrderValue: 1999,
      maxDiscountLimit: 1000,
      expiryDate: new Date(Date.now() + 60 * 24 * 3600 * 1000), // 60 days
      isActive: true,
      usageLimit: 1000,
      userUsageLimit: 2,
    },
    {
      code: 'FLAT500',
      description: 'Flat ₹500 instant discount on orders above ₹2,999.',
      discountType: 'fixed',
      discountValue: 500,
      minOrderValue: 2999,
      maxDiscountLimit: 500,
      expiryDate: new Date(Date.now() + 90 * 24 * 3600 * 1000),
      isActive: true,
      usageLimit: 800,
      userUsageLimit: 1,
    },
    {
      code: 'WELCOME15',
      description: 'Special 15% Welcome Discount for ElectroMart shoppers up to ₹1,500.',
      discountType: 'percentage',
      discountValue: 15,
      minOrderValue: 1499,
      maxDiscountLimit: 1500,
      expiryDate: new Date(Date.now() + 45 * 24 * 3600 * 1000),
      isActive: true,
      usageLimit: 2000,
      userUsageLimit: 1,
    },
    {
      code: 'MEGA20',
      description: 'Huge 20% OFF on premium flagship electronics above ₹9,999 (Max ₹3,000).',
      discountType: 'percentage',
      discountValue: 20,
      minOrderValue: 9999,
      maxDiscountLimit: 3000,
      expiryDate: new Date(Date.now() + 30 * 24 * 3600 * 1000),
      isActive: true,
      usageLimit: 500,
      userUsageLimit: 1,
    },
  ];

  for (const c of sampleCoupons) {
    const existing = await Coupon.findOne({ code: c.code });
    if (!existing) {
      await Coupon.create(c);
      console.log(`Created coupon: ${c.code}`);
    } else {
      console.log(`Coupon already exists: ${c.code}`);
    }
  }

  console.log('Coupon seeding complete.');
  process.exit(0);
}

seedCoupons().catch((err) => {
  console.error('Seeding error:', err);
  process.exit(1);
});
