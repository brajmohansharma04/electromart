const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { connectDB, getDBHealth } = require('./db');
const { protect, requireAdmin } = require('./middleware/auth');
const Contact = require('./models/Contact');
const { sendContactEmails } = require('./utils/mailer');
const { devErrorDetail } = require('./utils/securityHelpers');
const authRouter = require('./routes/auth');
const productRouter = require('./routes/products');
const categoryRouter = require('./routes/categories');
const orderRouter = require('./routes/orders');
const adminRouter = require('./routes/admin');
const newsletterRouter = require('./routes/newsletter');
const couponRouter = require('./routes/coupons');
const reviewRouter = require('./routes/reviews');
const aiRouter = require('./routes/ai');
const supportRouter = require('./routes/support');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const HOST = '0.0.0.0';

// Trust first reverse proxy (Render/Vercel/Nginx) for accurate req.ip and secure cookies
app.set('trust proxy', 1);

function normalizeOrigin(origin) {
  return typeof origin === 'string' ? origin.trim().replace(/\/+$/, '') : '';
}

// Strict CORS configuration supporting credentials (HTTP-only cookies)
const envOrigins = [process.env.FRONTEND_URL, process.env.ALLOWED_ORIGINS]
  .filter(Boolean)
  .flatMap((val) => val.split(','))
  .map(normalizeOrigin)
  .filter(Boolean);

const localDevOrigins =
  process.env.NODE_ENV !== 'production'
    ? ['http://localhost:3000', 'http://127.0.0.1:3000']
    : [];

const allowedOrigins = Array.from(new Set([...envOrigins, ...localDevOrigins]));

if (process.env.NODE_ENV === 'production' && envOrigins.length === 0) {
  console.warn('[CORS WARNING] Neither FRONTEND_URL nor ALLOWED_ORIGINS is configured in production.');
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (health checks, curl, server-side SSR fetches)
      if (!origin) {
        return callback(null, true);
      }
      const normalizedOrigin = normalizeOrigin(origin);
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      const corsError = new Error(`Origin ${origin} is not allowed by CORS policy.`);
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
  })
);

app.use(
  express.json({
    verify: (req, res, buf) => {
      if (req.originalUrl && req.originalUrl.startsWith('/api/orders/razorpay/webhook')) {
        req.rawBody = buf;
      }
    },
  })
);
app.use(cookieParser());

// Initialize Centralized Cached Database Connection
connectDB().catch((err) => {
  console.error('Initial MongoDB Connection Error:', err.message);
});

// Authentication routes
app.use('/api/auth', authRouter);

// Products routes
app.use('/api/products', productRouter);

// Categories routes
app.use('/api/categories', categoryRouter);

// Orders & Checkout routes
app.use('/api/orders', orderRouter);

// Coupons & Discounts routes
app.use('/api/coupons', couponRouter);

// Product Reviews routes
app.use('/api/reviews', reviewRouter);

// AI Shopping Assistant routes
app.use('/api/ai', aiRouter);

// Customer Support & WhatsApp Engine routes
app.use('/api/support', supportRouter);

// Newsletter & Email Marketing routes
app.use('/api/newsletter', newsletterRouter);

// Admin Operations & Dashboard routes (Protected by requireAdmin)
app.use('/api/admin', adminRouter);

// 1. Health check route
app.get('/', (req, res) => {
  const health = getDBHealth();
  res.json({
    success: true,
    message: 'ElectroMart Backend API is running successfully!',
    database: health,
  });
});

// 2. POST /api/contact - Contact form data MongoDB me save karne ke liye
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, phone, department, subject, message } = req.body || {};

    // Validate presence
    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Name is required.',
      });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Name must be at least 2 characters long.',
      });
    }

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

    if (!subject || !subject.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Subject is required.',
      });
    }

    if (subject.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Subject must be at least 2 characters long.',
      });
    }

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message is required.',
      });
    }

    if (message.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Message must be at least 10 characters long.',
      });
    }

    // Optional phone validation (if provided)
    if (phone && phone.trim()) {
      const digits = phone.replace(/\D/g, '');
      if (digits.length > 0 && digits.length < 10) {
        return res.status(400).json({
          success: false,
          message: 'Phone number must contain at least 10 digits.',
        });
      }
    }

    // Ensure database connection
    try {
      await connectDB();
    } catch (dbErr) {
      console.error('Database connection failed on POST /api/contact:', dbErr.message);
      return res.status(503).json({
        success: false,
        message: 'Database connection is temporarily unavailable. Please try again shortly.',
      });
    }

    // Naya contact document banayein
    const newContact = new Contact({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : '',
      department: department ? department.trim() : 'General Inquiry',
      subject: subject.trim(),
      message: message.trim(),
    });

    // MongoDB me save karein
    const savedContact = await newContact.save();

    console.log(`📩 New Contact Message Saved: [${savedContact._id}] from ${savedContact.name} (${savedContact.email})`);

    // Asynchronously dispatch email notification and confirmation via Gmail SMTP (non-blocking)
    sendContactEmails({
      name: savedContact.name,
      email: savedContact.email,
      phone: savedContact.phone,
      department: savedContact.department,
      subject: savedContact.subject,
      message: savedContact.message,
    }).catch((mailErr) => {
      console.error('[SMTP CONTACT ERROR] Could not dispatch email:', mailErr.message);
    });

    return res.status(201).json({
      success: true,
      message: 'Aapka message MongoDB me successfully save ho gaya hai!',
      data: savedContact,
    });
  } catch (error) {
    console.error('Error saving contact:', error.message);

    // Mongoose validation error handling
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', '),
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Message save karne me internal server error aayi.',
      ...(devErrorDetail(error) ? { error: devErrorDetail(error) } : {}),
    });
  }
});

// 3. GET /api/contact - Admin only: Sabhi saved messages dekhne ke liye
app.get('/api/contact', protect, requireAdmin, async (req, res) => {
  try {
    await connectDB();
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      count: contacts.length,
      data: contacts,
    });
  } catch (error) {
    console.error('Error fetching contacts:', error.message);
    res.status(500).json({
      success: false,
      message: 'Messages fetch karne me error aayi.',
      ...(devErrorDetail(error) ? { error: devErrorDetail(error) } : {}),
    });
  }
});

// Centralized error handler (including strict CORS rejections)
app.use((err, req, res, next) => {
  if (err && err.statusCode === 403) {
    return res.status(403).json({
      success: false,
      message: err.message || 'Forbidden by CORS policy.',
    });
  }
  if (err) {
    return res.status(err.statusCode || 500).json({
      success: false,
      message: 'Internal server error.',
      ...(devErrorDetail(err) ? { error: devErrorDetail(err) } : {}),
    });
  }
  return next();
});

// Server start karein (bind to 0.0.0.0 for Render / local; skipped when imported by Vercel Serverless)
if (require.main === module) {
  app.listen(PORT, HOST, () => {
    const modeLabel = process.env.NODE_ENV || 'development';
    const baseLabel =
      process.env.NODE_ENV === 'production'
        ? `http://${HOST}:${PORT}`
        : `http://localhost:${PORT}`;
    console.log(`🚀 ElectroMart Backend (${modeLabel}) listening on ${HOST}:${PORT}`);
    console.log(`🩺 Health Check:   ${baseLabel}/`);
    console.log(`📦 Products API:   ${baseLabel}/api/products`);
    console.log(`🏷️  Categories API: ${baseLabel}/api/categories`);
    console.log(`🔐 Auth API:       ${baseLabel}/api/auth`);
  });
}

module.exports = app;
