const mongoose = require('mongoose');

const apiLogSchema = new mongoose.Schema(
  {
    provider_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', default: null },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    direction: { type: String, enum: ['provider', 'user_api'], required: true },
    action: { type: String, required: true }, // e.g. addOrder, getServices, services, add, status, balance
    request: { type: mongoose.Schema.Types.Mixed, default: {} },
    response: { type: mongoose.Schema.Types.Mixed, default: {} },
    success: { type: Boolean, default: true },
    error_message: { type: String, default: null },
  },
  { timestamps: { createdAt: 'created_at' } }
);

module.exports = mongoose.model('ApiLog', apiLogSchema);
