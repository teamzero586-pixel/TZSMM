const User = require('../../models/User');
const Order = require('../../models/Order');
const Deposit = require('../../models/Deposit');
const { ok } = require('../../utils/apiResponse');

async function getAdminDashboard(req, res) {
  const [
    totalUsers,
    totalOrders,
    pendingOrders,
    completedOrders,
    cancelledOrders,
    depositAgg,
    financeAgg,
  ] = await Promise.all([
    User.countDocuments({}),
    Order.countDocuments({}),
    Order.countDocuments({ status: { $in: ['pending', 'processing', 'in_progress'] } }),
    Order.countDocuments({ status: 'completed' }),
    Order.countDocuments({ status: { $in: ['cancelled', 'refunded'] } }),
    Deposit.aggregate([
      { $match: { status: 'approved' } },
      { $group: { _id: null, total: { $sum: { $toDouble: '$amount' } } } },
    ]),
    Order.aggregate([
      { $match: { status: { $nin: ['cancelled', 'refunded', 'failed'] } } },
      {
        $group: {
          _id: null,
          revenue: { $sum: { $toDouble: '$charge' } },
          providerCost: { $sum: { $toDouble: '$provider_cost' } },
          profit: { $sum: { $toDouble: '$profit' } },
        },
      },
    ]),
  ]);

  const totalDeposits = depositAgg.length > 0 ? depositAgg[0].total : 0;
  const finance = financeAgg.length > 0 ? financeAgg[0] : { revenue: 0, providerCost: 0, profit: 0 };

  return ok(res, 'Admin dashboard fetched', {
    total_users: totalUsers,
    total_orders: totalOrders,
    pending_orders: pendingOrders,
    completed_orders: completedOrders,
    cancelled_refunded_orders: cancelledOrders,
    total_deposits: Math.round(totalDeposits * 100) / 100,
    revenue: Math.round(finance.revenue * 100) / 100,
    provider_cost: Math.round(finance.providerCost * 100) / 100,
    profit: Math.round(finance.profit * 100) / 100,
  });
}

module.exports = { getAdminDashboard };
