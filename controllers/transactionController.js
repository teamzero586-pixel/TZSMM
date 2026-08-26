const Transaction = require('../models/Transaction');
const { ok } = require('../utils/apiResponse');

async function listTransactions(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);

  const [transactions, total] = await Promise.all([
    Transaction.find({ user_id: req.user._id })
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Transaction.countDocuments({ user_id: req.user._id }),
  ]);

  return ok(res, 'Transactions fetched', {
    transactions: transactions.map((t) => t.toSafeJSON()),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

module.exports = { listTransactions };
