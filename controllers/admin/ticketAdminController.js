const Ticket = require('../../models/Ticket');
const TicketMessage = require('../../models/TicketMessage');
const { ok, fail } = require('../../utils/apiResponse');

async function listTickets(req, res) {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const tickets = await Ticket.find(filter)
    .populate('user_id', 'name email')
    .sort({ updated_at: -1 });

  return ok(res, 'Tickets fetched', { tickets });
}

async function getTicket(req, res) {
  const ticket = await Ticket.findById(req.params.id).populate('user_id', 'name email');
  if (!ticket) return fail(res, 'Ticket not found', 404);

  const messages = await TicketMessage.find({ ticket_id: ticket._id })
    .populate('user_id', 'name role')
    .sort({ created_at: 1 });

  return ok(res, 'Ticket fetched', { ticket, messages });
}

async function replyTicketAdmin(req, res) {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) return fail(res, 'Ticket not found', 404);

  const { message } = req.body;
  if (!message) return fail(res, 'Message is required');

  const ticketMessage = await TicketMessage.create({
    ticket_id: ticket._id,
    user_id: req.user._id,
    message: message.trim(),
  });

  ticket.status = 'answered';
  await ticket.save();

  return ok(res, 'Reply sent', { message: ticketMessage }, 201);
}

async function updateTicketStatus(req, res) {
  const { status, priority } = req.body;
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) return fail(res, 'Ticket not found', 404);

  if (status) ticket.status = status;
  if (priority) ticket.priority = priority;
  await ticket.save();

  return ok(res, 'Ticket updated', { ticket });
}

module.exports = { listTickets, getTicket, replyTicketAdmin, updateTicketStatus };
