const validator = require('validator');
const User = require('../models/User');
const { ok, fail } = require('../utils/apiResponse');

async function getProfile(req, res) {
  return ok(res, 'Profile fetched', { user: req.user.toSafeJSON() });
}

async function updateProfile(req, res) {
  const { name, email } = req.body;
  const updates = {};

  if (name) updates.name = validator.escape(name.trim());
  if (email) {
    if (!validator.isEmail(email)) return fail(res, 'Invalid email address');
    const existing = await User.findOne({ email: email.toLowerCase().trim(), _id: { $ne: req.user._id } });
    if (existing) return fail(res, 'Email already in use');
    updates.email = email.toLowerCase().trim();
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
  return ok(res, 'Profile updated', { user: user.toSafeJSON() });
}

async function updatePassword(req, res) {
  const { current_password: currentPassword, new_password: newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return fail(res, 'Current and new password are required');
  }
  if (newPassword.length < 6) return fail(res, 'New password must be at least 6 characters');

  const user = await User.findById(req.user._id).select('+password');
  const matches = await user.comparePassword(currentPassword);
  if (!matches) return fail(res, 'Current password is incorrect', 401);

  user.password = newPassword;
  await user.save();

  return ok(res, 'Password updated successfully');
}

module.exports = { getProfile, updateProfile, updatePassword };
