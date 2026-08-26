require('dotenv').config();
const { connectDB } = require('../../config/database');
const { runOrderStatusSync } = require('../../jobs/orderStatusJob');

/**
 * This endpoint is meant to be called by Vercel Cron (configured in vercel.json).
 * Vercel signs cron requests with a special header; we additionally support an
 * optional CRON_SECRET query param check for extra safety if you trigger it
 * from an external scheduler instead.
 */
module.exports = async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.query.secret !== secret && req.headers['authorization'] !== `Bearer ${secret}`) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  try {
    await connectDB();
    await runOrderStatusSync();
    return res.status(200).json({ success: true, message: 'Order status sync complete' });
  } catch (err) {
    console.error('[cron] order-sync failed:', err.message);
    return res.status(500).json({ success: false, message: 'Sync failed' });
  }
};
