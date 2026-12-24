const crypto = require('crypto');
const Razorpay = require('razorpay');

/**
 * Validates that an environment credential is present and not a placeholder value.
 */
function isValidCredential(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (/^(your_|placeholder|example|changeme|replace_|test_placeholder)/i.test(trimmed)) {
    return false;
  }
  if (/xxxx|<[^>]+>/i.test(trimmed)) {
    return false;
  }
  return true;
}

/**
 * Reads Razorpay credentials strictly from backend environment variables.
 * Never logs or returns keySecret or webhookSecret.
 */
function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  const missing = [];
  if (!isValidCredential(keyId)) missing.push('RAZORPAY_KEY_ID');
  if (!isValidCredential(keySecret)) missing.push('RAZORPAY_KEY_SECRET');

  return {
    configured: missing.length === 0,
    missing,
    keyId: isValidCredential(keyId) ? keyId.trim() : '',
    keySecret: isValidCredential(keySecret) ? keySecret.trim() : '',
    webhookConfigured: isValidCredential(webhookSecret),
    webhookSecret: isValidCredential(webhookSecret) ? webhookSecret.trim() : '',
    isTestMode: isValidCredential(keyId) ? keyId.trim().startsWith('rzp_test_') : false,
  };
}

/**
 * Returns an initialized Razorpay SDK client or throws a structured 503 error.
 */
function getRazorpayClient() {
  const config = getRazorpayConfig();
  if (!config.configured) {
    const err = new Error(
      `Razorpay is not configured on the server. Missing environment variable(s): ${config.missing.join(', ')}.`
    );
    err.statusCode = 503;
    err.code = 'RAZORPAY_NOT_CONFIGURED';
    throw err;
  }

  return {
    client: new Razorpay({
      key_id: config.keyId,
      key_secret: config.keySecret,
    }),
    keyId: config.keyId,
    isTestMode: config.isTestMode,
  };
}

/**
 * Safely converts an INR amount into integer paise for Razorpay.
 */
function toPaise(amountInInr) {
  const num = Number(amountInInr);
  if (!Number.isFinite(num) || num <= 0) {
    return 0;
  }
  return Math.round(num * 100);
}

/**
 * Timing-safe hex digest comparison helper.
 */
function safeHexCompare(expectedHex, providedHex) {
  if (typeof expectedHex !== 'string' || typeof providedHex !== 'string') {
    return false;
  }
  const cleanExpected = expectedHex.trim().toLowerCase();
  const cleanProvided = providedHex.trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(cleanExpected) || !/^[0-9a-f]+$/.test(cleanProvided)) {
    return false;
  }
  if (cleanExpected.length !== cleanProvided.length) {
    return false;
  }
  return crypto.timingSafeEqual(
    Buffer.from(cleanExpected, 'hex'),
    Buffer.from(cleanProvided, 'hex')
  );
}

/**
 * Verifies Razorpay Checkout payment signature:
 * HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)
 */
function verifyRazorpayPaymentSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const config = getRazorpayConfig();
  if (!config.configured) {
    return { valid: false, reason: 'RAZORPAY_NOT_CONFIGURED' };
  }
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return { valid: false, reason: 'MISSING_SIGNATURE_FIELDS' };
  }

  const payload = `${String(razorpayOrderId).trim()}|${String(razorpayPaymentId).trim()}`;
  const expectedSignature = crypto
    .createHmac('sha256', config.keySecret)
    .update(payload)
    .digest('hex');

  const valid = safeHexCompare(expectedSignature, razorpaySignature);
  return { valid, reason: valid ? null : 'INVALID_SIGNATURE' };
}

/**
 * Verifies Razorpay Webhook signature:
 * HMAC_SHA256(rawRequestBody, RAZORPAY_WEBHOOK_SECRET)
 */
function verifyRazorpayWebhookSignature({ rawBody, signature }) {
  const config = getRazorpayConfig();
  if (!config.webhookConfigured) {
    return { valid: false, reason: 'WEBHOOK_SECRET_NOT_CONFIGURED' };
  }
  if (!rawBody || !signature) {
    return { valid: false, reason: 'MISSING_WEBHOOK_SIGNATURE' };
  }

  const bodyBuffer = Buffer.isBuffer(rawBody)
    ? rawBody
    : Buffer.from(typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody), 'utf8');

  const expectedSignature = crypto
    .createHmac('sha256', config.webhookSecret)
    .update(bodyBuffer)
    .digest('hex');

  const valid = safeHexCompare(expectedSignature, signature);
  return { valid, reason: valid ? null : 'INVALID_WEBHOOK_SIGNATURE' };
}

module.exports = {
  getRazorpayConfig,
  getRazorpayClient,
  toPaise,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
};
