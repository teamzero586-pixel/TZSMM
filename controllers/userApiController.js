const Service = require('../models/Service');
const Order = require('../models/Order');
const ApiLog = require('../models/ApiLog');
const { placeOrder, OrderError } = require('../services/orderService');
const { toPublicService } = require('./serviceController');

async function logCall(userId, action, request, response, success) {
  await ApiLog.create({
    user_id: userId,
    direction: 'user_api',
    action,
    request,
    response,
    success,
  }).catch(() => {});
}

/**
 * POST /api/v1
 * body: { key, action, ...params }
 * Mirrors the common SMM-panel API contract so existing tools/scripts that
 * integrate with SMMCheep-style panels can point at this endpoint instead.
 */
async function handle(req, res) {
  const { action } = req.body;
  const user = req.user; // set by apiKeyAuth middleware

  try {
    switch (action) {
      case 'services': {
        const services = await Service.find({ status: 'active' }).sort({ sort_order: 1 });
        const payload = services.map(toPublicService);
        await logCall(user._id, action, req.body, { count: payload.length }, true);
        return res.json(payload);
      }

      case 'add': {
        const { service, link, quantity } = req.body;
        const order = await placeOrder({ userId: user._id, serviceId: service, link, quantity });
        const payload = { order: order._id.toString() };
        await logCall(user._id, action, req.body, payload, true);
        return res.json(payload);
      }

      case 'status': {
        const { order: orderId } = req.body;
        const order = await Order.findOne({ _id: orderId, user_id: user._id });
        if (!order) {
          await logCall(user._id, action, req.body, { error: 'Order not found' }, false);
          return res.json({ error: 'Order not found' });
        }
        const payload = {
          charge: parseFloat(order.charge.toString()),
          start_count: order.start_count,
          status: order.status,
          remains: order.remains,
        };
        await logCall(user._id, action, req.body, payload, true);
        return res.json(payload);
      }

      case 'balance': {
        const payload = { balance: parseFloat(user.balance.toString()), currency: 'PKR' };
        await logCall(user._id, action, req.body, payload, true);
        return res.json(payload);
      }

      default: {
        await logCall(user._id, action || 'unknown', req.body, { error: 'Invalid action' }, false);
        return res.status(400).json({ error: 'Invalid action' });
      }
    }
  } catch (err) {
    const message = err instanceof OrderError ? err.message : 'Something went wrong';
    await logCall(user._id, action || 'unknown', req.body, { error: message }, false);
    return res.status(err instanceof OrderError ? err.status : 500).json({ error: message });
  }
}

module.exports = { handle };
