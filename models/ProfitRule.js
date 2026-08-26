const mongoose = require('mongoose');

const profitRuleSchema = new mongoose.Schema(
  {
    min_cost: { type: mongoose.Schema.Types.Decimal128, required: true },
    max_cost: { type: mongoose.Schema.Types.Decimal128, required: true }, // use a very large number for "and above"
    profit_percent: { type: Number, required: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

profitRuleSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  obj.min_cost = parseFloat(obj.min_cost.toString());
  obj.max_cost = parseFloat(obj.max_cost.toString());
  return obj;
};

module.exports = mongoose.model('ProfitRule', profitRuleSchema);
