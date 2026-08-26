const Deposit = require('../../models/Deposit');
const { approveDeposit, rejectDeposit, DepositError } = require('../../services/depositService');
const { ok, fail } = require('../../utils/apiResponse');

async function listDeposits(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 30, 200);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const [deposits, total] = await Promise.all([
    Deposit.find(filter)
      .populate('user_id', 'name email')
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Deposit.countDocuments(filter),
  ]);

  return ok(res, 'Deposits fetched', {
    deposits: deposits.map((d) => d.toSafeJSON()),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function approveDepositAdmin(req, res) {
  try {
    const deposit = await approveDeposit(req.params.id, { adminNote: req.body.admin_note });
    return ok(res, 'Deposit approved and balance credited', { deposit: deposit.toSafeJSON() });
  } catch (err) {
    if (err instanceof DepositError) return fail(res, err.message, err.status);
    throw err;
  }
}

async function rejectDepositAdmin(req, res) {
  try {
    const deposit = await rejectDeposit(req.params.id, { adminNote: req.body.admin_note });
    return ok(res, 'Deposit rejected', { deposit: deposit.toSafeJSON() });
  } catch (err) {
    if (err instanceof DepositError) return fail(res, err.message, err.status);
    throw err;
  }
}

module.exports = { listDeposits, approveDepositAdmin, rejectDepositAdmin };
