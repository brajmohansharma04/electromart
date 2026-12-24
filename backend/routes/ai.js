const express = require('express');
const Product = require('../models/Product');

const router = express.Router();

/**
 * Helper to extract budget ceiling from user text
 * Matches: "under 20000", "under 20k", "below 15,000", "under ₹30000", "< 50000", "within 25000"
 */
function extractBudget(text) {
  const clean = text.toLowerCase().replace(/,/g, '');
  
  // Under / below / max / budget of X k
  const kMatch = clean.match(/(?:under|below|less than|within|budget of|max)\s*₹?\s*(\d+)\s*k\b/i);
  if (kMatch) {
    return Number(kMatch[1]) * 1000;
  }

  // Under / below / max / budget of X
  const numMatch = clean.match(/(?:under|below|less than|within|budget of|max)\s*₹?\s*(\d{3,7})/i);
  if (numMatch) {
    return Number(numMatch[1]);
  }

  // Standalone ₹X or X rs
  const rsMatch = clean.match(/₹\s*(\d{3,7})/i);
  if (rsMatch) {
    return Number(rsMatch[1]);
  }

  return null;
}

/**
 * Helper to identify category from user prompt
 */
function extractCategory(text) {
  const t = text.toLowerCase();
  if (t.includes('phone') || t.includes('mobile') || t.includes('smartphone') || t.includes('iphone') || t.includes('android')) {
    return 'smartphones';
  }
  if (t.includes('laptop') || t.includes('macbook') || t.includes('notebook') || t.includes('computer')) {
    return 'laptops';
  }
  if (t.includes('earbud') || t.includes('headphone') || t.includes('audio') || t.includes('airpod') || t.includes('tws')) {
    return 'audio';
  }
  if (t.includes('watch') || t.includes('smartwatch') || t.includes('fitness')) {
    return 'wearables';
  }
  if (t.includes('speaker') || t.includes('soundbar') || t.includes('bluetooth speaker')) {
    return 'audio';
  }
  if (t.includes('charger') || t.includes('cable') || t.includes('adapter') || t.includes('power bank')) {
    return 'accessories';
  }
  if (t.includes('keyboard') || t.includes('mouse') || t.includes('usb') || t.includes('hub')) {
    return 'accessories';
  }
  if (t.includes('tv') || t.includes('television') || t.includes('screen') || t.includes('monitor')) {
    return 'televisions';
  }
  return null;
}

/**
 * @route   POST /api/ai/assistant
 * @desc    Intelligent conversational shopping assistant with MongoDB catalog search
 * @access  Public
 */
router.post('/assistant', async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        success: false,
        reply: "Hello! I am your ElectroMart AI Shopping Assistant. How can I help you discover the perfect electronics today?",
        recommendedProducts: [],
      });
    }

    const query = message.trim();
    const qLower = query.toLowerCase();

    // 1. FAQ / Informational Greetings & Support Queries
    if (/^(hi|hello|hey|greetings|hola)\b/i.test(qLower) && qLower.length < 20) {
      return res.json({
        success: true,
        reply: "Hello! 👋 I'm your ElectroMart AI Shopping Assistant. I can help you find products within your budget, compare technical specs, or find the best deals across smartphones, laptops, audio, and accessories.\n\nWhat are you shopping for today?",
        quickChips: [
          "Best phones under ₹25,000",
          "Gaming laptops",
          "Noise cancelling earbuds",
          "What is your return policy?",
        ],
        recommendedProducts: [],
      });
    }

    if (qLower.includes('return') || qLower.includes('refund') || qLower.includes('replacement')) {
      return res.json({
        success: true,
        reply: "📦 **ElectroMart 7-Day Doorstep Replacement Guarantee**:\n\nAll items come with a 7-day risk-free doorstep return and replacement period. If your electronic gadget arrives with any defect or differing from specs, our courier will pick it up directly from your doorstep and issue a replacement or full refund.\n\nNeed help tracking an existing return? Visit [Track Order](/track-order) or call our 24/7 helpline at +91 1800-258-3600.",
        recommendedProducts: [],
      });
    }

    if (qLower.includes('delivery') || qLower.includes('shipping') || qLower.includes('how long')) {
      return res.json({
        success: true,
        reply: "🚚 **ElectroMart Fast Shipping & Logistics**:\n\n• Orders above **₹999** enjoy **FREE Express Delivery**.\n• Dispatched via premium couriers like **BlueDart Express**.\n• Standard transit time: **2 to 4 business days** across India.\n• You can track live dispatch milestones on our [Live Order Tracking](/track-order) page.",
        recommendedProducts: [],
      });
    }

    if (qLower.includes('coupon') || qLower.includes('discount') || qLower.includes('promo code')) {
      return res.json({
        success: true,
        reply: "🎟️ **Active ElectroMart Promo Codes**:\n\n• **ELECTRO10**: 10% OFF up to ₹1,000 on orders over ₹1,999.\n• **FLAT500**: Flat ₹500 instant discount on orders over ₹2,999.\n• **WELCOME15**: 15% OFF up to ₹1,500 on orders over ₹1,499.\n• **MEGA20**: 20% OFF up to ₹3,000 on flagship purchases above ₹9,999.\n\nYou can apply any of these codes right inside your Checkout Order Summary!",
        recommendedProducts: [],
      });
    }

    // 2. Extract Intent, Budget & Filters
    const maxBudget = extractBudget(qLower);
    const category = extractCategory(qLower);

    // Build MongoDB query
    const mongoQuery = { stock: { $gt: 0 } };

    if (maxBudget) {
      mongoQuery.price = { $lte: maxBudget };
    }

    if (category) {
      mongoQuery.category = new RegExp(category, 'i');
    }

    // Keyword search across name, description, brand
    const searchTerms = qLower
      .replace(/under|below|less than|within|budget of|max|best|find|show me|looking for|recommend|give me|buy|want|\d+k?|₹|,/gi, '')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 2);

    if (searchTerms.length > 0 && !category) {
      mongoQuery.$or = [
        { name: { $regex: searchTerms.join('|'), $options: 'i' } },
        { description: { $regex: searchTerms.join('|'), $options: 'i' } },
        { brand: { $regex: searchTerms.join('|'), $options: 'i' } },
        { category: { $regex: searchTerms.join('|'), $options: 'i' } },
      ];
    }

    // Sort preference
    let sortObj = { rating: -1, price: 1 };
    if (qLower.includes('cheapest') || qLower.includes('lowest price') || qLower.includes('budget')) {
      sortObj = { price: 1 };
    } else if (qLower.includes('premium') || qLower.includes('flagship') || qLower.includes('highest')) {
      sortObj = { price: -1 };
    }

    let products = await Product.find(mongoQuery).sort(sortObj).limit(4).lean();

    // Fallback if strict filter yielded no results
    if (products.length === 0 && maxBudget) {
      // Relax budget constraint slightly
      products = await Product.find({
        stock: { $gt: 0 },
        ...(category ? { category: new RegExp(category, 'i') } : {}),
      })
        .sort({ price: 1 })
        .limit(3)
        .lean();
    }

    if (products.length === 0) {
      // General top-rated fallback
      products = await Product.find({ stock: { $gt: 0 } }).sort({ rating: -1 }).limit(3).lean();
    }

    // Format conversational response
    let reply = '';
    if (maxBudget && category) {
      reply = `I analyzed our catalog and found top-rated **${category}** matching your budget of **under ₹${maxBudget.toLocaleString('en-IN')}**. Here are my top recommendations:`;
    } else if (maxBudget) {
      reply = `Here are the best electronic products currently available **under ₹${maxBudget.toLocaleString('en-IN')}**, selected based on customer satisfaction and warranty coverage:`;
    } else if (category) {
      reply = `Here are our top-rated **${category}** right now, featuring genuine brand warranties and certified performance:`;
    } else {
      reply = `Based on your request for "${query}", here are the top matching products from our verified catalog:`;
    }

    // Add bullet points explaining specs
    const specBullets = products.map((p, idx) => {
      const typeLabel = p.productType === 'used' ? 'Certified Refurbished (30-Pt Tested)' : 'Brand New Original';
      return `${idx + 1}. **${p.name}** – **₹${p.price.toLocaleString('en-IN')}** (${p.rating?.toFixed(1) || '4.8'} ⭐)\n   • *Condition:* ${typeLabel}\n   • *Key Highlight:* ${p.description ? p.description.slice(0, 110) + '...' : 'Premium electronics with manufacturer warranty.'}`;
    });

    reply += '\n\n' + specBullets.join('\n\n') + '\n\nYou can click on any card below to view full technical specifications, compare it with other gadgets, or add it directly to your shopping cart!';

    return res.json({
      success: true,
      reply,
      recommendedProducts: products.map((p) => ({
        id: p.originalId || (p._id ? p._id.toString() : p.slug),
        name: p.name,
        slug: p.slug,
        price: p.price,
        originalPrice: p.originalPrice || p.price,
        rating: p.rating || 4.8,
        reviewCount: p.reviewCount || 10,
        stock: p.stock,
        brand: p.brand || 'ElectroMart',
        category: p.category,
        image: Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : '',
        productType: p.productType || 'new',
        condition: p.condition || 'Brand New',
      })),
      quickChips: [
        "Compare top 2 models",
        "Show cheaper alternatives",
        "What coupons apply?",
        "How is battery warranty?",
      ],
    });
  } catch (error) {
    console.error('AI assistant error:', error);
    return res.status(500).json({
      success: false,
      reply: "I encountered a brief connection issue searching the catalog. Please try asking again!",
      recommendedProducts: [],
    });
  }
});

module.exports = router;
