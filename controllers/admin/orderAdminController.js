const Order = require('../../models/Order');
const { refundOrder, OrderError } = require('../../services/orderService');
const { ok, fail } = require('../../utils/apiResponse');

async function listOrders(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 30, 200);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.user_id) filter.user_id = req.query.user_id;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user_id', 'name email')
      .populate('service_id', 'name')
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  return ok(res, 'Orders fetched', {
    orders: orders.map((o) => o.toSafeJSON(true)), // include cost/profit for admin
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function updateOrderStatus(req, res) {
  const { status } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) return fail(res, 'Order not found', 404);

  order.status = status;
  await order.save();
  return ok(res, 'Order updated', { order: order.toSafeJSON(true) });
}

async function refundOrderAdmin(req, res) {
  try {
    const order = await refundOrder(req.params.id, { reason: req.body.reason });
    return ok(res, 'Order refunded', { order: order.toSafeJSON(true) });
  } catch (err) {
    if (err instanceof OrderError) return fail(res, err.message, err.status);
    throw err;
  }
}

module.exports = { listOrders, updateOrderStatus, refundOrderAdmin };
