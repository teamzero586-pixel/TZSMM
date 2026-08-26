const mongoose = require('mongoose');

const depositSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    method: { type: String, required: true },
    amount: { type: mongoose.Schema.Types.Decimal128, required: true },
    transaction_id: { type: String, default: '' },
    proof: { type: String, default: null }, // uploaded screenshot path
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'cancelled'], default: 'pending' },
    admin_note: { type: String, default: '' },
    approved_at: { type: Date, default: null },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

depositSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  obj.amount = parseFloat(obj.amount.toString());
  return obj;
};

module.exports = mongoose.model('Deposit', depositSchema);
