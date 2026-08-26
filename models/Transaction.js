const mongoose = require('mongoose');

const TRANSACTION_TYPES = ['deposit', 'order', 'refund', 'bonus', 'adjustment'];

const transactionSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: TRANSACTION_TYPES, required: true },
    amount: { type: mongoose.Schema.Types.Decimal128, required: true },
    balance_before: { type: mongoose.Schema.Types.Decimal128, required: true },
    balance_after: { type: mongoose.Schema.Types.Decimal128, required: true },
    reference: { type: String, default: null },
    description: { type: String, default: '' },
    status: { type: String, enum: ['completed', 'pending', 'failed'], default: 'completed' },
  },
  { timestamps: { createdAt: 'created_at' } }
);

transactionSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  obj.amount = parseFloat(obj.amount.toString());
  obj.balance_before = parseFloat(obj.balance_before.toString());
  obj.balance_after = parseFloat(obj.balance_after.toString());
  return obj;
};

transactionSchema.statics.TRANSACTION_TYPES = TRANSACTION_TYPES;

module.exports = mongoose.model('Transaction', transactionSchema);
