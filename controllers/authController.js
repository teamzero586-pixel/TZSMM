const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const validator = require('validator');
const User = require('../models/User');
const Setting = require('../models/Setting');
const { ok, fail } = require('../utils/apiResponse');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function setAuthCookie(res, token) {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

async function register(req, res) {
  const registrationEnabled = await Setting.get('registration_enabled');
  if (registrationEnabled === false) {
    return fail(res, 'Registration is currently disabled', 403);
  }

  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return fail(res, 'Name, email and password are required');
  }
  if (!validator.isEmail(email)) {
    return fail(res, 'Invalid email address');
  }
  if (password.length < 6) {
    return fail(res, 'Password must be at least 6 characters');
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return fail(res, 'Email is already registered');

  const user = await User.create({
    name: validator.escape(name.trim()),
    email: email.toLowerCase().trim(),
    password,
  });

  const token = signToken(user);
  setAuthCookie(res, token);

  return ok(res, 'Registration successful', { user: user.toSafeJSON(), token }, 201);
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return fail(res, 'Email and password are required');

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) return fail(res, 'Invalid email or password', 401);

  const matches = await user.comparePassword(password);
  if (!matches) return fail(res, 'Invalid email or password', 401);

  if (user.status !== 'active') {
    return fail(res, `Your account is ${user.status}. Contact support.`, 403);
  }

  const token = signToken(user);
  setAuthCookie(res, token);

  return ok(res, 'Login successful', { user: user.toSafeJSON(), token });
}

async function logout(req, res) {
  res.clearCookie('token');
  return ok(res, 'Logged out');
}

async function forgotPassword(req, res) {
  const { email } = req.body;
  if (!email) return fail(res, 'Email is required');

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  // Always respond the same way whether or not the user exists, to avoid leaking
  // which emails are registered.
  const genericMessage = 'If that email is registered, a reset link has been generated.';

  if (!user) return ok(res, genericMessage);

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.reset_password_token = crypto.createHash('sha256').update(rawToken).digest('hex');
  user.reset_password_expires = Date.now() + 60 * 60 * 1000; // 1 hour
  await user.save();

  // In production, email `rawToken` to the user instead of returning it.
  // Returned here only so the flow is testable without an email provider configured.
  return ok(res, genericMessage, {
    reset_token: process.env.NODE_ENV === 'production' ? undefined : rawToken,
  });
}

async function resetPassword(req, res) {
  const { token, password } = req.body;
  if (!token || !password) return fail(res, 'Token and new password are required');
  if (password.length < 6) return fail(res, 'Password must be at least 6 characters');

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    reset_password_token: hashedToken,
    reset_password_expires: { $gt: Date.now() },
  }).select('+reset_password_token +reset_password_expires');

  if (!user) return fail(res, 'Token is invalid or has expired');

  user.password = password;
  user.reset_password_token = undefined;
  user.reset_password_expires = undefined;
  await user.save();

  return ok(res, 'Password has been reset. You can now log in.');
}

module.exports = { register, login, logout, forgotPassword, resetPassword, signToken, setAuthCookie };
