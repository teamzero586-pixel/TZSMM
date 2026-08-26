const Deposit = require('../models/Deposit');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { toMoney } = require('../utils/pricing');

class DepositError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/**
 * Approves a deposit atomically:
 *  - Only a 'pending' deposit can transition to 'approved' (guards against double approval
 *    even under concurrent admin clicks, via the findOneAndUpdate status filter).
 *  - Credits the user's balance and writes a matching transaction record.
 */
async function approveDeposit(depositId, { adminNote = '' } = {}) {
  const deposit = await Deposit.findOneAndUpdate(
    { _id: depositId, status: 'pending' },
    { status: 'approved', approved_at: new Date(), admin_note: adminNote },
    { new: true }
  );

  if (!deposit) {
    throw new DepositError('Deposit not found or already processed', 409);
  }

  const amount = parseFloat(deposit.amount.toString());

  const user = await User.findByIdAndUpdate(
    deposit.user_id,
    { $inc: { balance: amount } },
    { new: true }
  );
  if (!user) throw new DepositError('User not found', 404);

  const balanceAfter = parseFloat(user.balance.toString());
  const balanceBefore = toMoney(balanceAfter - amount);

  await Transaction.create({
    user_id: deposit.user_id,
    type: 'deposit',
    amount,
    balance_before: balanceBefore,
    balance_after: balanceAfter,
    reference: deposit._id.toString(),
    description: `Deposit via ${deposit.method}`,
  });

  return deposit;
}

async function rejectDeposit(depositId, { adminNote = '' } = {}) {
  const deposit = await Deposit.findOneAndUpdate(
    { _id: depositId, status: 'pending' },
    { status: 'rejected', admin_note: adminNote },
    { new: true }
  );
  if (!deposit) {
    throw new DepositError('Deposit not found or already processed', 409);
  }
  return deposit;
}

module.exports = { approveDeposit, rejectDeposit, DepositError };
