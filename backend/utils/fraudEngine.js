const Order = require('../models/Order');

/**
 * Intelligent Fraud Risk Evaluation Engine
 * Evaluates behavioral patterns:
 * 1. Rapid order velocity (burst ordering in 15 mins)
 * 2. High order value anomalies
 * 3. Bulk item quantities (reseller/scalper hoarding)
 * 4. High historical cancellation rate
 * 5. Inconsistent contact or shipping data
 *
 * @param {Object} params
 * @returns {Promise<{ riskScore: number, riskLevel: 'Low' | 'Medium' | 'High', flags: string[] }>}
 */
async function evaluateOrderFraud({ user, customerEmail, customerPhone, items, totalAmount, shippingAddress }) {
  let riskScore = 0;
  const flags = [];

  const now = Date.now();
  const fifteenMinsAgo = new Date(now - 15 * 60 * 1000);

  // 1. Velocity Check: Orders placed in the last 15 minutes by this user/email
  try {
    const recentOrdersCount = await Order.countDocuments({
      $or: [
        ...(user ? [{ user: user._id }] : []),
        { customerEmail: customerEmail.toLowerCase().trim() },
      ],
      createdAt: { $gte: fifteenMinsAgo },
    });

    if (recentOrdersCount >= 3) {
      riskScore += 40;
      flags.push(`Extreme order velocity: ${recentOrdersCount} orders placed within 15 minutes.`);
    } else if (recentOrdersCount >= 1) {
      riskScore += 20;
      flags.push(`Rapid order velocity: Multiple orders placed within 15 minutes.`);
    }
  } catch (err) {
    console.error('Velocity check error:', err);
  }

  // 2. High Order Value Anomaly Check
  if (totalAmount >= 150000) {
    riskScore += 35;
    flags.push(`High-value transaction: Order total ₹${totalAmount.toLocaleString('en-IN')} exceeds ₹1,50,000 threshold.`);
  } else if (totalAmount >= 75000) {
    riskScore += 20;
    flags.push(`Substantial transaction: Order total ₹${totalAmount.toLocaleString('en-IN')} exceeds ₹75,000.`);
  }

  // 3. Bulk Quantity Hoarding Check
  const maxItemQuantity = Math.max(...(items || []).map((i) => i.quantity || 1), 0);
  if (maxItemQuantity >= 6) {
    riskScore += 25;
    flags.push(`Bulk hoarding pattern: Single item quantity (${maxItemQuantity}) exceeds typical consumer limit.`);
  } else if (maxItemQuantity >= 4) {
    riskScore += 15;
    flags.push(`Elevated item quantity: Single item ordered in quantity of ${maxItemQuantity}.`);
  }

  // 4. Historical Cancellation Rate Check
  try {
    const pastOrders = await Order.find({
      $or: [
        ...(user ? [{ user: user._id }] : []),
        { customerEmail: customerEmail.toLowerCase().trim() },
      ],
    }).select('orderStatus').lean();

    if (pastOrders.length >= 3) {
      const cancelledCount = pastOrders.filter((o) => o.orderStatus === 'Cancelled').length;
      const cancellationRate = Math.round((cancelledCount / pastOrders.length) * 100);

      if (cancellationRate >= 60) {
        riskScore += 30;
        flags.push(`High cancellation history: ${cancellationRate}% of past orders (${cancelledCount}/${pastOrders.length}) were cancelled.`);
      } else if (cancellationRate >= 40) {
        riskScore += 15;
        flags.push(`Frequent order cancellation: ${cancellationRate}% cancellation rate.`);
      }
    }
  } catch (err) {
    console.error('Cancellation check error:', err);
  }

  // 5. Contact & PIN consistency checks
  const cleanPhone = String(customerPhone || '').replace(/\D/g, '');
  if (/^(\d)\1{7,}$/.test(cleanPhone)) {
    riskScore += 30;
    flags.push('Suspicious repetitive phone digits detected.');
  }

  const pinCode = shippingAddress?.pinCode ? String(shippingAddress.pinCode).trim() : '';
  if (pinCode.length !== 6 || /^(\d)\1{5}$/.test(pinCode)) {
    riskScore += 20;
    flags.push('Invalid or repetitive postal PIN code provided.');
  }

  // Normalize score between 0 and 100
  const finalScore = Math.min(100, Math.max(0, riskScore));

  let riskLevel = 'Low';
  if (finalScore >= 70) {
    riskLevel = 'High';
  } else if (finalScore >= 35) {
    riskLevel = 'Medium';
  }

  return {
    riskScore: finalScore,
    riskLevel,
    flags,
  };
}

module.exports = {
  evaluateOrderFraud,
};
