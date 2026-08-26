require('dotenv').config();
const { connectDB } = require('./config/database');
const User = require('./models/User');
const Category = require('./models/Category');
const Setting = require('./models/Setting');
const ProfitRule = require('./models/ProfitRule');
const PaymentMethod = require('./models/PaymentMethod');

async function seed() {
  await connectDB();

  // --- Admin user (only created if it doesn't already exist) ---
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword || adminEmail === 'CHANGE_THIS' || adminPassword === 'CHANGE_THIS') {
    console.warn('[seed] ADMIN_EMAIL/ADMIN_PASSWORD not set in .env - skipping admin creation.');
  } else {
    const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });
    if (existingAdmin) {
      console.log(`[seed] Admin already exists (${adminEmail}) - not overwritten.`);
    } else {
      await User.create({
        name: process.env.ADMIN_NAME || 'Admin',
        email: adminEmail.toLowerCase(),
        password: adminPassword,
        role: 'admin',
        status: 'active',
      });
      console.log(`[seed] Admin created: ${adminEmail}`);
    }
  }

  // --- Default categories ---
  const defaultCategories = [
    'Instagram Followers',
    'Instagram Likes',
    'Instagram Views',
    'TikTok Followers',
    'TikTok Likes',
    'TikTok Views',
    'YouTube Subscribers',
    'YouTube Views',
    'Facebook Followers',
    'Facebook Likes',
  ];
  for (let i = 0; i < defaultCategories.length; i += 1) {
    const name = defaultCategories[i];
    const exists = await Category.findOne({ name });
    if (!exists) {
      await Category.create({ name, sort_order: i });
      console.log(`[seed] Category created: ${name}`);
    }
  }

  // --- Default settings ---
  const settingsToSeed = Setting.DEFAULTS;
  for (const key of Object.keys(settingsToSeed)) {
    const existing = await Setting.findOne({ setting_key: key });
    if (!existing) {
      await Setting.set(key, settingsToSeed[key]);
    }
  }
  console.log('[seed] Default settings ensured.');

  // --- Default profit rules (matches the spec's ladder) ---
  const existingRules = await ProfitRule.countDocuments({});
  if (existingRules === 0) {
    await ProfitRule.insertMany([
      { min_cost: 0, max_cost: 100, profit_percent: 50 },
      { min_cost: 100, max_cost: 500, profit_percent: 70 },
      { min_cost: 500, max_cost: 2000, profit_percent: 50 },
      { min_cost: 2000, max_cost: 999999999, profit_percent: 30 },
    ]);
    console.log('[seed] Default profit rules created.');
  } else {
    console.log('[seed] Profit rules already exist - not overwritten.');
  }

  // --- Default payment methods (manual, admin fills in real account details later) ---
  const defaultMethods = ['Easypaisa', 'JazzCash', 'NayaPay', 'Bank Transfer'];
  for (let i = 0; i < defaultMethods.length; i += 1) {
    const name = defaultMethods[i];
    const exists = await PaymentMethod.findOne({ name });
    if (!exists) {
      await PaymentMethod.create({
        name,
        instructions: 'Send payment to the account below and upload a screenshot as proof.',
        sort_order: i,
      });
      console.log(`[seed] Payment method created: ${name}`);
    }
  }

  console.log('[seed] Done.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('[seed] Failed:', err.message);
  process.exit(1);
});
