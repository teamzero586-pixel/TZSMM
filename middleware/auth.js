const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { fail } = require('../utils/apiResponse');

function extractToken(req) {
  if (req.cookies && req.cookies.token) return req.cookies.token;
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return null;
}

async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      if (req.accepts('html')) return res.redirect('/login');
      return fail(res, 'Authentication required', 401);
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);

    if (!user) return fail(res, 'User not found', 401);
    if (user.status !== 'active') {
      return fail(res, `Account is ${user.status}`, 403);
    }

    req.user = user;
    res.locals.currentUser = user;
    next();
  } catch (err) {
    if (req.accepts('html')) return res.redirect('/login');
    return fail(res, 'Invalid or expired session', 401);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    if (req.accepts('html')) return res.status(403).render('errors/403', { title: 'Forbidden' });
    return fail(res, 'Admin access required', 403);
  }
  next();
}

// Populates req.user if a valid token is present, but does not block the request.
async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) return next();
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);
    if (user && user.status === 'active') {
      req.user = user;
      res.locals.currentUser = user;
    }
  } catch (err) {
    // ignore invalid token for optional auth
  }
  next();
}

// Authenticates via a user's personal api_key for the public User API (POST /api/v1).
async function apiKeyAuth(req, res, next) {
  const key = req.body.key || req.query.key;
  if (!key) return fail(res, 'API key required', 401);

  const user = await User.findOne({ api_key: key });
  if (!user) return fail(res, 'Invalid API key', 401);
  if (user.status !== 'active') return fail(res, `Account is ${user.status}`, 403);

  req.user = user;
  next();
}

module.exports = { requireAuth, requireAdmin, optionalAuth, apiKeyAuth };
