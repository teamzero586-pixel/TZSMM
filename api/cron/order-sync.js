require('dotenv').config();
const { connectDB } = require('../../config/database');
const { runOrderStatusSync } = require('../../jobs/orderStatusJob');
const Setting = require('../../models/Setting');

// Reuses the existing key-value Setting collection as a simple distributed
// mutex, instead of introducing a new model. The lock auto-expires after
// LOCK_DURATION_MS so a crashed/interrupted run can never wedge it forever.
const LOCK_KEY = 'order_sync_lock_until';
const LOCK_DURATION_MS = 4 * 60 * 1000; // shorter than the 5-minute UptimeRobot interval

/**
 * Atomically acquires the sync lock using MongoDB's unique-index behavior:
 * if a lock document already exists and is still valid, the update's filter
 * won't match it, Mongo falls back to inserting a new document, and the
 * unique index on setting_key throws a duplicate-key error - which we treat
 * as "another run currently holds the lock".
 */
async function acquireSyncLock() {
  const now = Date.now();
  try {
    await Setting.findOneAndUpdate(
      {
        setting_key: LOCK_KEY,
        $or: [{ setting_value: { $exists: false } }, { setting_value: { $lt: now } }],
      },
      { setting_key: LOCK_KEY, setting_value: now + LOCK_DURATION_MS },
      { upsert: true }
    );
    return true;
  } catch (err) {
    if (err.code === 11000) return false; // lock is currently held by another run
    throw err;
  }
}

async function releaseSyncLock() {
  await Setting.set(LOCK_KEY, 0).catch(() => {}); // best-effort - expiry is the real safety net
}

function isAuthorized(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // fail closed if the secret was never configured

  const authHeader = req.headers['authorization'];
  if (authHeader === `Bearer ${secret}`) return true;

  // Fallback for schedulers (e.g. some UptimeRobot plans) that cannot send
  // custom headers - still a shared secret over HTTPS, never logged/exposed.
  const querySecret = req.query && req.query.secret;
  if (querySecret === secret) return true;

  return false;
}

/**
 * HTTP endpoint meant to be called by an external scheduler (e.g. UptimeRobot)
 * on Vercel's Hobby plan, which does not support cron schedules more frequent
 * than once a day. This endpoint does the same order-status sync that
 * node-cron does locally (see jobs/orderStatusJob.js) and finishes within a
 * single request - no background process, no setInterval/setTimeout.
 */
module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  if (!isAuthorized(req)) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  try {
    await connectDB();
  } catch (err) {
    console.error('[cron] DB connection failed:', err.message);
    return res.status(500).json({ success: false, message: 'Database connection failed' });
  }

  let lockAcquired = false;
  try {
    lockAcquired = await acquireSyncLock();
  } catch (err) {
    console.error('[cron] lock acquisition failed:', err.message);
    return res.status(500).json({ success: false, message: 'Sync failed' });
  }

  if (!lockAcquired) {
    // A previous call is still running (or finished less than LOCK_DURATION_MS
    // ago and hasn't released yet) - report success without doing duplicate work.
    return res.status(200).json({ success: true, message: 'Sync already in progress - skipped' });
  }

  try {
    await runOrderStatusSync();
    return res.status(200).json({ success: true, message: 'Order status sync complete' });
  } catch (err) {
    console.error('[cron] order-sync failed:', err.message);
    return res.status(500).json({ success: false, message: 'Sync failed' });
  } finally {
    await releaseSyncLock();
  }
};
