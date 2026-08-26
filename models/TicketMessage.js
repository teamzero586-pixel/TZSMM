const mongoose = require('mongoose');

const ticketMessageSchema = new mongoose.Schema(
  {
    ticket_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true },
    attachment: { type: String, default: null },
  },
  { timestamps: { createdAt: 'created_at' } }
);

module.exports = mongoose.model('TicketMessage', ticketMessageSchema);
