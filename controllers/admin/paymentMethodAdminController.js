const PaymentMethod = require('../../models/PaymentMethod');
const { ok, fail } = require('../../utils/apiResponse');

async function listPaymentMethods(req, res) {
  const methods = await PaymentMethod.find({}).sort({ sort_order: 1 });
  return ok(res, 'Payment methods fetched', { methods });
}

async function createPaymentMethod(req, res) {
  const { name, account_name: accountName, account_number: accountNumber, instructions, sort_order: sortOrder, status } =
    req.body;
  if (!name) return fail(res, 'Name is required');

  const method = await PaymentMethod.create({
    name,
    account_name: accountName,
    account_number: accountNumber,
    instructions,
    sort_order: sortOrder || 0,
    status,
  });
  return ok(res, 'Payment method created', { method }, 201);
}

async function updatePaymentMethod(req, res) {
  const method = await PaymentMethod.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!method) return fail(res, 'Payment method not found', 404);
  return ok(res, 'Payment method updated', { method });
}

async function deletePaymentMethod(req, res) {
  const method = await PaymentMethod.findByIdAndDelete(req.params.id);
  if (!method) return fail(res, 'Payment method not found', 404);
  return ok(res, 'Payment method deleted');
}

module.exports = { listPaymentMethods, createPaymentMethod, updatePaymentMethod, deletePaymentMethod };
