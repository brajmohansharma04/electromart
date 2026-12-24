const nodemailer = require('nodemailer');
const { getPrimaryFrontendUrl } = require('./securityHelpers');

// Initialize Transporter
let transporter = null;

const BRAND_NAME = (process.env.SMTP_FROM_NAME || 'ElectroMart').trim();
const SENDER_EMAIL = (process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER || '').trim();
const ADMIN_EMAIL = (process.env.ADMIN_NOTIFICATION_EMAIL || process.env.SMTP_USER || '').trim();

function getTransporter() {
  if (!transporter) {
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!user || !pass || !SENDER_EMAIL) {
      console.warn('[MAILER] SMTP_USER, SMTP_PASS, or sender email not configured. Email delivery is disabled.');
      return null;
    }

    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const port = Number(process.env.SMTP_PORT) || 465;
    const isSecure = port === 465 || process.env.SMTP_SECURE === 'true';

    transporter = nodemailer.createTransport({
      host,
      port,
      secure: isSecure,
      auth: {
        user: user.trim(),
        pass: pass.trim().replace(/\s+/g, ''), // Strip spaces if any
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      tls: {
        rejectUnauthorized: false,
      },
    });
  }
  return transporter;
}

/**
 * Base email layout wrapper with ElectroMart responsive styling
 */
function wrapHtmlLayout(title, content) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #f7f6f2;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #2b2b2b;
      -webkit-font-smoothing: antialiased;
    }
    .wrapper {
      width: 100%;
      background-color: #f7f6f2;
      padding: 30px 10px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 14px rgba(0,0,0,0.06);
      border: 1px solid #e8e4dc;
    }
    .header {
      background: #3e3832;
      padding: 24px;
      text-align: center;
    }
    .logo-text {
      color: #ffffff;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.5px;
      margin: 0;
    }
    .logo-sub {
      color: #d1c7b8;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 2px;
      margin-top: 4px;
    }
    .body-content {
      padding: 32px 28px;
    }
    .footer {
      background: #fdfcf9;
      border-top: 1px solid #eeebe3;
      padding: 20px 24px;
      text-align: center;
      font-size: 12px;
      color: #8c857b;
    }
    .btn {
      display: inline-block;
      background-color: #44533c;
      color: #ffffff !important;
      text-decoration: none;
      padding: 12px 24px;
      border-radius: 8px;
      font-weight: 600;
      font-size: 14px;
      margin-top: 16px;
    }
    .badge {
      display: inline-block;
      background: #eef3eb;
      color: #3b5a2b;
      font-weight: 600;
      font-size: 12px;
      padding: 4px 10px;
      border-radius: 20px;
      border: 1px solid #d4e2cf;
    }
    table.data-table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;
    }
    table.data-table th, table.data-table td {
      padding: 10px 12px;
      border-bottom: 1px solid #eeebe3;
      text-align: left;
      font-size: 14px;
    }
    table.data-table th {
      background-color: #fcfbf9;
      color: #635b51;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <h1 class="logo-text">⚡ ${BRAND_NAME}</h1>
        <div class="logo-sub">Premium Electronics & Gadgets</div>
      </div>
      <div class="body-content">
        ${content}
      </div>
      <div class="footer">
        <p style="margin: 0 0 6px 0;">&copy; ${new Date().getFullYear()} ${BRAND_NAME}. All rights reserved.</p>
        <p style="margin: 0;">This email was sent from an automated notification system.</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * 1. Send Welcome Email to New Customer
 */
async function sendWelcomeEmail({ name, email }) {
  try {
    const transport = getTransporter();
    if (!transport) return { success: false, message: 'SMTP not configured' };

    const subject = `Welcome to ${BRAND_NAME}, ${name}!`;
    const content = `
      <h2 style="color: #2b2621; margin-top: 0;">Welcome to the Family! 🎉</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4a453e;">
        Hi <strong>${name}</strong>,<br><br>
        Thank you for joining <strong>${BRAND_NAME}</strong>. Your account has been successfully created.
        You now have access to verified high-quality electronics, exclusive offers, order tracking, and fast checkout.
      </p>

      <div style="background-color: #f7f9f6; border-left: 4px solid #44533c; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
        <strong style="color: #2b3925;">Quick Account Summary:</strong>
        <p style="margin: 6px 0 0 0; font-size: 14px; color: #4a453e;">
          • Email: <strong>${email}</strong><br>
          • Account Type: <strong>Customer</strong><br>
          • Status: <strong>Active</strong>
        </p>
      </div>

      <div style="text-align: center; margin: 28px 0;">
        <a href="${getPrimaryFrontendUrl()}/products" class="btn">Explore All Products</a>
      </div>

      <p style="font-size: 13px; color: #7a7369; margin-top: 24px;">
        Need help? Reply directly to this email or visit our <a href="${getPrimaryFrontendUrl()}/contact" style="color: #44533c;">Contact Page</a>.
      </p>
    `;

    const info = await transport.sendMail({
      from: `"${BRAND_NAME}" <${SENDER_EMAIL}>`,
      to: email,
      subject,
      html: wrapHtmlLayout(`Welcome to ${BRAND_NAME}`, content),
    });

    console.log(`[MAILER] Welcome email sent to ${email}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[MAILER ERROR] Failed to send welcome email to ${email}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * 2. Send Contact Form Inquiries
 * - Notification to Admin
 * - Acknowledgment to Customer
 */
async function sendContactEmails({ name, email, phone, department, subject, message }) {
  try {
    const transport = getTransporter();
    if (!transport) return { success: false, message: 'SMTP not configured' };

    // A. Email to Admin
    const adminSubject = `[Inquiry - ${department || 'General'}] ${subject}`;
    const adminContent = `
      <h2 style="color: #2b2621; margin-top: 0;">New Contact Form Submission 📬</h2>
      <p style="font-size: 14px; color: #635b51;">
        A customer has submitted an inquiry through the ElectroMart contact page.
      </p>

      <table class="data-table">
        <tr><td style="width: 30%; font-weight: 600;">Customer Name:</td><td>${name}</td></tr>
        <tr><td style="font-weight: 600;">Customer Email:</td><td><a href="mailto:${email}">${email}</a></td></tr>
        <tr><td style="font-weight: 600;">Phone Number:</td><td>${phone || 'Not provided'}</td></tr>
        <tr><td style="font-weight: 600;">Department:</td><td><span class="badge">${department || 'General'}</span></td></tr>
        <tr><td style="font-weight: 600;">Subject:</td><td>${subject}</td></tr>
      </table>

      <h3 style="color: #2b2621; margin-top: 20px;">Message Body:</h3>
      <div style="background: #fdfcf9; border: 1px solid #eeebe3; border-radius: 8px; padding: 16px; font-size: 14px; line-height: 1.6; color: #3e3832; white-space: pre-wrap;">
${message}
      </div>
    `;

    const mailTasks = [];

    if (ADMIN_EMAIL) {
      mailTasks.push(
        transport.sendMail({
          from: `"${BRAND_NAME} Contact" <${SENDER_EMAIL}>`,
          to: ADMIN_EMAIL,
          replyTo: email,
          subject: adminSubject,
          html: wrapHtmlLayout('New Customer Inquiry', adminContent),
        })
      );
    } else {
      console.warn('[MAILER] ADMIN_NOTIFICATION_EMAIL and SMTP_USER not configured; skipping admin inquiry notification.');
    }

    // B. Auto-reply acknowledgment to customer
    const userSubject = `We received your message: "${subject}"`;
    const userContent = `
      <h2 style="color: #2b2621; margin-top: 0;">Thank You for Reaching Out! 👋</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4a453e;">
        Hi <strong>${name}</strong>,<br><br>
        We have received your message regarding <strong>"${subject}"</strong>.
        Our support team is reviewing your inquiry and will respond to you within 24 business hours.
      </p>

      <div style="background-color: #f7f9f6; border-left: 4px solid #44533c; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
        <strong style="color: #2b3925;">Summary of your message:</strong>
        <p style="margin: 6px 0 0 0; font-size: 14px; color: #4a453e; font-style: italic;">
          "${message.length > 200 ? message.substring(0, 197) + '...' : message}"
        </p>
      </div>

      <p style="font-size: 14px; color: #4a453e;">
        If your request is urgent, you can also reach us via phone or through our dedicated helpdesk.
      </p>
    `;

    mailTasks.push(
      transport.sendMail({
        from: `"${BRAND_NAME} Support" <${SENDER_EMAIL}>`,
        to: email,
        subject: userSubject,
        html: wrapHtmlLayout('We received your inquiry', userContent),
      })
    );

    await Promise.allSettled(mailTasks);
    console.log(`[MAILER] Contact inquiry processed for ${email}`);
    return { success: true };
  } catch (error) {
    console.error(`[MAILER ERROR] Failed to send contact emails:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * 3. Send Order Confirmation Email
 */
async function sendOrderConfirmation(order, customerEmail, customerName) {
  try {
    const transport = getTransporter();
    if (!transport) return { success: false, message: 'SMTP not configured' };

    const email = customerEmail || (order.shippingAddress && order.shippingAddress.email);
    const name = customerName || (order.shippingAddress && order.shippingAddress.fullName) || 'Valued Customer';
    const orderNo = order.orderNumber || order._id;

    if (!email) {
      console.warn('[MAILER] Cannot send order confirmation: No email address provided.');
      return { success: false, message: 'No email address' };
    }

    const itemsHtml = (order.items || []).map(item => `
      <tr>
        <td style="padding: 10px 12px; border-bottom: 1px solid #eeebe3; font-size: 14px;">
          <strong>${item.name}</strong><br>
          <span style="font-size: 12px; color: #7a7369;">Qty: ${item.quantity} × ₹${Number(item.price).toLocaleString('en-IN')}</span>
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #eeebe3; text-align: right; font-weight: 600; font-size: 14px;">
          ₹${(Number(item.price) * Number(item.quantity)).toLocaleString('en-IN')}
        </td>
      </tr>
    `).join('');

    const content = `
      <h2 style="color: #2b2621; margin-top: 0;">Order Confirmed! 🛒📦</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4a453e;">
        Hi <strong>${name}</strong>,<br><br>
        Thank you for shopping with <strong>${BRAND_NAME}</strong>. We've received your order and our fulfillment team has started processing it.
      </p>

      <div style="background-color: #f7f9f6; border: 1px solid #e1e9dc; padding: 14px 18px; margin: 16px 0; border-radius: 8px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="font-size: 13px; color: #5a544c;">Order Number:</td>
            <td style="text-align: right; font-weight: 700; color: #2b3925; font-size: 14px;">${orderNo}</td>
          </tr>
          <tr>
            <td style="font-size: 13px; color: #5a544c;">Payment Method:</td>
            <td style="text-align: right; font-weight: 600; font-size: 13px;">${order.paymentMethod || 'Cash on Delivery'}</td>
          </tr>
          <tr>
            <td style="font-size: 13px; color: #5a544c;">Order Status:</td>
            <td style="text-align: right;"><span class="badge">${order.orderStatus || 'Processing'}</span></td>
          </tr>
        </table>
      </div>

      <h3 style="color: #2b2621; margin-top: 24px; margin-bottom: 8px; font-size: 16px;">Order Items:</h3>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
        ${itemsHtml}
        <tr>
          <td style="padding: 8px 12px; font-size: 13px; color: #635b51;">Subtotal</td>
          <td style="padding: 8px 12px; text-align: right; font-size: 13px;">₹${Number(order.subtotal || 0).toLocaleString('en-IN')}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; font-size: 13px; color: #635b51;">Shipping / Delivery</td>
          <td style="padding: 8px 12px; text-align: right; font-size: 13px;">${(order.deliveryCharge || 0) === 0 ? 'FREE' : `₹${order.deliveryCharge}`}</td>
        </tr>
        <tr style="border-top: 2px solid #3e3832;">
          <td style="padding: 12px; font-weight: 700; font-size: 16px; color: #2b2621;">Grand Total</td>
          <td style="padding: 12px; text-align: right; font-weight: 700; font-size: 16px; color: #2b3925;">₹${Number(order.totalAmount || 0).toLocaleString('en-IN')}</td>
        </tr>
      </table>

      ${order.shippingAddress ? `
      <div style="background-color: #fdfcf9; border: 1px solid #eeebe3; border-radius: 8px; padding: 14px 18px; margin-top: 16px;">
        <strong style="color: #3e3832; font-size: 13px;">Delivery Address:</strong>
        <p style="margin: 4px 0 0 0; font-size: 13px; color: #5a544c; line-height: 1.5;">
          ${order.shippingAddress.fullName || name}<br>
          ${order.shippingAddress.street || ''}<br>
          ${order.shippingAddress.city || ''}, ${order.shippingAddress.state || ''} - ${order.shippingAddress.pinCode || ''}<br>
          Phone: ${order.shippingAddress.phone || 'N/A'}
        </p>
      </div>
      ` : ''}

      <div style="text-align: center; margin: 28px 0;">
        <a href="${getPrimaryFrontendUrl()}/account/orders" class="btn">View Order in My Account</a>
      </div>
    `;

    const info = await transport.sendMail({
      from: `"${BRAND_NAME}" <${SENDER_EMAIL}>`,
      to: email,
      subject: `Order Confirmed: ${orderNo} - ${BRAND_NAME}`,
      html: wrapHtmlLayout(`Order Confirmation ${orderNo}`, content),
    });

    console.log(`[MAILER] Order confirmation sent to ${email} for order ${orderNo}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[MAILER ERROR] Failed to send order confirmation:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * 4. Send 6-Digit Email OTP for Registration
 * IMPORTANT: The OTP must be sent ONLY to the exact email address entered by the registering user.
 * The SMTP Gmail account is strictly the sender, NEVER the recipient.
 */
async function sendRegistrationOtpEmail({ name, email, userEmail, to, otp, expiryMinutes = 5 }) {
  try {
    const transport = getTransporter();
    if (!transport) return { success: false, message: 'SMTP not configured' };

    // Dynamically resolve recipient address strictly from customer input
    const recipientEmail = (email || userEmail || to || '').trim().toLowerCase();

    // Validate that the recipient is a valid email address
    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      console.error('[MAILER ERROR] Cannot send OTP: Invalid or missing recipient email address.');
      return { success: false, message: 'Invalid recipient email' };
    }

    const subject = `Your ${BRAND_NAME} Verification Code: ${otp}`;
    const textContent = `Hello ${name || 'Customer'},\n\nYour ${BRAND_NAME} verification code is: ${otp}\n\nThis code is valid for ${expiryMinutes} minutes.\n\nSecurity Notice: ${BRAND_NAME} team members will never ask for your verification code. If you did not request this verification code, please ignore this email.\n\nThank you,\n${BRAND_NAME} Security Team`;

    const content = `
      <h2 style="color: #2b2621; margin-top: 0; font-size: 22px;">Verify Your Email Address 🔐</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4a453e;">
        Hi <strong>${name || 'Customer'}</strong>,<br><br>
        Thank you for starting your registration with <strong>${BRAND_NAME}</strong>. Please use the 6-digit verification code below to verify your email address and activate your account.
      </p>

      <div style="background-color: #f7f9f6; border: 2px dashed #6b705c; border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
        <span style="display: block; font-size: 12px; text-transform: uppercase; letter-spacing: 2px; color: #6b705c; font-weight: 700; margin-bottom: 8px;">Your Verification Code</span>
        <div style="font-family: 'Courier New', Courier, monospace; font-size: 38px; font-weight: 800; letter-spacing: 10px; color: #2b241e; padding: 6px 0;">
          ${otp}
        </div>
        <p style="margin: 8px 0 0 0; font-size: 13px; color: #8c5535; font-weight: 600;">
          ⏳ Valid for ${expiryMinutes} minutes
        </p>
      </div>

      <div style="background: #ffffff; border: 1px solid #e7ddcc; border-radius: 8px; padding: 14px 18px; margin: 18px 0;">
        <p style="margin: 0; font-size: 13px; color: #5a544c; line-height: 1.5;">
          <strong>Security Notice:</strong> Never share this code with anyone. ElectroMart team members will never ask for your verification code. If you did not request this code, you can safely ignore this email.
        </p>
      </div>
    `;

    // Strictly send ONLY to the exact customer email address entered in the form
    const info = await transport.sendMail({
      from: `"${BRAND_NAME} Security" <${SENDER_EMAIL}>`,
      to: recipientEmail, // DYNAMIC: user's exact registered email address only
      subject,
      text: textContent,
      html: wrapHtmlLayout(`Verify Your ${BRAND_NAME} Account`, content),
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'X-MSMail-Priority': 'High',
      },
    });

    console.log(`[MAILER] Registration OTP email successfully dispatched to customer recipient: ${recipientEmail} (MessageId: ${info.messageId})`);
    return { success: true, messageId: info.messageId, recipient: recipientEmail };
  } catch (error) {
    console.error(`[MAILER ERROR] Failed to send registration OTP:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * 5. Send 6-Digit Email OTP for Password Reset
 * Strictly dispatches the password reset OTP to the customer's verified email.
 */
async function sendPasswordResetOtpEmail({ name, email, otp, expiryMinutes = 5 }) {
  try {
    const transport = getTransporter();
    if (!transport) return { success: false, message: 'SMTP not configured' };

    const recipientEmail = (email || '').trim().toLowerCase();

    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      console.error('[MAILER ERROR] Cannot send password reset OTP: Invalid recipient email.');
      return { success: false, message: 'Invalid recipient email' };
    }

    const subject = `Password Reset Code: ${otp} – ${BRAND_NAME} Security`;
    const textContent = `Hello ${name || 'Customer'},\n\nWe received a request to reset your password for your ${BRAND_NAME} account.\n\nYour 6-digit password reset verification code is: ${otp}\n\nThis code will expire in ${expiryMinutes} minutes.\n\nIf you did not request this password reset, please ignore this email. Your account remains secure.\n\nThank you,\n${BRAND_NAME} Security Team`;

    const content = `
      <div style="text-align: center; margin-bottom: 20px;">
        <span style="display: inline-block; padding: 6px 14px; border-radius: 20px; background-color: #fdf5f0; color: #b25d38; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">
          Account Security Alert
        </span>
      </div>

      <h2 style="color: #2b2621; margin-top: 0; font-size: 22px; text-align: center;">Reset Your Password 🔑</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4a453e;">
        Hi <strong>${name || 'Customer'}</strong>,<br><br>
        We received a request to reset the password associated with your <strong>${BRAND_NAME}</strong> account (${recipientEmail}). Enter the 6-digit verification code below to authorize your password update.
      </p>

      <div style="background-color: #faf8f5; border: 2px dashed #b25d38; border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
        <span style="display: block; font-size: 12px; text-transform: uppercase; letter-spacing: 2px; color: #8c5535; font-weight: 700; margin-bottom: 8px;">Your Reset Verification Code</span>
        <div style="font-family: 'Courier New', Courier, monospace; font-size: 40px; font-weight: 800; letter-spacing: 10px; color: #2b241e; padding: 6px 0;">
          ${otp}
        </div>
        <p style="margin: 8px 0 0 0; font-size: 13px; color: #b25d38; font-weight: 700;">
          ⏱️ Valid for ${expiryMinutes} minutes only
        </p>
      </div>

      <div style="background: #ffffff; border: 1px solid #e7ddcc; border-radius: 8px; padding: 14px 18px; margin: 18px 0;">
        <p style="margin: 0; font-size: 13px; color: #5a544c; line-height: 1.5;">
          <strong>Security Notice:</strong> Do not share this OTP with anyone. ElectroMart support staff will never ask for your verification code. If you did not initiate this request, your account is still safe and you can safely disregard this message.
        </p>
      </div>
    `;

    const info = await transport.sendMail({
      from: `"${BRAND_NAME} Security" <${SENDER_EMAIL}>`,
      to: recipientEmail,
      subject,
      text: textContent,
      html: wrapHtmlLayout(`Reset Your ${BRAND_NAME} Password`, content),
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'X-MSMail-Priority': 'High',
      },
    });

    console.log(`[MAILER] Password reset OTP dispatched to ${recipientEmail} (MessageId: ${info.messageId})`);
    return { success: true, messageId: info.messageId, recipient: recipientEmail };
  } catch (error) {
    console.error(`[MAILER ERROR] Failed to send password reset OTP:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * 6. Send Promotional Email Marketing Campaign
 */
async function sendCampaignEmail({ to, campaign, unsubscribeUrl }) {
  try {
    const transport = getTransporter();
    if (!transport) return { success: false, message: 'SMTP not configured' };

    const recipientEmail = (to || '').trim().toLowerCase();
    const siteUrl = getPrimaryFrontendUrl();
    const ctaLink = campaign.ctaUrl && campaign.ctaUrl.startsWith('http')
      ? campaign.ctaUrl
      : `${siteUrl}${campaign.ctaUrl && campaign.ctaUrl.startsWith('/') ? campaign.ctaUrl : `/${campaign.ctaUrl || 'products'}`}`;

    const content = `
      <h2 style="color: #2b2621; margin-top: 0; font-size: 24px; text-align: center; font-weight: 800;">
        ${campaign.heading || campaign.subject}
      </h2>

      ${campaign.imageUrl ? `
      <div style="margin: 20px 0; border-radius: 12px; overflow: hidden; text-align: center;">
        <img src="${campaign.imageUrl}" alt="ElectroMart Special Offer" style="max-width: 100%; height: auto; border-radius: 12px; display: block; margin: 0 auto;" />
      </div>
      ` : ''}

      <div style="font-size: 15px; line-height: 1.7; color: #4a453e; margin: 20px 0;">
        ${(campaign.message || '').replace(/\n/g, '<br/>')}
      </div>

      ${campaign.productName ? `
      <div style="background-color: #faf8f5; border: 1px solid #e7ddcc; border-radius: 12px; padding: 20px; margin: 24px 0;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
          <h3 style="margin: 0; font-size: 18px; color: #2b2621; font-weight: 700;">${campaign.productName}</h3>
          ${campaign.productDiscount ? `
          <span style="background-color: #b25d38; color: #ffffff; padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase;">
            ${campaign.productDiscount}% OFF
          </span>
          ` : ''}
        </div>
        ${campaign.productDescription ? `
        <p style="margin: 4px 0 12px 0; font-size: 13px; color: #635b51; line-height: 1.5;">${campaign.productDescription}</p>
        ` : ''}
        ${campaign.productPrice ? `
        <div style="font-size: 22px; font-weight: 800; color: #2b3925; margin-bottom: 12px;">
          ₹${Number(campaign.productPrice).toLocaleString('en-IN')}
        </div>
        ` : ''}
      </div>
      ` : ''}

      <div style="text-align: center; margin: 30px 0 20px 0;">
        <a href="${ctaLink}" class="btn" style="background-color: #6b705c; color: #ffffff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 14px; display: inline-block;">
          ${campaign.ctaText || 'Shop Exclusive Deals'} →
        </a>
      </div>

      ${unsubscribeUrl ? `
      <div style="margin-top: 36px; padding-top: 18px; border-top: 1px solid #e7ddcc; text-align: center; font-size: 11px; color: #8a8276; line-height: 1.5;">
        You received this email because you subscribed to ElectroMart promotional offers and updates.<br/>
        No longer wish to receive special deals? 
        <a href="${unsubscribeUrl}" style="color: #6b705c; text-decoration: underline; font-weight: 600;">Unsubscribe here</a>.
      </div>
      ` : ''}
    `;

    const info = await transport.sendMail({
      from: `"${BRAND_NAME} Offers" <${SENDER_EMAIL}>`,
      to: recipientEmail,
      subject: campaign.subject,
      html: wrapHtmlLayout(campaign.subject, content),
    });

    return { success: true, messageId: info.messageId, recipient: recipientEmail };
  } catch (error) {
    console.error(`[CAMPAIGN ERROR] Failed delivery to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * 7. Send Campaign Test Preview Email to Admin
 */
async function sendCampaignTestEmail({ to, campaign }) {
  const siteUrl = getPrimaryFrontendUrl();
  const previewUnsubscribe = `${siteUrl}/unsubscribe?preview=true`;
  const previewCampaign = {
    ...campaign,
    subject: `[TEST PREVIEW] ${campaign.subject}`,
  };
  return sendCampaignEmail({
    to,
    campaign: previewCampaign,
    unsubscribeUrl: previewUnsubscribe,
  });
}

/**
 * 8. Send Account Verification OTP Email (e.g. Email / Phone Update)
 */
async function sendVerificationOtpEmail({ to, name = 'Customer', otp, targetType = 'email' }) {
  try {
    const transport = getTransporter();
    if (!transport) {
      console.log(`[DEV OTP SIMULATION] Verification OTP for ${to}: ${otp}`);
      return { success: true, simulated: true };
    }

    const title = 'Verify Your New Email Address – ElectroMart';
    const content = `
      <div style="text-align: center; margin-bottom: 24px;">
        <h2 style="font-size: 22px; font-weight: 800; color: #3d342c; margin: 0 0 8px 0;">Verify Account Contact Details</h2>
        <p style="font-size: 13px; color: #5c5346; margin: 0;">Hi ${name}, you recently requested to update your registered ${targetType} on ElectroMart.</p>
      </div>

      <div style="background: #f5f1e8; border: 2px dashed #a3a380; border-radius: 16px; padding: 24px; text-align: center; margin: 24px 0;">
        <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: #6b705c; display: block; margin-bottom: 8px;">Your 6-Digit Security Code</span>
        <div style="font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #3d342c; font-family: monospace;">${otp}</div>
        <span style="font-size: 11px; color: #a26745; font-weight: 600; display: block; margin-top: 8px;">Valid for 10 minutes</span>
      </div>

      <p style="font-size: 12px; color: #5c5346; line-height: 1.6; text-align: center;">
        If you did not request this update in your Account Settings, please change your password immediately to protect your account.
      </p>
    `;

    const info = await transport.sendMail({
      from: `"${BRAND_NAME} Security" <${SENDER_EMAIL}>`,
      to: to.trim().toLowerCase(),
      subject: 'Your ElectroMart Account Verification Code',
      html: wrapHtmlLayout(title, content),
    });

    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[MAILER ERROR] Failed to send verification OTP to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * 9. Send Password Change OTP Email (Authenticated User)
 */
async function sendPasswordChangeOtpEmail({ to, name = 'Customer', otp, expiryMinutes = 5 }) {
  try {
    const transport = getTransporter();
    if (!transport) {
      console.log(`[DEV OTP SIMULATION] Password Change OTP for ${to}: ${otp}`);
      return { success: true, simulated: true };
    }

    const title = 'Change Password Verification Code – ElectroMart';
    const content = `
      <div style="text-align: center; margin-bottom: 24px;">
        <div style="display: inline-block; background: #eff6ff; border-radius: 50%; padding: 16px; margin-bottom: 12px;">
          <span style="font-size: 32px;">🔐</span>
        </div>
        <h2 style="font-size: 22px; font-weight: 800; color: #1e293b; margin: 0 0 8px 0;">Password Change Verification</h2>
        <p style="font-size: 14px; color: #64748b; margin: 0;">Hi ${name}, you requested to change your password on ElectroMart.</p>
      </div>

      <div style="background: #f8fafc; border: 2px dashed #2563eb; border-radius: 16px; padding: 24px; text-align: center; margin: 24px 0;">
        <span style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: #2563eb; display: block; margin-bottom: 8px;">Your 6-Digit One-Time Password</span>
        <div style="font-size: 38px; font-weight: 900; letter-spacing: 10px; color: #1e293b; font-family: 'Courier New', Courier, monospace; margin: 12px 0;">${otp}</div>
        <span style="font-size: 12px; color: #dc2626; font-weight: 600; display: block; margin-top: 8px;">⏰ Valid for ${expiryMinutes} minutes only</span>
      </div>

      <div style="background: #fef2f2; border: 1px solid #fee2e2; border-radius: 8px; padding: 14px 18px; margin: 20px 0; font-size: 13px; color: #991b1b; line-height: 1.5;">
        <strong>⚠️ Security Alert:</strong> If you did NOT initiate this password change request, someone may be trying to access your account. Please log in immediately, secure your email, or contact ElectroMart support.
      </div>

      <p style="font-size: 12px; color: #94a3b8; text-align: center; margin-top: 24px;">
        This code is single-use and will expire after ${expiryMinutes} minutes. Never share this code with anyone. ElectroMart employees will never ask for your OTP.
      </p>
    `;

    const info = await transport.sendMail({
      from: `"${BRAND_NAME} Security" <${SENDER_EMAIL}>`,
      to: to.trim().toLowerCase(),
      subject: `Your ElectroMart Password Change OTP [${otp}]`,
      html: wrapHtmlLayout(title, content),
    });

    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[MAILER ERROR] Failed to send password change OTP to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * 10. Send Password Changed Confirmation Notification Email
 */
async function sendPasswordChangedNotificationEmail({ to, name = 'Customer' }) {
  try {
    const transport = getTransporter();
    if (!transport) {
      console.log(`[DEV EMAIL SIMULATION] Password Changed Notification for ${to}`);
      return { success: true, simulated: true };
    }

    const title = 'Your ElectroMart Password Has Been Changed';
    const content = `
      <div style="text-align: center; margin-bottom: 24px;">
        <div style="display: inline-block; background: #ecfdf5; border-radius: 50%; padding: 16px; margin-bottom: 12px;">
          <span style="font-size: 32px;">✅</span>
        </div>
        <h2 style="font-size: 22px; font-weight: 800; color: #065f46; margin: 0 0 8px 0;">Password Successfully Updated</h2>
        <p style="font-size: 14px; color: #64748b; margin: 0;">Hi ${name}, the password for your ElectroMart account was recently changed.</p>
      </div>

      <div style="background: #f8fafc; border-radius: 12px; padding: 20px; margin: 20px 0; border: 1px solid #e2e8f0; font-size: 13px; color: #334155; line-height: 1.6;">
        <p style="margin: 0 0 8px 0;"><strong>Date & Time:</strong> ${new Date().toUTCString()}</p>
        <p style="margin: 0;"><strong>Account:</strong> ${to}</p>
      </div>

      <div style="background: #fef2f2; border: 1px solid #fee2e2; border-radius: 8px; padding: 14px 18px; margin: 20px 0; font-size: 13px; color: #991b1b; line-height: 1.5;">
        <strong>Didn't make this change?</strong> If you did not change your password, please reset your password immediately or contact our support team to secure your account.
      </div>
    `;

    const info = await transport.sendMail({
      from: `"${BRAND_NAME} Security" <${SENDER_EMAIL}>`,
      to: to.trim().toLowerCase(),
      subject: 'Security Alert: Your ElectroMart Password Was Changed',
      html: wrapHtmlLayout(title, content),
    });

    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[MAILER ERROR] Failed to send password changed notification to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
}

module.exports = {
  getTransporter,
  sendWelcomeEmail,
  sendContactEmails,
  sendOrderConfirmation,
  sendRegistrationOtpEmail,
  sendPasswordResetOtpEmail,
  sendCampaignEmail,
  sendCampaignTestEmail,
  sendVerificationOtpEmail,
  sendPasswordChangeOtpEmail,
  sendPasswordChangedNotificationEmail,
};
