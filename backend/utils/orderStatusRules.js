/**
 * Order Status Progression & Transition Rules
 * Enforces forward-only order lifecycle: Processing -> Shipped -> Delivered
 * Terminal statuses: Delivered (final), Cancelled (closed)
 */

const VALID_ORDER_STATUSES = ['Processing', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];

const ALLOWED_STATUS_TRANSITIONS = {
  Processing: ['Confirmed', 'Shipped', 'Cancelled'],
  Confirmed: ['Shipped', 'Cancelled'],
  Shipped: ['Out for Delivery', 'Delivered'],
  'Out for Delivery': ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

/**
 * Validates whether transition from currentStatus to requestedStatus is permitted.
 * @param {string} currentStatus
 * @param {string} requestedStatus
 * @returns {{ valid: boolean, isNoOp?: boolean, message?: string }}
 */
function validateStatusTransition(currentStatus, requestedStatus) {
  if (!currentStatus || !requestedStatus) {
    return {
      valid: false,
      message: 'Both current order status and requested new status are required.',
    };
  }

  // Check valid status names
  if (!VALID_ORDER_STATUSES.includes(requestedStatus)) {
    return {
      valid: false,
      message: `Invalid orderStatus "${requestedStatus}". Allowed values: ${VALID_ORDER_STATUSES.join(', ')}`,
    };
  }

  // Idempotent: No change requested
  if (currentStatus === requestedStatus) {
    return { valid: true, isNoOp: true };
  }

  // 1. Delivered is a final terminal status
  if (currentStatus === 'Delivered') {
    return {
      valid: false,
      message: 'Delivered orders cannot be reopened or moved to a previous status.',
    };
  }

  // 2. Cancelled is a terminal status
  if (currentStatus === 'Cancelled') {
    return {
      valid: false,
      message: 'Cancelled orders cannot be reopened or moved to another status.',
    };
  }

  // 3. Shipped stage checks
  if (currentStatus === 'Shipped') {
    if (requestedStatus === 'Processing' || requestedStatus === 'Confirmed') {
      return {
        valid: false,
        message: `Order status cannot be moved backward from Shipped to ${requestedStatus}.`,
      };
    }
    if (requestedStatus === 'Cancelled') {
      return {
        valid: false,
        message: 'Order has already been shipped and cannot be cancelled directly.',
      };
    }
    if (requestedStatus === 'Delivered') {
      return { valid: true };
    }
  }

  // 4. Processing / Confirmed stage checks
  if (currentStatus === 'Processing' || currentStatus === 'Confirmed') {
    if (requestedStatus === 'Delivered') {
      return {
        valid: false,
        message: 'Cannot skip stages: Order must be marked as Shipped before it can be Delivered.',
      };
    }
    if (requestedStatus === 'Shipped' || requestedStatus === 'Cancelled') {
      return { valid: true };
    }
  }

  // Fallback
  const allowed = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(requestedStatus)) {
    return {
      valid: false,
      message: `Invalid status transition from "${currentStatus}" to "${requestedStatus}".`,
    };
  }

  return { valid: true };
}

module.exports = {
  VALID_ORDER_STATUSES,
  ALLOWED_STATUS_TRANSITIONS,
  validateStatusTransition,
};
