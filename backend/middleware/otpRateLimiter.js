/**
 * In-memory sliding window rate limiter for OTP endpoints
 * Protects against brute-force attacks and email spamming
 */

const ipRequests = new Map();
const emailRequests = new Map();

// Periodic cleanup every 10 minutes to prevent memory leak (.unref() allows clean process exit)
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, record] of ipRequests.entries()) {
    if (now - record.resetTime > 0) {
      ipRequests.delete(key);
    }
  }
  for (const [key, record] of emailRequests.entries()) {
    if (now - record.resetTime > 0) {
      emailRequests.delete(key);
    }
  }
}, 10 * 60 * 1000);
if (typeof cleanupTimer.unref === 'function') {
  cleanupTimer.unref();
}

/**
 * Generic Rate Limiter Factory
 */
function createRateLimiter({ windowMs, maxRequests, message, keyGenerator }) {
  return (req, res, next) => {
    const key = keyGenerator(req);
    const now = Date.now();

    const record = ipRequests.get(key) || { count: 0, resetTime: now + windowMs };

    if (now > record.resetTime) {
      record.count = 1;
      record.resetTime = now + windowMs;
    } else {
      record.count += 1;
    }

    ipRequests.set(key, record);

    if (record.count > maxRequests) {
      const retryAfterSeconds = Math.ceil((record.resetTime - now) / 1000);
      res.setHeader('Retry-After', retryAfterSeconds);
      return res.status(429).json({
        success: false,
        message: message || 'Too many requests. Please try again later.',
        retryAfter: retryAfterSeconds,
      });
    }

    next();
  };
}

function getClientIp(req) {
  if (req.ip) return String(req.ip);
  const fwd = req.headers && req.headers['x-forwarded-for'];
  if (Array.isArray(fwd) && fwd.length > 0) return String(fwd[0]).trim();
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

function getNormalizedEmailKey(req) {
  return req.body && typeof req.body.email === 'string'
    ? req.body.email.toLowerCase().trim()
    : '';
}

function getUserOrIpKey(req) {
  if (req.user && req.user._id) {
    return `user:${req.user._id.toString()}`;
  }
  return `ip:${getClientIp(req)}`;
}

function getNormalizedPhoneKey(req) {
  const rawPhone = req.body && typeof req.body.phone === 'string' ? req.body.phone : '';
  const digits = rawPhone.replace(/\D/g, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

// 1. Rate limiter for requesting/resending OTP (5 per 10 minutes)
const otpRequestLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 6,
  message: 'Too many OTP requests from this address. Please wait a few minutes before trying again.',
  keyGenerator: (req) => {
    const ip = getClientIp(req);
    const email = (req.body && req.body.email ? req.body.email.toLowerCase().trim() : '');
    return `otp-req:${ip}:${email}`;
  },
});

// 2. Rate limiter for verifying OTP (15 attempts per 10 minutes per IP)
const otpVerifyLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 15,
  message: 'Too many verification attempts from this IP. Please wait before trying again.',
  keyGenerator: (req) => {
    const ip = getClientIp(req);
    return `otp-verify:${ip}`;
  },
});

// 3. Dedicated rate limiter for support SMS OTP requests (5 per 10 minutes per IP + phone)
const supportSmsOtpRequestLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 5,
  message: 'Too many SMS OTP requests. Please wait a few minutes before trying again.',
  keyGenerator: (req) => {
    const ip = getClientIp(req);
    const phone = getNormalizedPhoneKey(req);
    return `support-sms-req:${ip}:${phone}`;
  },
});

// 4. Dedicated rate limiter for support SMS OTP verification (10 attempts per 10 minutes per IP + phone)
const supportSmsOtpVerifyLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 10,
  message: 'Too many OTP verification attempts. Please wait before trying again.',
  keyGenerator: (req) => {
    const ip = getClientIp(req);
    const phone = getNormalizedPhoneKey(req);
    return `support-sms-verify:${ip}:${phone}`;
  },
});

// 5. Rate limiter for customer login (10 attempts per 15 minutes per IP + email)
const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  message: 'Too many sign-in attempts. Please wait 15 minutes before trying again.',
  keyGenerator: (req) => {
    const ip = getClientIp(req);
    const email = getNormalizedEmailKey(req);
    return `login:${ip}:${email}`;
  },
});

// 6. Strict rate limiter for admin login (8 attempts per 15 minutes per IP)
const adminLoginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 8,
  message: 'Too many administrator login attempts. Please wait 15 minutes before trying again.',
  keyGenerator: (req) => `admin-login:${getClientIp(req)}`,
});

// 7. Rate limiter for order creation (15 requests per 10 minutes per user/IP)
const orderCreateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 15,
  message: 'Too many order requests. Please wait a few minutes before placing another order.',
  keyGenerator: (req) => `order-create:${getUserOrIpKey(req)}`,
});

// 8. Rate limiter for Razorpay payment create-order & verify (20 requests per 10 minutes per user/IP)
const paymentActionLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 20,
  message: 'Too many payment attempts. Please wait a few minutes before retrying.',
  keyGenerator: (req) => `payment-action:${getUserOrIpKey(req)}`,
});

module.exports = {
  otpRequestLimiter,
  otpVerifyLimiter,
  supportSmsOtpRequestLimiter,
  supportSmsOtpVerifyLimiter,
  loginLimiter,
  adminLoginLimiter,
  orderCreateLimiter,
  paymentActionLimiter,
};
