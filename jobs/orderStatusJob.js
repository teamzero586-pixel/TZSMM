const cron = require('node-cron');
const Order = require('../models/Order');
const Provider = require('../models/Provider');
const { ProviderClient } = require('../services/providerService');

const ACTIVE_STATUSES = ['pending', 'processing', 'in_progress'];

// Maps common provider status strings to our internal enum.
function mapProviderStatus(providerStatus) {
  if (!providerStatus) return null;
  const s = String(providerStatus).toLowerCase();
  if (s.includes('progress')) return 'in_progress';
  if (s.includes('complete')) return 'completed';
  if (s.includes('partial')) return 'partial';
  if (s.includes('cancel')) return 'cancelled';
  if (s.includes('refund')) return 'refunded';
  if (s.includes('fail') || s.includes('error')) return 'failed';
  if (s.includes('pending')) return 'pending';
  if (s.includes('process')) return 'processing';
  return null;
}

async function syncOrdersForProvider(provider) {
  const orders = await Order.find({
    provider_id: provider._id,
    status: { $in: ACTIVE_STATUSES },
    provider_order_id: { $ne: null },
  }).limit(200);

  if (orders.length === 0) return;

  const client = new ProviderClient(provider);
  const ids = orders.map((o) => o.provider_order_id);
  const result = await client.getMultipleOrderStatus(ids);

  if (!result.success || !result.data) return;

  // Provider response shape varies; expect an object keyed by order id
  // e.g. { "12345": { status, start_count, remains } }
  const statusMap = result.data;

  for (const order of orders) {
    const info = statusMap[order.provider_order_id];
    if (!info) continue;

    const mapped = mapProviderStatus(info.status);
    let changed = false;

    if (mapped && mapped !== order.status) {
      order.status = mapped;
      changed = true;
    }
    if (typeof info.start_count !== 'undefined' && Number(info.start_count) !== order.start_count) {
      order.start_count = Number(info.start_count) || 0;
      changed = true;
    }
    if (typeof info.remains !== 'undefined' && Number(info.remains) !== order.remains) {
      order.remains = Number(info.remains) || 0;
      changed = true;
    }

    if (changed) await order.save();
  }
}

async function runOrderStatusSync() {
  try {
    const providers = await Provider.find({ status: 'active' }).select('+api_key');
    for (const provider of providers) {
      try {
        await syncOrdersForProvider(provider);
      } catch (err) {
        console.error(`[order-sync] provider ${provider.name} failed:`, err.message);
      }
    }
  } catch (err) {
    console.error('[order-sync] job failed:', err.message);
  }
}

function startOrderStatusJob() {
  const schedule = process.env.ORDER_STATUS_CRON || '*/5 * * * *';
  cron.schedule(schedule, runOrderStatusSync);
  console.log(`[order-sync] cron scheduled: ${schedule}`);
}

module.exports = { startOrderStatusJob, runOrderStatusSync };
