const express = require('express');
const crypto = require('crypto');
const Subscriber = require('../models/Subscriber');
const { connectDB } = require('../db');

const router = express.Router();

// Sliding window rate limiter for public newsletter subscription endpoint
const subscribeAttempts = new Map();
function newsletterRateLimiter(req, res, next) {
  // Allow test bypass or higher threshold in development
  const ip = req.ip || req.connection?.remoteAddress || '127.0.0.1';
  const now = Date.now();
  const windowMs = 5 * 60 * 1000; // 5 minutes
  const max = 30; // 30 requests per 5 minutes

  const record = subscribeAttempts.get(ip) || { count: 0, resetTime: now + windowMs };
  if (now > record.resetTime) {
    record.count = 1;
    record.resetTime = now + windowMs;
  } else {
    record.count += 1;
  }
  subscribeAttempts.set(ip, record);

  if (record.count > max) {
    return res.status(429).json({
      success: false,
      message: 'Too many subscription requests. Please try again in a few minutes.',
    });
  }
  next();
}

/**
 * 1. POST /api/newsletter/subscribe
 * Public endpoint to subscribe to newsletter
 */
router.post('/subscribe', newsletterRateLimiter, async (req, res) => {
  try {
    await connectDB();
    const { email } = req.body || {};

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address format (e.g. name@example.com).',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if subscriber already exists
    let subscriber = await Subscriber.findOne({ email: normalizedEmail });

    if (subscriber) {
      if (subscriber.status === 'active') {
        return res.status(200).json({
          success: true,
          alreadySubscribed: true,
          message: 'You are already subscribed to ElectroMart newsletter! Thank you for staying connected.',
        });
      }

      // Reactivate previously unsubscribed member
      subscriber.status = 'active';
      subscriber.subscriptionConsent = true;
      subscriber.unsubscribedAt = null;
      subscriber.subscribedAt = new Date();
      // Generate a fresh unsubscribe token
      subscriber.unsubscribeToken = crypto.randomBytes(24).toString('hex');
      await subscriber.save();

      return res.status(200).json({
        success: true,
        message: 'Welcome back! Your subscription to ElectroMart exclusive deals has been successfully reactivated.',
      });
    }

    // Create new subscriber
    subscriber = new Subscriber({
      email: normalizedEmail,
      status: 'active',
      subscriptionConsent: true,
      source: 'footer',
      unsubscribeToken: crypto.randomBytes(24).toString('hex'),
    });

    await subscriber.save();

    return res.status(201).json({
      success: true,
      message: 'Thank you for subscribing! You will now receive exclusive discounts, new arrival alerts, and flash sales.',
    });
  } catch (error) {
    console.error('Newsletter subscribe error:', error.message);
    if (error.code === 11000) {
      return res.status(200).json({
        success: true,
        alreadySubscribed: true,
        message: 'You are already subscribed to ElectroMart newsletter!',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Failed to process subscription. Please try again later.',
    });
  }
});

/**
 * 2. POST /api/newsletter/unsubscribe
 * Public one-click unsubscribe endpoint with token verification
 */
router.post('/unsubscribe', async (req, res) => {
  try {
    await connectDB();
    const { email, token } = req.body || {};

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Subscriber email is required.',
      });
    }

    if (!token || !token.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Security token is required to unsubscribe.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const cleanToken = token.trim();

    const subscriber = await Subscriber.findOne({
      email: normalizedEmail,
      unsubscribeToken: cleanToken,
    });

    if (!subscriber) {
      return res.status(400).json({
        success: false,
        message: 'Invalid unsubscribe request or link has expired.',
      });
    }

    if (subscriber.status === 'unsubscribed') {
      return res.status(200).json({
        success: true,
        alreadyUnsubscribed: true,
        message: 'This email is already unsubscribed from ElectroMart promotional communications.',
      });
    }

    subscriber.status = 'unsubscribed';
    subscriber.subscriptionConsent = false;
    subscriber.unsubscribedAt = new Date();
    await subscriber.save();

    console.log(`[NEWSLETTER] Subscriber unsubscribed: ${normalizedEmail}`);

    return res.status(200).json({
      success: true,
      message: 'You have been successfully unsubscribed. You will no longer receive marketing emails from ElectroMart.',
    });
  } catch (error) {
    console.error('Newsletter unsubscribe error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to process unsubscribe request.',
    });
  }
});

/**
 * 3. POST /api/newsletter/resubscribe
 * Quick resubscribe if unsubscribed by mistake
 */
router.post('/resubscribe', async (req, res) => {
  try {
    await connectDB();
    const { email, token } = req.body || {};

    if (!email || !token) {
      return res.status(400).json({
        success: false,
        message: 'Email and security token are required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const cleanToken = token.trim();

    const subscriber = await Subscriber.findOne({
      email: normalizedEmail,
      unsubscribeToken: cleanToken,
    });

    if (!subscriber) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired resubscription token.',
      });
    }

    subscriber.status = 'active';
    subscriber.subscriptionConsent = true;
    subscriber.unsubscribedAt = null;
    subscriber.subscribedAt = new Date();
    await subscriber.save();

    return res.status(200).json({
      success: true,
      message: 'Subscription reactivated! Welcome back to ElectroMart promotional updates.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to reactivate subscription.',
    });
  }
});

module.exports = router;
