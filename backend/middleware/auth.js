const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { devErrorDetail } = require('../utils/securityHelpers');

/**
 * Resolve JWT secret without insecure hardcoded fallbacks.
 * Strictly required in production and must be configured in environment variables.
 */
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('FATAL: JWT_SECRET environment variable must be configured in production.');
    }
    throw new Error('JWT_SECRET environment variable is missing. Please set JWT_SECRET in backend/.env.');
  }
  return secret.trim();
}

// Fail fast on startup when running in production without JWT_SECRET
if (process.env.NODE_ENV === 'production') {
  getJwtSecret();
}

// Protect middleware for authenticated routes
async function protect(req, res, next) {
  try {
    let token = null;

    // 1. Check HTTP-only cookie first
    if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }
    // 2. Fallback to Authorization Header (Bearer token)
    else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in to access this resource.',
      });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (jwtErr) {
      return res.status(401).json({
        success: false,
        message: 'Session expired or invalid. Please log in again.',
      });
    }

    // Find user in database
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The account associated with this session no longer exists.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been deactivated. Please contact support.',
      });
    }

    // Attach safe user to request
    req.user = user;
    next();
  } catch (error) {
    console.error('Auth protect error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Authentication processing error.',
      ...(devErrorDetail(error) ? { error: devErrorDetail(error) } : {}),
    });
  }
}

// Optional Auth middleware (attaches req.user if valid token present, otherwise proceeds as guest)
async function optionalAuth(req, res, next) {
  try {
    let token = null;

    if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      req.user = null;
      return next();
    }

    try {
      const decoded = jwt.verify(token, getJwtSecret());
      const user = await User.findById(decoded.id);
      if (user && user.isActive) {
        req.user = user;
      } else {
        req.user = null;
      }
    } catch {
      req.user = null;
    }

    next();
  } catch {
    req.user = null;
    next();
  }
}

// Admin role verification middleware (must be used after protect)
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in as an administrator.',
    });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Administrator privileges required.',
    });
  }

  next();
}

module.exports = {
  protect,
  optionalAuth,
  requireAdmin,
  getJwtSecret,
};
