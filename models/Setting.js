const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    setting_key: { type: String, required: true, unique: true, index: true },
    setting_value: { type: mongoose.Schema.Types.Mixed, default: '' },
  },
  { timestamps: { updatedAt: 'updated_at', createdAt: false } }
);

const DEFAULTS = {
  site_name: 'TZ SMM Panel',
  site_logo: '',
  site_description: 'Cheapest & fastest SMM services',
  support_whatsapp: '',
  support_telegram: '',
  support_email: '',
  default_currency: 'PKR',
  maintenance_mode: false,
  minimum_deposit: 100,
  minimum_order: 10,
  registration_enabled: true,
  new_order_enabled: true,
};

settingSchema.statics.DEFAULTS = DEFAULTS;

settingSchema.statics.getAll = async function getAll() {
  const rows = await this.find({});
  const map = { ...DEFAULTS };
  rows.forEach((row) => {
    map[row.setting_key] = row.setting_value;
  });
  return map;
};

settingSchema.statics.get = async function get(key) {
  const row = await this.findOne({ setting_key: key });
  return row ? row.setting_value : DEFAULTS[key];
};

settingSchema.statics.set = async function set(key, value) {
  return this.findOneAndUpdate(
    { setting_key: key },
    { setting_value: value, updated_at: new Date() },
    { upsert: true, new: true }
  );
};

module.exports = mongoose.model('Setting', settingSchema);
