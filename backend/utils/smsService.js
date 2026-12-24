/**
 * ElectroMart Real SMS Gateway Service
 * Supports official integration with MSG91 and Twilio
 */

/**
 * Normalizes phone numbers to standard formats:
 * - E.164 with + (+919876543210) for Twilio
 * - Digits only without + (919876543210) for MSG91
 */
function formatPhone(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  let fullDigits = digits;
  if (digits.length === 10) {
    fullDigits = '91' + digits;
  }
  return {
    e164: '+' + fullDigits,
    digits: fullDigits,
    masked: '+' + fullDigits.slice(0, 4) + '****' + fullDigits.slice(-4),
  };
}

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
 * Checks which SMS provider is configured with non-placeholder credentials
 */
function getActiveProvider() {
  if (
    isValidCredential(process.env.MSG91_AUTH_KEY) &&
    isValidCredential(process.env.MSG91_TEMPLATE_ID)
  ) {
    return 'MSG91';
  }
  if (
    isValidCredential(process.env.TWILIO_ACCOUNT_SID) &&
    isValidCredential(process.env.TWILIO_AUTH_TOKEN) &&
    (isValidCredential(process.env.TWILIO_PHONE_NUMBER) ||
      isValidCredential(process.env.TWILIO_MESSAGING_SERVICE_SID))
  ) {
    return 'TWILIO';
  }
  return null;
}

/**
 * Dispatch OTP via MSG91 v5 OTP API (authkey sent via HTTP header)
 */
async function sendViaMsg91({ phone, otp }) {
  const formatted = formatPhone(phone);
  const authKey = process.env.MSG91_AUTH_KEY.trim();
  const templateId = process.env.MSG91_TEMPLATE_ID.trim();

  const url = new URL('https://control.msg91.com/api/v5/otp');
  url.searchParams.append('template_id', templateId);
  url.searchParams.append('mobile', formatted.digits);
  url.searchParams.append('otp', otp);
  url.searchParams.append('otp_expiry', '5');

  if (isValidCredential(process.env.MSG91_DLT_TE_ID)) {
    url.searchParams.append('DLT_TE_ID', process.env.MSG91_DLT_TE_ID.trim());
  }

  const response = await fetch(url.toString(), {
    method: 'POST',
    headers: {
      authkey: authKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });

  const data = await response.json().catch(() => ({}));

  if (response.ok && (data.type === 'success' || data.message === 'OTP sent successfully')) {
    console.log(`[SMS SUCCESS - MSG91] OTP dispatched to ${formatted.masked}`);
    return {
      success: true,
      provider: 'MSG91',
      messageId: data.request_id || null,
      userMessage: 'OTP successfully submitted to SMS provider.',
    };
  }

  const errorMsg = data.message || `MSG91 returned status ${response.status}`;
  console.error(`[SMS FAILURE - MSG91] Error sending to ${formatted.masked}:`, errorMsg);
  return {
    success: false,
    provider: 'MSG91',
    error: errorMsg,
    userMessage: 'Unable to send OTP. Please try again.',
  };
}

/**
 * Dispatch OTP via Twilio
 */
async function sendViaTwilio({ phone, otp }) {
  const formatted = formatPhone(phone);
  const accountSid = process.env.TWILIO_ACCOUNT_SID.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN.trim();
  const fromNumber = isValidCredential(process.env.TWILIO_PHONE_NUMBER)
    ? process.env.TWILIO_PHONE_NUMBER.trim()
    : '';
  const messagingServiceSid = isValidCredential(process.env.TWILIO_MESSAGING_SERVICE_SID)
    ? process.env.TWILIO_MESSAGING_SERVICE_SID.trim()
    : '';

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

  const params = new URLSearchParams();
  params.append('To', formatted.e164);
  params.append(
    'Body',
    `Your ElectroMart customer support verification code is ${otp}. Valid for 5 minutes. Do not share this code.`
  );

  if (messagingServiceSid) {
    params.append('MessagingServiceSid', messagingServiceSid);
  } else if (fromNumber) {
    params.append('From', fromNumber);
  }

  const authHeader = 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64');

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const data = await response.json().catch(() => ({}));

  if (response.ok && data.sid && !data.error_code) {
    console.log(`[SMS SUCCESS - TWILIO] OTP dispatched to ${formatted.masked} (SID: ${data.sid})`);
    return {
      success: true,
      provider: 'TWILIO',
      messageId: data.sid,
      userMessage: 'OTP successfully submitted to SMS provider.',
    };
  }

  const errorMsg = data.message || `Twilio returned error code ${data.error_code || response.status}`;
  console.error(`[SMS FAILURE - TWILIO] Error sending to ${formatted.masked}:`, errorMsg);
  return {
    success: false,
    provider: 'TWILIO',
    error: errorMsg,
    userMessage: 'Unable to send OTP. Please try again.',
  };
}

/**
 * Unified dispatch function
 */
async function sendSmsOtp({ phone, otp, name }) {
  const provider = getActiveProvider();

  if (!provider) {
    const formatted = formatPhone(phone);
    console.warn(`[SMS NOTICE] No SMS Provider configured in .env for ${formatted.masked}`);
    return {
      success: false,
      provider: null,
      code: 'GATEWAY_NOT_CONFIGURED',
      error: 'No SMS gateway configured in backend environment variables.',
      userMessage:
        'SMS gateway is not configured. Real SMS cannot be delivered without MSG91 or Twilio credentials.',
    };
  }

  try {
    if (provider === 'MSG91') {
      return await sendViaMsg91({ phone, otp });
    }
    if (provider === 'TWILIO') {
      return await sendViaTwilio({ phone, otp });
    }
  } catch (err) {
    console.error(`[SMS UNHANDLED EXCEPTION - ${provider}]:`, err.message);
    return {
      success: false,
      provider,
      error: err.message,
      userMessage: 'Unable to send OTP. Please try again.',
    };
  }
}

module.exports = {
  sendSmsOtp,
  getActiveProvider,
  formatPhone,
  isValidCredential,
};
