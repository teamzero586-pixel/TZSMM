const mongoose = require('mongoose');

const paymentMethodSchema = new mongoose.Schema(
  {
    name: { type: String, required: true }, // e.g. Easypaisa, JazzCash, NayaPay, Bank Transfer
    account_name: { type: String, default: '' },
    account_number: { type: String, default: '' },
    instructions: { type: String, default: '' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    sort_order: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

module.exports = mongoose.model('PaymentMethod', paymentMethodSchema);
