const User = require('../../models/User');
const Transaction = require('../../models/Transaction');
const { ok, fail } = require('../../utils/apiResponse');
const { toMoney } = require('../../utils/pricing');

async function listUsers(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    filter.$or = [
      { name: { $regex: req.query.q, $options: 'i' } },
      { email: { $regex: req.query.q, $options: 'i' } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return ok(res, 'Users fetched', {
    users: users.map((u) => u.toSafeJSON()),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function getUser(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) return fail(res, 'User not found', 404);
  return ok(res, 'User fetched', { user: user.toSafeJSON() });
}

async function updateUser(req, res) {
  const { status, role, balance_adjustment: balanceAdjustment, adjustment_note: note } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) return fail(res, 'User not found', 404);

  if (status) user.status = status;
  if (role) user.role = role;

  if (balanceAdjustment !== undefined && balanceAdjustment !== null && balanceAdjustment !== '') {
    const amount = parseFloat(balanceAdjustment);
    if (Number.isNaN(amount)) return fail(res, 'Invalid balance adjustment amount');

    const balanceBefore = parseFloat(user.balance.toString());
    const balanceAfter = toMoney(balanceBefore + amount);
    if (balanceAfter < 0) return fail(res, 'Adjustment would result in a negative balance');

    user.balance = balanceAfter;
    await Transaction.create({
      user_id: user._id,
      type: 'adjustment',
      amount,
      balance_before: balanceBefore,
      balance_after: balanceAfter,
      description: note || 'Manual admin balance adjustment',
    });
  }

  await user.save();
  return ok(res, 'User updated', { user: user.toSafeJSON() });
}

module.exports = { listUsers, getUser, updateUser };
