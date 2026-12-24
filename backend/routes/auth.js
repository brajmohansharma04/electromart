const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RegistrationOtp = require('../models/RegistrationOtp');
const PasswordResetOtp = require('../models/PasswordResetOtp');
const PasswordChangeOtp = require('../models/PasswordChangeOtp');
const Subscriber = require('../models/Subscriber');
const AccountVerificationOtp = require('../models/AccountVerificationOtp');
const { protect, getJwtSecret } = require('../middleware/auth');
const { connectDB } = require('../db');
const { otpRequestLimiter, otpVerifyLimiter, loginLimiter, adminLoginLimiter } = require('../middleware/otpRateLimiter');
const { safeString, devErrorDetail } = require('../utils/securityHelpers');
const { 
  sendWelcomeEmail, 
  sendRegistrationOtpEmail, 
  sendPasswordResetOtpEmail,
  sendVerificationOtpEmail,
  sendPasswordChangeOtpEmail,
  sendPasswordChangedNotificationEmail
} = require('../utils/mailer');

const router = express.Router();
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// Standard cookie options (SameSite=None + Secure in production for Vercel -> Render cross-origin cookies)
function getCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  };
}

// Matching options required when clearing cross-site cookies
function getClearCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  };
}

// Generate JWT token
function generateToken(user) {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// ----------------------------------------------------
// 1. POST /api/auth/register - Initiate customer registration & dispatch OTP
// ----------------------------------------------------
router.post('/register', otpRequestLimiter, async (req, res) => {
  try {
    await connectDB();
    const rawBody = req.body || {};
    const name = safeString(rawBody.name);
    const email = safeString(rawBody.email);
    const password = typeof rawBody.password === 'string' ? rawBody.password : '';
    const phone = safeString(rawBody.phone);

    // Input Validation
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Full name is required.',
      });
    }

    if (name.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Name must be at least 2 characters long.',
      });
    }

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    if (phone) {
      const digits = phone.replace(/\D/g, '');
      if (digits.length > 0 && digits.length < 10) {
        return res.status(400).json({
          success: false,
          message: 'Phone number must contain at least 10 digits.',
        });
      }
    }

    const normalizedEmail = email.toLowerCase();

    // Check for existing verified user
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser && existingUser.isEmailVerified !== false) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in instead.',
      });
    }

    // Check resend cooldown for pending OTP requests
    const existingPending = await RegistrationOtp.findOne({ email: normalizedEmail });
    if (existingPending && existingPending.lastResentAt) {
      const elapsedMs = Date.now() - new Date(existingPending.lastResentAt).getTime();
      if (elapsedMs < 60000) {
        const remainingSec = Math.ceil((60000 - elapsedMs) / 1000);
        return res.status(429).json({
          success: false,
          requireOtp: true,
          email: normalizedEmail,
          message: `Please wait ${remainingSec} seconds before requesting a new verification code.`,
          cooldownRemaining: remainingSec,
        });
      }
    }

    // Generate cryptographically secure 6-digit OTP
    const rawOtp = crypto.randomInt(100000, 1000000).toString();

    // Hash OTP with SHA-256 for secure storage (never store plain OTP in database)
    const otpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');

    // Hash password with bcrypt
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Dispatch OTP email via Gmail SMTP ONLY to the registering user's exact email address
    const userEmail = normalizedEmail;

    const mailResult = await sendRegistrationOtpEmail({
      name: name.trim(),
      email: userEmail,
      otp: rawOtp,
      expiryMinutes: 5,
    });

    if (!mailResult || !mailResult.success) {
      console.error(`[SMTP REGISTRATION OTP ERROR] Could not dispatch OTP email to ${userEmail}:`, mailResult?.error || 'Unknown SMTP error');
      return res.status(503).json({
        success: false,
        requireOtp: false,
        message: 'We were unable to deliver the verification code to your email address right now. Please check that your email address is correct and try again.',
        error: mailResult?.error || 'EMAIL_DELIVERY_FAILED',
      });
    }

    // Only after SMTP confirms acceptance, upsert pending registration record (expires in 5 minutes via TTL index)
    await RegistrationOtp.findOneAndUpdate(
      { email: normalizedEmail },
      {
        name: name.trim(),
        email: normalizedEmail,
        phone: phone ? phone.trim() : '',
        passwordHash,
        otpHash,
        attempts: 0,
        maxAttempts: 5,
        lastResentAt: new Date(),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes validity
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      success: true,
      requireOtp: true,
      message: `A 6-digit verification code has been sent to your email address.`,
      email: normalizedEmail,
      cooldownSeconds: 60,
      expiresInSeconds: 300,
    });
  } catch (error) {
    console.error('Registration OTP initiation error:', error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in instead.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to initiate registration due to an internal server error.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 1.1 POST /api/auth/verify-registration-otp - Verify OTP and complete registration
// ----------------------------------------------------
const handleVerifyRegistrationOtp = async (req, res) => {
  try {
    await connectDB();
    const rawEmail = req.body && req.body.email;
    const rawOtp = req.body && req.body.otp;

    if (typeof rawEmail !== 'string' || !rawEmail.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required.',
      });
    }

    if (typeof rawOtp !== 'string' || !/^\d{6}$/.test(rawOtp.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 6-digit verification code.',
      });
    }

    const normalizedEmail = rawEmail.trim().toLowerCase();
    const cleanOtp = rawOtp.trim();

    // Find pending registration record
    const pending = await RegistrationOtp.findOne({ email: normalizedEmail });

    if (!pending) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired or is invalid. Please request a new code.',
      });
    }

    // Ensure email is strictly associated with the pending registration that requested it
    if (pending.email !== normalizedEmail) {
      return res.status(403).json({
        success: false,
        message: 'Security error: Verification email mismatch detected.',
      });
    }

    // Check if account has already been verified
    const alreadyVerified = await User.findOne({ email: pending.email, isEmailVerified: true });
    if (alreadyVerified) {
      await RegistrationOtp.deleteOne({ email: pending.email });
      return res.status(409).json({
        success: false,
        message: 'An account with this email address is already verified. Please sign in.',
      });
    }

    // Check expiration
    if (new Date() > new Date(pending.expiresAt)) {
      await RegistrationOtp.deleteOne({ email: normalizedEmail });
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Please request a new code.',
      });
    }

    // Check maximum attempts limit (max 5)
    if (pending.attempts >= (pending.maxAttempts || 5)) {
      await RegistrationOtp.deleteOne({ email: normalizedEmail });
      return res.status(429).json({
        success: false,
        message: 'Maximum verification attempts exceeded. Please register again to receive a fresh code.',
      });
    }

    // Verify OTP hash using SHA-256
    const candidateHash = crypto.createHash('sha256').update(cleanOtp).digest('hex');

    if (candidateHash !== pending.otpHash) {
      pending.attempts += 1;
      await pending.save();

      const remainingAttempts = (pending.maxAttempts || 5) - pending.attempts;
      if (remainingAttempts <= 0) {
        await RegistrationOtp.deleteOne({ email: normalizedEmail });
        return res.status(400).json({
          success: false,
          message: 'Invalid verification code. Maximum attempts reached. Please register again.',
        });
      }

      return res.status(400).json({
        success: false,
        message: `Invalid verification code. ${remainingAttempts} attempt${remainingAttempts === 1 ? '' : 's'} remaining.`,
        remainingAttempts,
      });
    }

    // OTP Verified! Now safely activate / create genuine User
    let user = await User.findOne({ email: normalizedEmail });

    if (user) {
      user.name = pending.name;
      user.password = pending.passwordHash;
      user.phone = pending.phone || user.phone;
      user.role = 'customer';
      user.isEmailVerified = true;
      user.isActive = true;
      await user.save();
    } else {
      user = new User({
        name: pending.name,
        email: pending.email,
        password: pending.passwordHash,
        phone: pending.phone,
        role: 'customer',
        isEmailVerified: true,
        isActive: true,
      });
      await user.save();
    }

    // Invalidate and delete pending OTP immediately (prevents replay)
    await RegistrationOtp.deleteOne({ email: normalizedEmail });

    // Send welcome email via Gmail SMTP (non-blocking)
    sendWelcomeEmail({
      name: user.name,
      email: user.email,
    }).catch((mailErr) => {
      console.error('[SMTP WELCOME ERROR] Could not dispatch welcome email:', mailErr.message);
    });

    // Generate JWT token
    const token = generateToken(user);

    // Set secure HTTP-only cookie
    res.cookie('token', token, getCookieOptions());

    return res.status(201).json({
      success: true,
      message: 'Email verified successfully! Welcome to ElectroMart.',
      user: user.toSafeObject(),
    });
  } catch (error) {
    console.error('OTP verification error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Verification failed due to an internal server error.',
      error: error.message,
    });
  }
};

router.post('/verify-registration-otp', otpVerifyLimiter, handleVerifyRegistrationOtp);
router.post('/verify-otp', otpVerifyLimiter, handleVerifyRegistrationOtp);

// ----------------------------------------------------
// 1.2 POST /api/auth/resend-registration-otp - Resend fresh OTP with cooldown
// ----------------------------------------------------
const handleResendRegistrationOtp = async (req, res) => {
  try {
    await connectDB();
    const { email } = req.body || {};

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if user is already verified and active
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser && existingUser.isEmailVerified !== false) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address is already verified. Please sign in.',
      });
    }

    // Find pending registration record
    const pending = await RegistrationOtp.findOne({ email: normalizedEmail });
    if (!pending) {
      return res.status(404).json({
        success: false,
        message: 'No pending registration found for this email address. Please register again.',
      });
    }

    // Enforce 60-second cooldown
    const elapsedMs = Date.now() - new Date(pending.lastResentAt).getTime();
    if (elapsedMs < 60000) {
      const remainingSec = Math.ceil((60000 - elapsedMs) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${remainingSec} seconds before requesting a new verification code.`,
        cooldownRemaining: remainingSec,
      });
    }

    // Generate fresh 6-digit OTP
    const rawOtp = crypto.randomInt(100000, 1000000).toString();

    // Hash fresh OTP with SHA-256 (invalidates old OTP immediately)
    const newOtpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');

    // Dispatch fresh OTP via Gmail SMTP strictly to the customer's pending registration email
    const mailResult = await sendRegistrationOtpEmail({
      name: pending.name,
      email: pending.email,
      otp: rawOtp,
      expiryMinutes: 5,
    });

    if (!mailResult || !mailResult.success) {
      console.error(`[SMTP RESEND OTP ERROR] Could not dispatch OTP email to ${pending.email}:`, mailResult?.error || 'Unknown SMTP error');
      return res.status(503).json({
        success: false,
        message: 'Failed to deliver a new verification code to your email address right now. Please try again.',
        error: mailResult?.error || 'EMAIL_DELIVERY_FAILED',
      });
    }

    // Only after SMTP confirms dispatch: update pending record, reset attempts and refresh cooldown
    pending.otpHash = newOtpHash;
    pending.attempts = 0;
    pending.expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    pending.lastResentAt = new Date();
    await pending.save();

    return res.status(200).json({
      success: true,
      message: 'A new 6-digit verification code has been sent to your email address.',
      cooldownSeconds: 60,
      expiresInSeconds: 300,
    });
  } catch (error) {
    console.error('OTP resend error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to resend verification code due to an internal server error.',
      error: error.message,
    });
  }
};

router.post('/resend-registration-otp', otpRequestLimiter, handleResendRegistrationOtp);
router.post('/resend-otp', otpRequestLimiter, handleResendRegistrationOtp);

// Helper to mask email for public responses (e.g. j***e@example.com)
function maskEmail(email) {
  if (!email || !email.includes('@')) return '******';
  const [local, domain] = email.split('@');
  if (local.length <= 2) {
    return `${local[0]}***@${domain}`;
  }
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

// ----------------------------------------------------
// 1.3 POST /api/auth/forgot-password - Request Password Reset OTP
// ----------------------------------------------------
router.post('/forgot-password', otpRequestLimiter, async (req, res) => {
  try {
    await connectDB();
    const { email } = req.body || {};

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if customer account exists (Strictly customer accounts only; admin accounts cannot reset via public customer portal)
    const user = await User.findOne({ email: normalizedEmail, role: 'customer' });

    if (user && user.isActive) {
      // Check 60-second resend cooldown
      const existing = await PasswordResetOtp.findOne({ email: normalizedEmail });
      if (existing) {
        const elapsedMs = Date.now() - new Date(existing.lastResentAt).getTime();
        if (elapsedMs < 60000) {
          const remainingSec = Math.ceil((60000 - elapsedMs) / 1000);
          return res.status(429).json({
            success: false,
            message: `Please wait ${remainingSec} seconds before requesting a new verification code.`,
            cooldownRemaining: remainingSec,
          });
        }
      }

      // Generate cryptographically secure 6-digit OTP
      const rawOtp = crypto.randomInt(100000, 1000000).toString();
      const otpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');

      // Dispatch OTP via Gmail SMTP
      const mailResult = await sendPasswordResetOtpEmail({
        name: user.name,
        email: user.email,
        otp: rawOtp,
        expiryMinutes: 5,
      });

      if (!mailResult || !mailResult.success) {
        console.error(`[SMTP ERROR] Could not dispatch reset OTP to ${user.email}:`, mailResult?.error || 'Unknown error');
        return res.status(503).json({
          success: false,
          message: 'Failed to send verification code email right now. Please try again later.',
        });
      }

      // Save/update password reset record (Valid 5 minutes)
      await PasswordResetOtp.findOneAndUpdate(
        { email: normalizedEmail },
        {
          email: normalizedEmail,
          otpHash,
          attempts: 0,
          maxAttempts: 5,
          isVerified: false,
          resetTokenHash: null,
          resetTokenExpiresAt: null,
          lastResentAt: new Date(),
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        },
        { upsert: true, new: true }
      );
    } else {
      // Timing-safe artificial delay to prevent account enumeration
      await new Promise((resolve) => setTimeout(resolve, 250));
    }

    // Generic safe response to prevent user enumeration
    return res.status(200).json({
      success: true,
      message: 'If an account is associated with this email address, a 6-digit verification code has been sent.',
      maskedEmail: maskEmail(normalizedEmail),
      cooldownSeconds: 60,
      expiresInSeconds: 300,
    });
  } catch (error) {
    console.error('Forgot password error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to process password reset request due to an internal server error.',
    });
  }
});

// ----------------------------------------------------
// 1.4 POST /api/auth/resend-password-reset-otp - Resend Reset OTP
// ----------------------------------------------------
router.post('/resend-password-reset-otp', otpRequestLimiter, async (req, res) => {
  try {
    await connectDB();
    const { email } = req.body || {};

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const record = await PasswordResetOtp.findOne({ email: normalizedEmail });
    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'No active password reset request found for this email address. Please request a new code.',
      });
    }

    // Enforce 60-second cooldown
    const elapsedMs = Date.now() - new Date(record.lastResentAt).getTime();
    if (elapsedMs < 60000) {
      const remainingSec = Math.ceil((60000 - elapsedMs) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${remainingSec} seconds before requesting a new verification code.`,
        cooldownRemaining: remainingSec,
      });
    }

    const user = await User.findOne({ email: normalizedEmail, role: 'customer' });
    if (!user || !user.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Account not found or inactive.',
      });
    }

    // Generate fresh OTP
    const rawOtp = crypto.randomInt(100000, 1000000).toString();
    const newOtpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');

    const mailResult = await sendPasswordResetOtpEmail({
      name: user.name,
      email: user.email,
      otp: rawOtp,
      expiryMinutes: 5,
    });

    if (!mailResult || !mailResult.success) {
      return res.status(503).json({
        success: false,
        message: 'Failed to resend verification code right now. Please try again.',
      });
    }

    record.otpHash = newOtpHash;
    record.attempts = 0;
    record.isVerified = false;
    record.resetTokenHash = null;
    record.resetTokenExpiresAt = null;
    record.lastResentAt = new Date();
    record.expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await record.save();

    return res.status(200).json({
      success: true,
      message: 'A fresh 6-digit verification code has been dispatched to your email.',
      cooldownSeconds: 60,
      expiresInSeconds: 300,
    });
  } catch (error) {
    console.error('Resend reset OTP error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to resend verification code.',
    });
  }
});

// ----------------------------------------------------
// 1.5 POST /api/auth/verify-password-reset-otp - Verify OTP and Issue Reset Token
// ----------------------------------------------------
router.post('/verify-password-reset-otp', otpVerifyLimiter, async (req, res) => {
  try {
    await connectDB();
    const rawEmail = req.body && req.body.email;
    const rawOtp = req.body && req.body.otp;

    if (typeof rawEmail !== 'string' || !rawEmail.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required.',
      });
    }

    if (typeof rawOtp !== 'string' || !/^\d{6}$/.test(rawOtp.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 6-digit verification code.',
      });
    }

    const normalizedEmail = rawEmail.trim().toLowerCase();
    const cleanOtp = rawOtp.trim();

    const record = await PasswordResetOtp.findOne({ email: normalizedEmail });

    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired or is invalid. Please request a new code.',
      });
    }

    // Check if code was already verified / used
    if (record.isVerified) {
      return res.status(400).json({
        success: false,
        message: 'This verification code has already been verified and used. Please request a new code.',
      });
    }

    // Check expiration
    if (new Date() > new Date(record.expiresAt)) {
      await PasswordResetOtp.deleteOne({ email: normalizedEmail });
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Please request a new code.',
      });
    }

    // Check attempt limits
    if (record.attempts >= record.maxAttempts) {
      await PasswordResetOtp.deleteOne({ email: normalizedEmail });
      return res.status(429).json({
        success: false,
        message: 'Too many incorrect attempts. For security reasons, this verification code has been revoked. Please request a new one.',
      });
    }

    // Timing-safe comparison of SHA-256 hash
    const candidateHash = crypto.createHash('sha256').update(cleanOtp).digest('hex');
    const bufCandidate = Buffer.from(candidateHash, 'hex');
    const bufRecord = Buffer.from(record.otpHash || '', 'hex');
    const isMatch = bufCandidate.length === bufRecord.length && crypto.timingSafeEqual(bufCandidate, bufRecord);

    if (!isMatch) {
      record.attempts += 1;
      await record.save();
      const remaining = Math.max(0, record.maxAttempts - record.attempts);
      return res.status(400).json({
        success: false,
        message: `Invalid verification code. ${remaining} attempt(s) remaining.`,
        remainingAttempts: remaining,
      });
    }

    // Valid OTP: Invalidate the raw OTP hash so it can NEVER be reused (Replay attack defense)
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    record.otpHash = crypto.createHash('sha256').update('USED_' + crypto.randomBytes(32).toString('hex')).digest('hex');
    record.isVerified = true;
    record.resetTokenHash = resetTokenHash;
    record.resetTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes window
    record.expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await record.save();

    return res.status(200).json({
      success: true,
      message: 'Verification successful! You can now set a new password.',
      resetToken,
      email: normalizedEmail,
    });
  } catch (error) {
    console.error('Verify reset OTP error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to verify code due to an internal server error.',
    });
  }
});

// ----------------------------------------------------
// 1.6 POST /api/auth/reset-password - Set New Password using Reset Token
// ----------------------------------------------------
router.post('/reset-password', otpRequestLimiter, async (req, res) => {
  try {
    await connectDB();
    const { email, resetToken, newPassword, confirmPassword } = req.body || {};

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required.',
      });
    }

    if (!resetToken || typeof resetToken !== 'string' || resetToken.length < 32) {
      return res.status(400).json({
        success: false,
        message: 'Valid password reset authorization token is required.',
      });
    }

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirm password do not match.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const candidateTokenHash = crypto.createHash('sha256').update(resetToken.trim()).digest('hex');

    // Find verified reset record matching email and reset token hash
    const record = await PasswordResetOtp.findOne({
      email: normalizedEmail,
      isVerified: true,
      resetTokenHash: candidateTokenHash,
    });

    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'Password reset authorization is invalid or has already been used. Please request a new code.',
      });
    }

    // Check token expiration
    if (new Date() > new Date(record.resetTokenExpiresAt)) {
      await PasswordResetOtp.deleteOne({ email: normalizedEmail });
      return res.status(400).json({
        success: false,
        message: 'Password reset session has expired. Please verify your email again.',
      });
    }

    // Strictly find customer user (Admins cannot have passwords altered through this route)
    const user = await User.findOne({ email: normalizedEmail, role: 'customer' });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Customer account not found.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been deactivated. Please contact support.',
      });
    }

    // Update password (pre-save hook in User model automatically hashes with bcrypt salt 10)
    user.password = newPassword;
    await user.save();

    // Invalidate reset authorization record immediately (single-use guarantee)
    await PasswordResetOtp.deleteOne({ email: normalizedEmail });

    // Clear any existing session cookie
    res.clearCookie('token', getClearCookieOptions());

    console.log(`[AUTH] Password successfully reset for customer account: ${normalizedEmail}`);

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully! You can now sign in with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to reset password due to an internal server error.',
    });
  }
});

// ----------------------------------------------------
// 2. POST /api/auth/login - Authentication (Supports Customer & Admin)
// ----------------------------------------------------
router.post('/login', loginLimiter, async (req, res) => {
  try {
    await connectDB();
    const body = req.body || {};
    const email = safeString(body.email);
    const password = typeof body.password === 'string' ? body.password : '';
    const requiredRole = safeString(body.requiredRole);

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required.',
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required.',
      });
    }

    const normalizedEmail = email.toLowerCase();

    // Find user by email
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Verify password using bcrypt method
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact customer care.',
      });
    }

    // Check if customer email is verified
    if (user.role === 'customer' && user.isEmailVerified === false) {
      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Your email address has not been verified. Please verify your email with OTP.',
      });
    }

    // Role verification: If client specifically demands an administrator role
    if (requiredRole === 'admin') {
      if (user.role !== 'admin') {
        return res.status(401).json({
          success: false,
          message: 'Invalid administrator credentials.',
        });
      }
    }

    // Generate JWT token
    const token = generateToken(user);

    // Set secure HTTP-only cookie
    res.cookie('token', token, getCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully!',
      user: user.toSafeObject(),
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Login failed due to an internal server error.',
      ...(devErrorDetail(error) ? { error: devErrorDetail(error) } : {}),
    });
  }
});

// ----------------------------------------------------
// 2B. POST /api/auth/admin/login - Admin Login (Strict Admin Role)
// ----------------------------------------------------
router.post('/admin/login', adminLoginLimiter, async (req, res) => {
  try {
    await connectDB();
    const body = req.body || {};
    const email = safeString(body.email);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Administrator email address is required.',
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Administrator password is required.',
      });
    }

    const normalizedEmail = email.toLowerCase();

    // Find user by email
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator credentials.',
      });
    }

    // Verify password using bcrypt method
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator credentials.',
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Administrator account has been deactivated. Please contact technical operations.',
      });
    }

    // Strict Role Separation: Reject customer credentials
    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        code: 'CUSTOMER_ACCOUNT_RESTRICTED',
        message: 'Access restricted. This login portal is for administrators only. Customer accounts must sign in at /login.',
      });
    }

    // Generate JWT token with verified admin role
    const token = generateToken(user);

    // Set secure HTTP-only cookie
    res.cookie('token', token, getCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Administrator logged in successfully!',
      user: user.toSafeObject(),
    });
  } catch (error) {
    console.error('Admin login error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Admin authentication failed due to an internal server error.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 3. POST /api/auth/logout - Log out & clear cookie
// ----------------------------------------------------
router.post('/logout', (req, res) => {
  try {
    const clearOptions = getClearCookieOptions();
    const expiredCookieOptions = {
      ...clearOptions,
      expires: new Date(0),
      maxAge: 0,
    };

    res.cookie('token', '', expiredCookieOptions);
    res.clearCookie('token', clearOptions);

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    console.error('Logout error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Logout failed.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 4. GET /api/auth/me - Retrieve current authenticated user session
// Returns { success: true, authenticated: false, user: null } for unauthenticated guest visitors
// Returns { success: true, authenticated: true, user: ... } for active sessions
// Prevents red 401 console error on public pages (Register/Login) while maintaining strict auth
// ----------------------------------------------------
router.get('/me', async (req, res) => {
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

    // Guest visitor with no cookie: return clean 200 with authenticated: false
    if (!token) {
      return res.status(200).json({
        success: true,
        authenticated: false,
        user: null,
      });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (jwtErr) {
      // Invalid or expired token: clear cookie and return 401
      res.clearCookie('token', getClearCookieOptions());
      return res.status(401).json({
        success: false,
        authenticated: false,
        message: 'Session expired or invalid. Please log in again.',
        user: null,
      });
    }

    await connectDB();
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        authenticated: false,
        message: 'The account associated with this session no longer exists.',
        user: null,
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        authenticated: false,
        message: 'This account has been deactivated. Please contact support.',
        user: null,
      });
    }

    return res.status(200).json({
      success: true,
      authenticated: true,
      user: user.toSafeObject(),
    });
  } catch (error) {
    console.error('Get profile error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Could not retrieve profile.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 5. PUT /api/auth/profile - Update current user profile
// ----------------------------------------------------
router.put('/profile', protect, async (req, res) => {
  try {
    const body = req.body || {};
    const { name, phone, avatarUrl, addresses } = body;

    if (name !== undefined) {
      if (typeof name !== 'string') {
        return res.status(400).json({ success: false, message: 'Name must be a valid string.' });
      }
      if (name.trim()) {
        if (name.trim().length < 2 || name.trim().length > 100) {
          return res.status(400).json({
            success: false,
            message: 'Name must be between 2 and 100 characters long.',
          });
        }
        req.user.name = name.trim();
      }
    }

    if (phone !== undefined) {
      if (phone !== null && typeof phone !== 'string') {
        return res.status(400).json({ success: false, message: 'Phone must be a valid string.' });
      }
      req.user.phone = phone ? phone.trim() : '';
    }

    if (avatarUrl !== undefined) {
      if (avatarUrl !== null && typeof avatarUrl !== 'string') {
        return res.status(400).json({ success: false, message: 'Avatar URL must be a valid string.' });
      }
      const trimmedAvatar = avatarUrl ? avatarUrl.trim() : '';
      if (trimmedAvatar && !trimmedAvatar.startsWith('https://') && !trimmedAvatar.startsWith('/')) {
        return res.status(400).json({ success: false, message: 'Invalid avatar URL.' });
      }
      req.user.avatarUrl = trimmedAvatar;
    }

    if (addresses !== undefined) {
      if (!Array.isArray(addresses)) {
        return res.status(400).json({ success: false, message: 'Addresses must be an array.' });
      }
      const allowedTypes = new Set(['Home', 'Work', 'Other']);
      req.user.addresses = addresses.slice(0, 10).map((addr) => {
        const a = addr && typeof addr === 'object' ? addr : {};
        return {
          type: allowedTypes.has(a.type) ? a.type : 'Home',
          fullName: safeString(a.fullName).slice(0, 100),
          street: safeString(a.street).slice(0, 250),
          city: safeString(a.city).slice(0, 100),
          state: safeString(a.state).slice(0, 100),
          pinCode: safeString(a.pinCode).slice(0, 12),
          country: safeString(a.country).slice(0, 80) || 'India',
          phone: safeString(a.phone).slice(0, 20),
          isDefault: Boolean(a.isDefault),
        };
      });
    }

    // Notice: Email and Role cannot be modified through this profile endpoint
    const updatedUser = await req.user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: updatedUser.toSafeObject(),
    });
  } catch (error) {
    console.error('Profile update error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Could not update profile.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 6.1 POST /api/auth/change-password/request-otp - Request Gmail OTP to change password
// ----------------------------------------------------
router.post('/change-password/request-otp', protect, otpRequestLimiter, async (req, res) => {
  try {
    await connectDB();
    const { currentPassword, newPassword, confirmPassword } = req.body || {};

    if (!currentPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password is required to authorize password change.',
      });
    }

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirm password do not match.',
      });
    }

    // 1. Verify current password
    const isCurrentValid = await req.user.comparePassword(currentPassword);
    if (!isCurrentValid) {
      return res.status(400).json({
        success: false,
        message: 'The current password you entered is incorrect.',
      });
    }

    // 2. Prevent reusing the same password
    const isSamePassword = await req.user.comparePassword(newPassword);
    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: 'New password cannot be identical to your current password.',
      });
    }

    // 3. Check 60-second cooldown on existing OTP request
    const existingOtp = await PasswordChangeOtp.findOne({ userId: req.user._id });
    if (existingOtp && existingOtp.lastResentAt) {
      const elapsedMs = Date.now() - new Date(existingOtp.lastResentAt).getTime();
      if (elapsedMs < 60000) {
        const remainingSeconds = Math.ceil((60000 - elapsedMs) / 1000);
        return res.status(429).json({
          success: false,
          message: `Please wait ${remainingSeconds} seconds before requesting a new OTP.`,
          cooldownSeconds: remainingSeconds,
        });
      }
    }

    // 4. Securely hash the new password using bcrypt
    const salt = await bcrypt.genSalt(12);
    const newPasswordHash = await bcrypt.hash(newPassword, salt);

    // 5. Generate cryptographically strong 6-digit numeric OTP
    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    // 6. Upsert PasswordChangeOtp record (5 minutes TTL)
    await PasswordChangeOtp.findOneAndUpdate(
      { userId: req.user._id },
      {
        userId: req.user._id,
        email: req.user.email,
        otpHash,
        newPasswordHash,
        attempts: 0,
        maxAttempts: 5,
        lastResentAt: new Date(),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // 7. Dispatch OTP to user's registered Gmail
    sendPasswordChangeOtpEmail({
      to: req.user.email,
      name: req.user.name || 'Valued Customer',
      otp,
      expiryMinutes: 5,
    }).catch(err => console.error('[MAILER] Background error sending password change OTP:', err.message));

    return res.status(200).json({
      success: true,
      requireOtp: true,
      message: 'A 6-digit verification code has been sent to your registered Gmail address.',
      email: req.user.email,
      cooldownSeconds: 60,
      expiresInSeconds: 300,
    });
  } catch (error) {
    console.error('Request password change OTP error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to initiate password change. Please try again.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 6.2 POST /api/auth/change-password/resend-otp - Resend Gmail OTP for password change
// ----------------------------------------------------
router.post('/change-password/resend-otp', protect, otpRequestLimiter, async (req, res) => {
  try {
    await connectDB();
    const pending = await PasswordChangeOtp.findOne({ userId: req.user._id });

    if (!pending || new Date() > new Date(pending.expiresAt)) {
      return res.status(400).json({
        success: false,
        message: 'No active password change session found. Please enter your passwords and request a new code.',
      });
    }

    // 60-second cooldown enforcement
    const elapsedMs = Date.now() - new Date(pending.lastResentAt).getTime();
    if (elapsedMs < 60000) {
      const remainingSeconds = Math.ceil((60000 - elapsedMs) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${remainingSeconds} seconds before requesting a new OTP.`,
        cooldownSeconds: remainingSeconds,
      });
    }

    // Generate new OTP
    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    pending.otpHash = otpHash;
    pending.attempts = 0; // reset attempts for the newly dispatched code
    pending.lastResentAt = new Date();
    pending.expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await pending.save();

    // Send email
    sendPasswordChangeOtpEmail({
      to: req.user.email,
      name: req.user.name || 'Valued Customer',
      otp,
      expiryMinutes: 5,
    }).catch(err => console.error('[MAILER] Background error resending password change OTP:', err.message));

    return res.status(200).json({
      success: true,
      message: 'A new 6-digit verification code has been sent to your registered Gmail address.',
      cooldownSeconds: 60,
      expiresInSeconds: 300,
    });
  } catch (error) {
    console.error('Resend password change OTP error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to resend verification code.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 6.3 POST /api/auth/change-password/verify-otp - Verify Gmail OTP & finalize password update
// ----------------------------------------------------
router.post('/change-password/verify-otp', protect, otpVerifyLimiter, async (req, res) => {
  try {
    await connectDB();
    const { otp } = req.body || {};

    if (!otp || typeof otp !== 'string' || !/^\d{6}$/.test(otp.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 6-digit verification code.',
      });
    }

    const cleanOtp = otp.trim();
    const pending = await PasswordChangeOtp.findOne({ userId: req.user._id });

    if (!pending || new Date() > new Date(pending.expiresAt)) {
      if (pending) await PasswordChangeOtp.deleteOne({ _id: pending._id });
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired or is invalid. Please request a new code.',
      });
    }

    // Check maximum attempts
    if (pending.attempts >= pending.maxAttempts) {
      await PasswordChangeOtp.deleteOne({ _id: pending._id });
      return res.status(429).json({
        success: false,
        message: 'Too many incorrect attempts. This verification session has been terminated for your security. Please request a new code.',
      });
    }

    // Verify OTP using SHA-256 and constant-time comparison
    const providedHash = crypto.createHash('sha256').update(cleanOtp).digest('hex');
    const isMatch = crypto.timingSafeEqual(
      Buffer.from(providedHash, 'utf8'),
      Buffer.from(pending.otpHash, 'utf8')
    );

    if (!isMatch) {
      pending.attempts += 1;
      const remaining = pending.maxAttempts - pending.attempts;
      if (remaining <= 0) {
        await PasswordChangeOtp.deleteOne({ _id: pending._id });
        return res.status(400).json({
          success: false,
          message: 'Incorrect verification code. Maximum attempts reached. Please request a new code.',
        });
      }
      await pending.save();
      return res.status(400).json({
        success: false,
        message: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        remainingAttempts: remaining,
      });
    }

    // Correct OTP! Update User password
    // Pre-save hook checks /^\$2[abxy]\$\d{2}\$[./A-Za-z0-9]{53}$/ and preserves this hash without double-hashing
    req.user.password = pending.newPasswordHash;
    req.user.passwordChangedAt = new Date();
    await req.user.save();

    // Immediately delete OTP record (single-use enforcement)
    await PasswordChangeOtp.deleteOne({ _id: pending._id });

    // Send confirmation email asynchronously
    sendPasswordChangedNotificationEmail({
      to: req.user.email,
      name: req.user.name || 'Customer',
    }).catch(err => console.error('[MAILER] Background error sending password changed confirmation:', err.message));

    // Issue fresh JWT session cookie
    const token = generateToken(req.user);
    res.cookie('token', token, getCookieOptions());

    console.log(`[AUTH] Password successfully changed with OTP verification for: ${req.user.email}`);

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully! Your account credentials have been updated.',
      user: req.user.toSafeObject(),
    });
  } catch (error) {
    console.error('Verify password change OTP error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to verify OTP and update password.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 6.4 PUT /api/auth/change-password - Direct password change (enforces OTP flow)
// ----------------------------------------------------
router.put('/change-password', protect, async (req, res) => {
  return res.status(400).json({
    success: false,
    requireOtp: true,
    message: 'For enhanced security, password changes require Gmail OTP verification. Please use "Send OTP to Gmail".',
  });
});

// ----------------------------------------------------
// 7. GET /api/auth/addresses - List customer delivery addresses
// ----------------------------------------------------
router.get('/addresses', protect, async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      addresses: req.user.addresses || [],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve delivery addresses.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 8. POST /api/auth/addresses - Add new delivery address
// ----------------------------------------------------
router.post('/addresses', protect, async (req, res) => {
  try {
    const {
      type = 'Home',
      fullName,
      street,
      city,
      state,
      pinCode,
      country = 'India',
      phone,
      isDefault = false,
    } = req.body || {};

    if (!fullName || !fullName.trim()) {
      return res.status(400).json({ success: false, message: 'Recipient full name is required.' });
    }
    if (!street || !street.trim()) {
      return res.status(400).json({ success: false, message: 'Street address is required.' });
    }
    if (!city || !city.trim()) {
      return res.status(400).json({ success: false, message: 'City is required.' });
    }
    if (!state || !state.trim()) {
      return res.status(400).json({ success: false, message: 'State is required.' });
    }
    if (!pinCode || !pinCode.trim()) {
      return res.status(400).json({ success: false, message: 'PIN code is required.' });
    }
    if (!phone || !phone.trim()) {
      return res.status(400).json({ success: false, message: 'Contact phone number is required.' });
    }

    const currentAddresses = req.user.addresses || [];
    const shouldBeDefault = isDefault || currentAddresses.length === 0;

    if (shouldBeDefault) {
      currentAddresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    const newAddress = {
      type: ['Home', 'Work', 'Other'].includes(type) ? type : 'Home',
      fullName: fullName.trim(),
      street: street.trim(),
      city: city.trim(),
      state: state.trim(),
      pinCode: pinCode.trim(),
      country: country.trim() || 'India',
      phone: phone.trim(),
      isDefault: shouldBeDefault,
    };

    req.user.addresses.push(newAddress);
    await req.user.save();

    return res.status(201).json({
      success: true,
      message: 'Delivery address added successfully.',
      addresses: req.user.addresses,
      address: req.user.addresses[req.user.addresses.length - 1],
    });
  } catch (error) {
    console.error('Add address error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to add delivery address.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 9. PUT /api/auth/addresses/:id - Update existing delivery address
// ----------------------------------------------------
router.put('/addresses/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      type,
      fullName,
      street,
      city,
      state,
      pinCode,
      country,
      phone,
      isDefault,
    } = req.body || {};

    const address = req.user.addresses.id(id);
    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Address not found in your account.',
      });
    }

    if (type !== undefined) address.type = type;
    if (fullName !== undefined) address.fullName = fullName.trim();
    if (street !== undefined) address.street = street.trim();
    if (city !== undefined) address.city = city.trim();
    if (state !== undefined) address.state = state.trim();
    if (pinCode !== undefined) address.pinCode = pinCode.trim();
    if (country !== undefined) address.country = country.trim();
    if (phone !== undefined) address.phone = phone.trim();

    if (isDefault === true) {
      req.user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
      address.isDefault = true;
    } else if (isDefault === false && address.isDefault) {
      address.isDefault = false;
    }

    await req.user.save();

    return res.status(200).json({
      success: true,
      message: 'Delivery address updated successfully.',
      addresses: req.user.addresses,
      address,
    });
  } catch (error) {
    console.error('Update address error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to update address.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 10. DELETE /api/auth/addresses/:id - Delete delivery address
// ----------------------------------------------------
router.delete('/addresses/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const address = req.user.addresses.id(id);
    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Address not found.',
      });
    }

    const wasDefault = address.isDefault;
    req.user.addresses.pull({ _id: id });

    // If the deleted address was default, make the first remaining address default
    if (wasDefault && req.user.addresses.length > 0) {
      req.user.addresses[0].isDefault = true;
    }

    await req.user.save();

    return res.status(200).json({
      success: true,
      message: 'Address deleted successfully.',
      addresses: req.user.addresses,
    });
  } catch (error) {
    console.error('Delete address error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete address.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 11. PATCH /api/auth/addresses/:id/default - Set default delivery address
// ----------------------------------------------------
router.patch('/addresses/:id/default', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const address = req.user.addresses.id(id);
    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Address not found.',
      });
    }

    req.user.addresses.forEach((addr) => {
      addr.isDefault = addr._id.toString() === id;
    });

    await req.user.save();

    return res.status(200).json({
      success: true,
      message: 'Default address updated.',
      addresses: req.user.addresses,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to set default address.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 12. POST /api/auth/update-phone/otp - Request OTP to update mobile number
// ----------------------------------------------------
router.post('/update-phone/otp', protect, async (req, res) => {
  try {
    const { phone } = req.body || {};
    if (!phone || !phone.trim()) {
      return res.status(400).json({
        success: false,
        message: 'New phone number is required.',
      });
    }

    const cleanPhone = phone.trim();
    const digits = cleanPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid phone number with at least 10 digits.',
      });
    }

    // Generate 6-digit OTP
    const otp = crypto.randomInt(100000, 999999).toString();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await AccountVerificationOtp.findOneAndUpdate(
      { userId: req.user._id, type: 'phone' },
      {
        targetValue: cleanPhone,
        otpHash,
        attempts: 0,
        expiresAt,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // In production, integrate with SMS gateway; log in console for development
    console.log(`[SMS OTP SIMULATION] Mobile Verification OTP for ${cleanPhone}: ${otp}`);

    return res.status(200).json({
      success: true,
      message: `Verification code sent to ${cleanPhone}. (For testing: check console)`,
      demoOtp: process.env.NODE_ENV !== 'production' ? otp : undefined,
    });
  } catch (error) {
    console.error('Phone OTP error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to initiate phone verification.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 13. POST /api/auth/update-phone/verify - Verify OTP and update mobile number
// ----------------------------------------------------
router.post('/update-phone/verify', protect, async (req, res) => {
  try {
    const { otp } = req.body || {};
    if (!otp || !otp.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Verification OTP is required.',
      });
    }

    const record = await AccountVerificationOtp.findOne({
      userId: req.user._id,
      type: 'phone',
    });

    if (!record || record.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Verification OTP has expired. Please request a new code.',
      });
    }

    if (record.attempts >= record.maxAttempts) {
      await AccountVerificationOtp.deleteOne({ _id: record._id });
      return res.status(400).json({
        success: false,
        message: 'Maximum verification attempts exceeded. Please request a new code.',
      });
    }

    const candidateHash = crypto.createHash('sha256').update(otp.trim()).digest('hex');
    const isMatch = crypto.timingSafeEqual(
      Buffer.from(candidateHash, 'hex'),
      Buffer.from(record.otpHash, 'hex')
    );

    if (!isMatch) {
      record.attempts += 1;
      await record.save();
      return res.status(400).json({
        success: false,
        message: `Incorrect code. ${record.maxAttempts - record.attempts} attempts remaining.`,
      });
    }

    // Success: Update user phone
    req.user.phone = record.targetValue;
    req.user.isPhoneVerified = true;
    await req.user.save();

    await AccountVerificationOtp.deleteOne({ _id: record._id });

    return res.status(200).json({
      success: true,
      message: 'Mobile number updated and verified successfully!',
      user: req.user.toSafeObject(),
    });
  } catch (error) {
    console.error('Verify phone OTP error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to verify mobile number.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 14. POST /api/auth/update-email/otp - Request OTP to update registered email
// ----------------------------------------------------
router.post('/update-email/otp', protect, async (req, res) => {
  try {
    const { newEmail } = req.body || {};
    if (!newEmail || !newEmail.trim()) {
      return res.status(400).json({
        success: false,
        message: 'New email address is required.',
      });
    }

    const cleanEmail = newEmail.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (cleanEmail === req.user.email) {
      return res.status(400).json({
        success: false,
        message: 'New email address cannot be the same as your current registered email.',
      });
    }

    // Check if newEmail is already used by another account
    const existing = await User.findOne({ email: cleanEmail, _id: { $ne: req.user._id } });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'This email address is already registered to another account.',
      });
    }

    // Generate 6-digit OTP
    const otp = crypto.randomInt(100000, 999999).toString();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await AccountVerificationOtp.findOneAndUpdate(
      { userId: req.user._id, type: 'email' },
      {
        targetValue: cleanEmail,
        otpHash,
        attempts: 0,
        expiresAt,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Send email via nodemailer
    await sendVerificationOtpEmail({
      to: cleanEmail,
      name: req.user.name,
      otp,
      targetType: 'email address',
    });

    return res.status(200).json({
      success: true,
      message: `A 6-digit security code has been sent to ${cleanEmail}.`,
      demoOtp: process.env.NODE_ENV !== 'production' ? otp : undefined,
    });
  } catch (error) {
    console.error('Email OTP error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to initiate email verification.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 15. POST /api/auth/update-email/verify - Verify OTP and update registered email
// ----------------------------------------------------
router.post('/update-email/verify', protect, async (req, res) => {
  try {
    const { otp } = req.body || {};
    if (!otp || !otp.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Verification OTP is required.',
      });
    }

    const record = await AccountVerificationOtp.findOne({
      userId: req.user._id,
      type: 'email',
    });

    if (!record || record.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Verification OTP has expired. Please request a new code.',
      });
    }

    if (record.attempts >= record.maxAttempts) {
      await AccountVerificationOtp.deleteOne({ _id: record._id });
      return res.status(400).json({
        success: false,
        message: 'Maximum verification attempts exceeded. Please request a new code.',
      });
    }

    const candidateHash = crypto.createHash('sha256').update(otp.trim()).digest('hex');
    const isMatch = crypto.timingSafeEqual(
      Buffer.from(candidateHash, 'hex'),
      Buffer.from(record.otpHash, 'hex')
    );

    if (!isMatch) {
      record.attempts += 1;
      await record.save();
      return res.status(400).json({
        success: false,
        message: `Incorrect code. ${record.maxAttempts - record.attempts} attempts remaining.`,
      });
    }

    // Check once more for collision
    const existing = await User.findOne({ email: record.targetValue, _id: { $ne: req.user._id } });
    if (existing) {
      await AccountVerificationOtp.deleteOne({ _id: record._id });
      return res.status(400).json({
        success: false,
        message: 'This email address is now registered to another account.',
      });
    }

    const oldEmail = req.user.email;
    req.user.email = record.targetValue;
    req.user.isEmailVerified = true;
    await req.user.save();

    await AccountVerificationOtp.deleteOne({ _id: record._id });

    // Issue updated token with new email
    const token = generateToken(req.user);
    res.cookie('token', token, getCookieOptions());

    console.log(`[AUTH] User updated email from ${oldEmail} to ${record.targetValue}`);

    return res.status(200).json({
      success: true,
      message: 'Email address updated and verified successfully!',
      user: req.user.toSafeObject(),
    });
  } catch (error) {
    console.error('Verify email OTP error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to verify email address.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 16. GET /api/auth/preferences - Get notification & consent preferences
// ----------------------------------------------------
router.get('/preferences', protect, async (req, res) => {
  try {
    const subscriber = await Subscriber.findOne({ email: req.user.email });
    const newsletterStatus = subscriber ? subscriber.status === 'active' : true;

    const prefs = req.user.preferences || {
      promotionalEmails: true,
      orderUpdates: true,
      deliveryNotifications: true,
      newsletter: true,
    };

    return res.status(200).json({
      success: true,
      preferences: {
        ...prefs,
        newsletter: newsletterStatus,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve notification preferences.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 17. PUT /api/auth/preferences - Update notification & consent preferences
// ----------------------------------------------------
router.put('/preferences', protect, async (req, res) => {
  try {
    const { promotionalEmails, orderUpdates, deliveryNotifications, newsletter } = req.body || {};

    if (!req.user.preferences) {
      req.user.preferences = {};
    }

    if (promotionalEmails !== undefined) req.user.preferences.promotionalEmails = !!promotionalEmails;
    if (orderUpdates !== undefined) req.user.preferences.orderUpdates = !!orderUpdates;
    if (deliveryNotifications !== undefined) req.user.preferences.deliveryNotifications = !!deliveryNotifications;
    if (newsletter !== undefined) req.user.preferences.newsletter = !!newsletter;

    await req.user.save();

    // Synchronize with Subscriber collection
    if (newsletter !== undefined) {
      if (newsletter) {
        await Subscriber.findOneAndUpdate(
          { email: req.user.email },
          {
            email: req.user.email,
            status: 'active',
            subscriptionConsent: true,
            subscribedAt: new Date(),
            unsubscribedAt: null,
            source: 'account_settings',
          },
          { upsert: true }
        );
      } else {
        await Subscriber.findOneAndUpdate(
          { email: req.user.email },
          {
            status: 'unsubscribed',
            subscriptionConsent: false,
            unsubscribedAt: new Date(),
          }
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Notification preferences updated successfully.',
      preferences: req.user.preferences,
    });
  } catch (error) {
    console.error('Update preferences error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to update preferences.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 18. GET /api/auth/security - Get account security status
// ----------------------------------------------------
router.get('/security', protect, async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      security: {
        accountStatus: req.user.isActive ? 'Active' : 'Inactive',
        email: req.user.email,
        isEmailVerified: req.user.isEmailVerified !== undefined ? req.user.isEmailVerified : true,
        phone: req.user.phone || 'Not registered',
        isPhoneVerified: req.user.isPhoneVerified || false,
        memberSince: req.user.createdAt,
        passwordChangedAt: req.user.passwordChangedAt || req.user.createdAt,
        role: req.user.role,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve account security information.',
      error: error.message,
    });
  }
});

// ----------------------------------------------------
// 19. POST /api/auth/delete-account - Request Account Deactivation & Deletion
// ----------------------------------------------------
router.post('/delete-account', protect, async (req, res) => {
  try {
    const { password, confirmationText } = req.body || {};

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password confirmation is required to delete your account.',
      });
    }

    if (confirmationText !== 'DELETE') {
      return res.status(400).json({
        success: false,
        message: 'Please type "DELETE" to confirm your intention to delete this account.',
      });
    }

    const isMatch = await req.user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect password. Account deletion request rejected.',
      });
    }

    // Safety: Protect historical financial & order records
    // Set user to inactive and mark deletion requested (Soft Delete)
    req.user.isActive = false;
    req.user.deletionRequested = true;
    req.user.deletionRequestedAt = new Date();
    await req.user.save();

    // Clear auth cookie
    const clearOptions = getClearCookieOptions();
    res.cookie('token', '', {
      ...clearOptions,
      expires: new Date(0),
      maxAge: 0,
    });
    res.clearCookie('token', clearOptions);

    console.log(`[AUTH] Account deactivated for user: ${req.user.email} (${req.user._id})`);

    return res.status(200).json({
      success: true,
      message: 'Your account has been deactivated and scheduled for deletion. Your order records will be preserved for statutory tax and warranty compliance.',
    });
  } catch (error) {
    console.error('Delete account error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to process account deletion.',
      error: error.message,
    });
  }
});

module.exports = router;
