const mongoose = require('mongoose');

const SERVICE_TYPES = [
  'followers',
  'likes',
  'views',
  'comments',
  'shares',
  'saves',
  'subscribers',
  'reactions',
  'other',
];

const serviceSchema = new mongoose.Schema(
  {
    provider_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', default: null },
    provider_service_id: { type: String, default: null },
    category_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    service_type: { type: String, enum: SERVICE_TYPES, default: 'other' },

    // provider_cost_rate = provider's cost per 1000, in provider currency converted to PKR internally.
    provider_cost_rate: { type: mongoose.Schema.Types.Decimal128, default: 0 },
    // rate = customer-facing price per 1000 in PKR (auto-calculated or manually overridden).
    rate: { type: mongoose.Schema.Types.Decimal128, required: true },
    manual_price_override: { type: Boolean, default: false },

    min: { type: Number, required: true, default: 10 },
    max: { type: Number, required: true, default: 100000 },
    refill: { type: Boolean, default: false },
    cancel: { type: Boolean, default: false },
    dripfeed: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    sort_order: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

serviceSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  obj.rate = parseFloat(obj.rate.toString());
  // Never expose provider cost to normal users - stripped by controller for user-facing routes.
  if (obj.provider_cost_rate) obj.provider_cost_rate = parseFloat(obj.provider_cost_rate.toString());
  return obj;
};

serviceSchema.statics.SERVICE_TYPES = SERVICE_TYPES;

module.exports = mongoose.model('Service', serviceSchema);
