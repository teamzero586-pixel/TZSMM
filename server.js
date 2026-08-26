require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/database');
const { startOrderStatusJob } = require('./jobs/orderStatusJob');

const PORT = process.env.PORT || 3000;

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`[server] TZ SMM Panel running on http://localhost:${PORT}`);
  });

  // node-cron works fine for a long-running server (local / VPS / Railway / Render).
  // On Vercel serverless, use the /api/cron/order-sync endpoint + Vercel Cron instead
  // (see vercel.json) since serverless functions don't keep a process alive.
  if (process.env.VERCEL !== '1') {
    startOrderStatusJob();
  }
}

start().catch((err) => {
  console.error('[server] Failed to start:', err.message);
  process.exit(1);
});
