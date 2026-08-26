const Setting = require('../../models/Setting');
const { ok } = require('../../utils/apiResponse');

async function getSettings(req, res) {
  const settings = await Setting.getAll();
  return ok(res, 'Settings fetched', { settings });
}

async function updateSettings(req, res) {
  const updates = req.body; // { site_name: '...', minimum_deposit: 100, ... }
  const keys = Object.keys(updates);

  await Promise.all(keys.map((key) => Setting.set(key, updates[key])));

  const settings = await Setting.getAll();
  return ok(res, 'Settings updated', { settings });
}

module.exports = { getSettings, updateSettings };
