const Order = require('../models/Order');
const { ok } = require('../utils/apiResponse');

async function getUserDashboard(req, res) {
  const userId = req.user._id;

  const [totalOrders, completedOrders, pendingOrders, spentAgg] = await Promise.all([
    Order.countDocuments({ user_id: userId }),
    Order.countDocuments({ user_id: userId, status: 'completed' }),
    Order.countDocuments({ user_id: userId, status: { $in: ['pending', 'processing', 'in_progress'] } }),
    Order.aggregate([
      { $match: { user_id: userId, status: { $nin: ['cancelled', 'refunded', 'failed'] } } },
      { $group: { _id: null, total: { $sum: { $toDouble: '$charge' } } } },
    ]),
  ]);

  const totalSpent = spentAgg.length > 0 ? Math.round(spentAgg[0].total * 100) / 100 : 0;

  return ok(res, 'Dashboard fetched', {
    balance: parseFloat(req.user.balance.toString()),
    total_orders: totalOrders,
    completed_orders: completedOrders,
    pending_orders: pendingOrders,
    total_spent: totalSpent,
  });
}

module.exports = { getUserDashboard };
