require('dotenv').config();
const app = require('../app');

// Vercel treats any file in /api as a serverless function. Exporting the
// Express app directly lets Vercel route every request into it via
// the rewrite rule in vercel.json (so normal page routes like "/" and
// "/dashboard" also reach this same function).
module.exports = app;
