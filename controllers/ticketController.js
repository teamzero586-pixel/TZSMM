const Ticket = require('../models/Ticket');
const TicketMessage = require('../models/TicketMessage');
const { ok, fail } = require('../utils/apiResponse');

async function listTickets(req, res) {
  const tickets = await Ticket.find({ user_id: req.user._id }).sort({ updated_at: -1 });
  return ok(res, 'Tickets fetched', { tickets });
}

async function createTicket(req, res) {
  const { subject, message, order_id: orderId } = req.body;
  if (!subject || !message) return fail(res, 'Subject and message are required');

  const ticket = await Ticket.create({
    user_id: req.user._id,
    order_id: orderId || null,
    subject: subject.trim(),
  });

  await TicketMessage.create({
    ticket_id: ticket._id,
    user_id: req.user._id,
    message: message.trim(),
  });

  return ok(res, 'Ticket created', { ticket }, 201);
}

async function getTicket(req, res) {
  const ticket = await Ticket.findOne({ _id: req.params.id, user_id: req.user._id });
  if (!ticket) return fail(res, 'Ticket not found', 404);

  const messages = await TicketMessage.find({ ticket_id: ticket._id }).sort({ created_at: 1 });
  return ok(res, 'Ticket fetched', { ticket, messages });
}

async function replyTicket(req, res) {
  const ticket = await Ticket.findOne({ _id: req.params.id, user_id: req.user._id });
  if (!ticket) return fail(res, 'Ticket not found', 404);
  if (ticket.status === 'closed') return fail(res, 'Ticket is closed');

  const { message } = req.body;
  if (!message) return fail(res, 'Message is required');

  const ticketMessage = await TicketMessage.create({
    ticket_id: ticket._id,
    user_id: req.user._id,
    message: message.trim(),
  });

  ticket.status = 'pending'; // awaiting admin reply
  await ticket.save();

  return ok(res, 'Message sent', { message: ticketMessage }, 201);
}

module.exports = { listTickets, createTicket, getTicket, replyTicket };
