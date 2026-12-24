const mongoose = require('mongoose');
const dns = require('dns');

// Configure Google Public DNS only for local Windows MongoDB Atlas SRV lookups
if (process.platform === 'win32' && process.env.NODE_ENV !== 'production') {
  try {
    dns.setServers(['8.8.8.8', '8.8.4.4']);
  } catch (e) {
    // Ignore if not supported in environment
  }
}

// Global connection cache to prevent duplicate connections across hot reloads & multiple imports
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

/**
 * Centralized MongoDB Connection Utility with Connection Caching
 * Reuses existing connection if already active (readyState === 1).
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI environment variable is missing.');
  }

  // 1. If an active connection already exists, reuse it immediately
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  // 2. If a connection is in progress, wait for the existing promise
  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
    };

    cached.promise = mongoose.connect(uri, opts).then((instance) => {
      console.log('-------------------------------------------');
      console.log('✅ Connected to MongoDB successfully!');
      console.log(`📁 Database Name: ${instance.connection.name}`);
      console.log('-------------------------------------------');
      return instance;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    console.error('-------------------------------------------');
    console.error('❌ MongoDB Connection Error:', err.message);
    console.error('Please check your MONGODB_URI environment variable.');
    console.error('-------------------------------------------');
    throw err;
  }

  return cached.conn;
}

/**
 * Returns safe connection health metadata without exposing credentials
 */
function getDBHealth() {
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const state = mongoose.connection.readyState;
  return {
    status: stateMap[state] || 'unknown',
    isConnected: state === 1,
    databaseName: mongoose.connection.name || null,
  };
}

module.exports = {
  connectDB,
  getDBHealth,
};
