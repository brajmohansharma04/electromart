const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const { connectDB } = require('../db');
const User = require('../models/User');

function getRequiredAdminEnv() {
  const rawEmail = process.env.ADMIN_EMAIL;
  const rawPassword = process.env.ADMIN_PASSWORD;
  const rawName = process.env.ADMIN_NAME;

  if (typeof rawEmail !== 'string' || !rawEmail.trim() || typeof rawPassword !== 'string' || !rawPassword.trim()) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required. Refusing to provision admin without explicit credentials.'
    );
  }

  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }

  if (rawPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }

  const name = typeof rawName === 'string' && rawName.trim() ? rawName.trim() : 'ElectroMart Admin';

  return { email, password: rawPassword, name };
}

async function provisionAdmin() {
  console.log('--- SECURE ADMIN PROVISIONING ---');

  const { email, password, name } = getRequiredAdminEnv();

  await connectDB();
  console.log('Connected to MongoDB.');

  let adminUser = await User.findOne({ email });

  if (adminUser) {
    console.log('Found existing admin/user record. Updating role to admin...');
    adminUser.role = 'admin';
    adminUser.isActive = true;
    adminUser.isEmailVerified = true;
    adminUser.name = name;
    adminUser.password = password; // Will be hashed by pre-save hook
    await adminUser.save();
    console.log(`✅ Admin account updated successfully! [ID: ${adminUser._id}]`);
  } else {
    console.log('Creating new administrator account...');
    adminUser = new User({
      name,
      email,
      password,
      role: 'admin',
      isActive: true,
      isEmailVerified: true,
    });
    await adminUser.save();
    console.log(`✅ Admin account created successfully! [ID: ${adminUser._id}]`);
  }

  await mongoose.disconnect();
  console.log('MongoDB disconnected.');
}

provisionAdmin().catch((err) => {
  console.error('❌ Failed to provision admin:', err.message);
  process.exit(1);
});
