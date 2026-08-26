const mongoose = require('mongoose');

const ORDER_STATUSES = [
  'pending',
  'processing',
  'in_progress',
  'completed',
  'partial',
  'cancelled',
  'refunded',
  'failed',
];

const orderSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    service_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    provider_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', default: null },
    provider_order_id: { type: String, default: null },
    link: { type: String, required: true },
    quantity: { type: Number, required: true },
    start_count: { type: Number, default: 0 },
    remains: { type: Number, default: 0 },
    charge: { type: mongoose.Schema.Types.Decimal128, required: true },
    provider_cost: { type: mongoose.Schema.Types.Decimal128, default: 0 },
    profit: { type: mongoose.Schema.Types.Decimal128, default: 0 },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
    error: { type: String, default: null },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

orderSchema.methods.toSafeJSON = function toSafeJSON(includeCost = false) {
  const obj = this.toObject();
  obj.charge = parseFloat(obj.charge.toString());
  if (includeCost) {
    obj.provider_cost = parseFloat(obj.provider_cost.toString());
    obj.profit = parseFloat(obj.profit.toString());
  } else {
    delete obj.provider_cost;
    delete obj.profit;
  }
  return obj;
};

orderSchema.statics.ORDER_STATUSES = ORDER_STATUSES;

module.exports = mongoose.model('Order', orderSchema);
