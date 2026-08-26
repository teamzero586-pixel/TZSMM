const Deposit = require('../models/Deposit');
const PaymentMethod = require('../models/PaymentMethod');
const Setting = require('../models/Setting');
const { ok, fail } = require('../utils/apiResponse');
const { uploadBufferToCloudinary } = require('../utils/cloudinaryUpload');

const DEPOSIT_PROOF_FOLDER = 'smm-panel/deposit-proofs';

async function listPaymentMethods(req, res) {
  const methods = await PaymentMethod.find({ status: 'active' }).sort({ sort_order: 1 });
  return ok(res, 'Payment methods fetched', { methods });
}

async function createDeposit(req, res) {
  const { method, amount, transaction_id: transactionId } = req.body;
  const amt = parseFloat(amount);

  if (!method) return fail(res, 'Payment method is required');
  if (!amt || amt <= 0) return fail(res, 'Enter a valid amount');

  const minDeposit = (await Setting.get('minimum_deposit')) || 0;
  if (amt < minDeposit) return fail(res, `Minimum deposit is ${minDeposit} PKR`);

  if (!req.file) return fail(res, 'Payment proof screenshot is required');

  let proof;
  try {
    const result = await uploadBufferToCloudinary(req.file.buffer, {
      folder: DEPOSIT_PROOF_FOLDER,
      filenamePrefix: `user_${req.user._id}`,
    });
    proof = result.secure_url; // permanent HTTPS URL, saved into the existing `proof` field
  } catch (err) {
    console.error('[deposit] Cloudinary upload failed:', err.message);
    return fail(res, 'Failed to upload payment proof. Please try again.', 502);
  }

  const deposit = await Deposit.create({
    user_id: req.user._id,
    method,
    amount: amt,
    transaction_id: transactionId || '',
    proof,
    status: 'pending',
  });

  return ok(res, 'Deposit submitted. Awaiting admin approval.', { deposit: deposit.toSafeJSON() }, 201);
}

async function listDeposits(req, res) {
  const deposits = await Deposit.find({ user_id: req.user._id }).sort({ created_at: -1 });
  return ok(res, 'Deposits fetched', { deposits: deposits.map((d) => d.toSafeJSON()) });
}

module.exports = { listPaymentMethods, createDeposit, listDeposits };
