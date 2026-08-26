const Order = require('../models/Order');
const { placeOrder, OrderError } = require('../services/orderService');
const { ok, fail } = require('../utils/apiResponse');

async function createOrder(req, res) {
  const { service_id: serviceId, link, quantity } = req.body;
  try {
    const order = await placeOrder({ userId: req.user._id, serviceId, link, quantity });
    return ok(res, 'Order placed successfully', { order: order.toSafeJSON() }, 201);
  } catch (err) {
    if (err instanceof OrderError) return fail(res, err.message, err.status);
    throw err;
  }
}

async function listOrders(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const filter = { user_id: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('service_id', 'name'),
    Order.countDocuments(filter),
  ]);

  return ok(res, 'Orders fetched', {
    orders: orders.map((o) => o.toSafeJSON()),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function getOrder(req, res) {
  const order = await Order.findOne({ _id: req.params.id, user_id: req.user._id }).populate(
    'service_id',
    'name'
  );
  if (!order) return fail(res, 'Order not found', 404);
  return ok(res, 'Order fetched', { order: order.toSafeJSON() });
}

module.exports = { createOrder, listOrders, getOrder };
