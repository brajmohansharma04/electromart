const express = require('express');
const crypto = require('crypto');
const SupportConversation = require('../models/SupportConversation');
const SupportMessage = require('../models/SupportMessage');
const SupportOtp = require('../models/SupportOtp');
const { connectDB } = require('../db');
const { optionalAuth, protect, requireAdmin } = require('../middleware/auth');
const {
  supportSmsOtpRequestLimiter,
  supportSmsOtpVerifyLimiter,
} = require('../middleware/otpRateLimiter');
const { sendSmsOtp, getActiveProvider } = require('../utils/smsService');

const router = express.Router();

// Owner's personal & business WhatsApp helpline number
const OWNER_WHATSAPP_NUMBER = '919351227105';

/**
 * Helper to normalize and format phone numbers (e.g. ensure country code)
 */
function normalizePhoneNumber(phone) {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91 ${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2)}`;
  }
  return phone.trim();
}

/**
 * 1. GET /api/support/status
 * Returns current status of ElectroMart owner support desk
 */
router.get('/status', (req, res) => {
  const activeSmsProvider = getActiveProvider();
  return res.json({
    success: true,
    helpline: '+91 9351227105',
    businessNumber: OWNER_WHATSAPP_NUMBER,
    supportType: 'Personal Owner Support (Manual WhatsApp Reply)',
    isOnline: true,
    smsGatewayConfigured: Boolean(activeSmsProvider),
    smsProvider: activeSmsProvider || 'None (MSG91 or Twilio credentials required in backend/.env)',
    message: 'ElectroMart Owner Support Desk is active.',
  });
});

/**
 * 2. GET /api/support/history
 * Fetches message history and customer verification status for a session
 */
router.get('/history', optionalAuth, async (req, res) => {
  try {
    await connectDB();
    const { sessionId } = req.query;

    if (!sessionId || !sessionId.trim()) {
      return res.status(400).json({
        success: false,
        message: 'sessionId query parameter is required.',
      });
    }

    const cleanSessionId = sessionId.trim();

    // Check if customer is authenticated with a verified mobile number
    let isVerified = false;
    let verifiedPhone = '';
    let customerName = 'Customer';
    let conversationCode = '';

    if (req.user && req.user.isPhoneVerified && req.user.phone) {
      isVerified = true;
      verifiedPhone = req.user.phone;
      customerName = req.user.name || 'Customer';
    }

    let conversation = await SupportConversation.findOne({ sessionId: cleanSessionId });

    if (conversation) {
      if (conversation.isPhoneVerified && conversation.customerPhone) {
        isVerified = true;
        verifiedPhone = conversation.customerPhone;
        customerName = conversation.customerName || customerName;
      }
      conversationCode = conversation.conversationCode || `EM-SUP-${conversation._id.toString().slice(-6).toUpperCase()}`;
    }

    let messages = [];
    if (conversation) {
      messages = await SupportMessage.find({ conversationId: conversation._id })
        .sort({ createdAt: 1 })
        .lean();
    }

    return res.json({
      success: true,
      isVerified,
      verifiedPhone,
      customerName,
      conversationCode,
      conversation,
      messages,
    });
  } catch (error) {
    console.error('Error fetching support history:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch support chat history.',
      error: error.message,
    });
  }
});

/**
 * 3. POST /api/support/send-otp
 * Dispatches a 6-digit verification OTP to the customer's mobile number
 */
router.post('/send-otp', supportSmsOtpRequestLimiter, optionalAuth, async (req, res) => {
  try {
    await connectDB();
    const { sessionId, phone, name } = req.body || {};

    if (!sessionId || !sessionId.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Session ID is required.',
      });
    }

    if (!phone || !phone.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number is required.',
      });
    }

    const cleanSessionId = sessionId.trim();
    const cleanPhone = normalizePhoneNumber(phone.trim());
    const digitsOnly = cleanPhone.replace(/\D/g, '');

    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid mobile number (10 to 15 digits with country code).',
      });
    }

    // Check 60-second cooldown across the target phone number
    const existingOtp = await SupportOtp.findOne({
      phone: cleanPhone,
    }).sort({ lastResentAt: -1 });

    if (existingOtp) {
      const elapsedMs = Date.now() - new Date(existingOtp.lastResentAt).getTime();
      if (elapsedMs < 60000) {
        const remainingSec = Math.ceil((60000 - elapsedMs) / 1000);
        return res.status(429).json({
          success: false,
          message: `Please wait ${remainingSec} seconds before requesting a new OTP.`,
          cooldownRemaining: remainingSec,
        });
      }
    }

    // Generate cryptographically secure 6-digit OTP
    const rawOtp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes validity

    const customerName = (name && name.trim()) || (req.user && req.user.name) || 'Customer';

    // Dispatch real SMS through configured SMS provider (MSG91 or Twilio)
    const smsResult = await sendSmsOtp({
      phone: cleanPhone,
      otp: rawOtp,
      name: customerName,
    });

    if (!smsResult.success) {
      if (smsResult.code === 'GATEWAY_NOT_CONFIGURED') {
        return res.status(503).json({
          success: false,
          error: 'GATEWAY_NOT_CONFIGURED',
          message:
            'Unable to send OTP. SMS gateway is not configured in backend environment variables.',
          requiredSetup: {
            providers: ['MSG91', 'Twilio'],
            msg91Keys: ['MSG91_AUTH_KEY', 'MSG91_TEMPLATE_ID', 'MSG91_DLT_TE_ID'],
            twilioKeys: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_PHONE_NUMBER'],
          },
        });
      }

      return res.status(502).json({
        success: false,
        message: smsResult.userMessage || 'Unable to send OTP. Please try again.',
        error: smsResult.error,
      });
    }

    // Save/update OTP record in MongoDB only after successful SMS submission
    await SupportOtp.findOneAndUpdate(
      { sessionId: cleanSessionId, phone: cleanPhone },
      {
        sessionId: cleanSessionId,
        phone: cleanPhone,
        name: customerName,
        otpHash,
        attempts: 0,
        maxAttempts: 5,
        lastResentAt: new Date(),
        expiresAt,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      success: true,
      message: 'OTP successfully submitted to SMS provider.',
      provider: smsResult.provider,
      cooldownSeconds: 60,
      expiresInSeconds: 300,
    });
  } catch (error) {
    console.error('Support send-otp error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send verification OTP.',
      error: error.message,
    });
  }
});

/**
 * 4. POST /api/support/verify-otp
 * Verifies the 6-digit OTP and authenticates the customer's mobile number
 */
router.post('/verify-otp', supportSmsOtpVerifyLimiter, optionalAuth, async (req, res) => {
  try {
    await connectDB();
    const { sessionId, phone, otp, name } = req.body || {};

    if (!sessionId || !sessionId.trim() || !phone || !phone.trim() || !otp || !otp.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Session ID, phone number and 6-digit OTP are required.',
      });
    }

    const cleanSessionId = sessionId.trim();
    const cleanPhone = normalizePhoneNumber(phone.trim());
    const cleanOtp = otp.trim();

    if (!/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({
        success: false,
        message: 'OTP must be exactly 6 digits.',
      });
    }

    const record = await SupportOtp.findOne({
      sessionId: cleanSessionId,
      phone: cleanPhone,
    });

    if (!record || record.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired or does not exist. Please request a new OTP.',
      });
    }

    if (record.attempts >= record.maxAttempts) {
      await SupportOtp.deleteOne({ _id: record._id });
      return res.status(400).json({
        success: false,
        message: 'Maximum verification attempts exceeded. Please request a new OTP.',
      });
    }

    // Verify hash timing-safe
    const candidateHash = crypto.createHash('sha256').update(cleanOtp).digest('hex');
    const isMatch = crypto.timingSafeEqual(
      Buffer.from(candidateHash, 'hex'),
      Buffer.from(record.otpHash, 'hex')
    );

    if (!isMatch) {
      record.attempts += 1;
      await record.save();
      const remainingAttempts = record.maxAttempts - record.attempts;
      return res.status(400).json({
        success: false,
        message: `Invalid verification code. ${remainingAttempts} attempts remaining.`,
        remainingAttempts,
      });
    }

    // Successfully verified!
    const effectiveName = (name && name.trim()) || record.name || 'Customer';
    const conversationCode = `EM-SUP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // Update or create conversation with verified status
    let conversation = await SupportConversation.findOne({ sessionId: cleanSessionId });
    if (!conversation) {
      conversation = await SupportConversation.create({
        sessionId: cleanSessionId,
        conversationCode,
        userId: req.user ? req.user._id : null,
        customerName: effectiveName,
        customerPhone: cleanPhone,
        isPhoneVerified: true,
        phoneVerifiedAt: new Date(),
        businessNumber: OWNER_WHATSAPP_NUMBER,
        status: 'open',
      });
    } else {
      conversation.isPhoneVerified = true;
      conversation.phoneVerifiedAt = new Date();
      conversation.customerPhone = cleanPhone;
      conversation.customerName = effectiveName;
      if (!conversation.conversationCode) {
        conversation.conversationCode = conversationCode;
      }
      if (req.user && !conversation.userId) {
        conversation.userId = req.user._id;
      }
      await conversation.save();
    }

    // If customer is logged in, sync phone verification to their account profile
    if (req.user && (!req.user.phone || !req.user.isPhoneVerified)) {
      req.user.phone = cleanPhone;
      req.user.isPhoneVerified = true;
      await req.user.save();
    }

    // Cleanup OTP record
    await SupportOtp.deleteOne({ _id: record._id });

    return res.status(200).json({
      success: true,
      message: 'Mobile number verified successfully!',
      isVerified: true,
      verifiedPhone: cleanPhone,
      customerName: effectiveName,
      conversationCode: conversation.conversationCode,
    });
  } catch (error) {
    console.error('Support verify-otp error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to verify OTP.',
      error: error.message,
    });
  }
});

/**
 * 5. POST /api/support/message
 * Validates mandatory mobile verification, saves message to MongoDB,
 * and formats the exact WhatsApp Click-to-Chat URL for the owner (+91 9351227105).
 */
router.post('/message', optionalAuth, async (req, res) => {
  try {
    await connectDB();
    const { sessionId, text, customerName } = req.body || {};

    if (!sessionId || !sessionId.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Session ID is required.',
      });
    }

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message text cannot be empty.',
      });
    }

    const cleanSessionId = sessionId.trim();
    const cleanText = text.trim();

    // MANDATORY BACKEND PHONE VERIFICATION CHECK
    let isVerified = false;
    let verifiedPhone = '';
    let finalCustomerName = (customerName && customerName.trim()) || 'Customer';
    let conversation = await SupportConversation.findOne({ sessionId: cleanSessionId });

    if (req.user && req.user.isPhoneVerified && req.user.phone) {
      isVerified = true;
      verifiedPhone = req.user.phone;
      finalCustomerName = req.user.name || finalCustomerName;
    } else if (conversation && conversation.isPhoneVerified && conversation.customerPhone) {
      isVerified = true;
      verifiedPhone = conversation.customerPhone;
      finalCustomerName = conversation.customerName || finalCustomerName;
    }

    if (!isVerified || !verifiedPhone) {
      return res.status(403).json({
        success: false,
        message: 'Mandatory mobile number verification required before sending support messages.',
        requiresVerification: true,
      });
    }

    // Ensure conversation exists and has a unique conversation code
    if (!conversation) {
      const code = `EM-SUP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      conversation = await SupportConversation.create({
        sessionId: cleanSessionId,
        conversationCode: code,
        userId: req.user ? req.user._id : null,
        customerName: finalCustomerName,
        customerPhone: verifiedPhone,
        isPhoneVerified: true,
        phoneVerifiedAt: new Date(),
        businessNumber: OWNER_WHATSAPP_NUMBER,
        status: 'open',
        lastMessage: cleanText,
        lastMessageAt: new Date(),
      });
    } else {
      conversation.lastMessage = cleanText;
      conversation.lastMessageAt = new Date();
      if (!conversation.conversationCode) {
        conversation.conversationCode = `EM-SUP-${conversation._id.toString().slice(-6).toUpperCase()}`;
      }
      await conversation.save();
    }

    // Save message to MongoDB
    const message = await SupportMessage.create({
      conversationId: conversation._id,
      sessionId: cleanSessionId,
      sender: 'customer',
      text: cleanText,
      deliveryStatus: 'sent',
    });

    // Format the EXACT WhatsApp pre-filled message specified by the owner:
    // ElectroMart Customer Support Request
    // Customer Name: [Customer Name]
    // Verified Mobile Number: [Verified Customer Number]
    // Customer Message: [Customer's Actual Message]
    // Conversation ID: [Unique Conversation ID]
    const formattedWhatsAppMessage =
      `ElectroMart Customer Support Request\n\n` +
      `Customer Name: ${finalCustomerName}\n\n` +
      `Verified Mobile Number: ${verifiedPhone}\n\n` +
      `Customer Message: ${cleanText}\n\n` +
      `Conversation ID: ${conversation.conversationCode || conversation._id.toString()}`;

    const whatsAppUrl = `https://wa.me/${OWNER_WHATSAPP_NUMBER}?text=${encodeURIComponent(formattedWhatsAppMessage)}`;

    return res.status(201).json({
      success: true,
      message,
      conversation,
      whatsAppUrl,
      prefilledMessage: formattedWhatsAppMessage,
      destinationNumber: '+91 9351227105',
      instructions: 'Message recorded. Please tap Send in WhatsApp to deliver directly to the owner.',
    });
  } catch (error) {
    console.error('Error in support message dispatch:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to dispatch support message.',
      error: error.message,
    });
  }
});

module.exports = router;
