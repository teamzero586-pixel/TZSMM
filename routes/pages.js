const express = require('express');
const Setting = require('../models/Setting');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// Makes site-wide settings (name, support links, currency) available to every view.
router.use(
  asyncHandler(async (req, res, next) => {
    res.locals.settings = await Setting.getAll();
    res.locals.currentUser = req.user || null;
    next();
  })
);

router.get('/', (req, res) => res.render('index', { title: 'Home' }));

// --- Auth pages ---
router.get('/login', (req, res) => res.render('auth/login', { title: 'Login' }));
router.get('/signup', (req, res) => res.render('auth/register', { title: 'Sign Up' }));
router.get('/forgot-password', (req, res) => res.render('auth/forgot', { title: 'Forgot Password' }));
router.get('/resetpassword', (req, res) => res.render('auth/reset', { title: 'Reset Password' }));

// --- Public info pages ---
router.get('/faqs', (req, res) => res.render('static/faqs', { title: 'FAQs' }));
router.get('/contact-us', (req, res) => res.render('static/contact', { title: 'Contact Us' }));
router.get('/terms--conditions', (req, res) => res.render('static/terms', { title: 'Terms & Conditions' }));
router.get('/privacy--refund-policy', (req, res) => res.render('static/privacy', { title: 'Privacy & Refund Policy' }));
router.get('/services', (req, res) => res.render('public-services', { title: 'Services & Pricing' }));

// --- User dashboard (protected) ---
router.get('/dashboard', requireAuth, (req, res) => res.render('dashboard', { title: 'Dashboard' }));
router.get('/neworder', requireAuth, (req, res) => res.render('neworder', { title: 'New Order' }));
router.get('/orders', requireAuth, (req, res) => res.render('orders', { title: 'Orders' }));
router.get('/addfunds', requireAuth, (req, res) => res.render('addfunds', { title: 'Add Funds' }));
router.get('/transactions', requireAuth, (req, res) => res.render('transactions', { title: 'Transactions' }));
router.get('/tickets', requireAuth, (req, res) => res.render('tickets', { title: 'Support Tickets' }));
router.get('/tickets/:id', requireAuth, (req, res) =>
  res.render('ticket-detail', { title: 'Ticket', ticketId: req.params.id })
);
router.get('/api', requireAuth, (req, res) => res.render('apidocs', { title: 'API' }));
router.get('/profile', requireAuth, (req, res) => res.render('profile', { title: 'Profile' }));

// --- Admin panel (protected, admin only) ---
router.get('/admin', requireAuth, requireAdmin, (req, res) => res.render('admin/dashboard', { title: 'Admin Dashboard' }));
router.get('/admin/users', requireAuth, requireAdmin, (req, res) => res.render('admin/users', { title: 'Manage Users' }));
router.get('/admin/services', requireAuth, requireAdmin, (req, res) => res.render('admin/services', { title: 'Manage Services' }));
router.get('/admin/categories', requireAuth, requireAdmin, (req, res) => res.render('admin/categories', { title: 'Manage Categories' }));
router.get('/admin/providers', requireAuth, requireAdmin, (req, res) => res.render('admin/providers', { title: 'Manage Providers' }));
router.get('/admin/orders', requireAuth, requireAdmin, (req, res) => res.render('admin/orders', { title: 'Manage Orders' }));
router.get('/admin/deposits', requireAuth, requireAdmin, (req, res) => res.render('admin/deposits', { title: 'Manage Deposits' }));
router.get('/admin/payment-methods', requireAuth, requireAdmin, (req, res) => res.render('admin/payment-methods', { title: 'Payment Methods' }));
router.get('/admin/tickets', requireAuth, requireAdmin, (req, res) => res.render('admin/tickets', { title: 'Support Tickets' }));
router.get('/admin/profit-rules', requireAuth, requireAdmin, (req, res) => res.render('admin/profit-rules', { title: 'Profit Rules' }));
router.get('/admin/settings', requireAuth, requireAdmin, (req, res) => res.render('admin/settings', { title: 'Settings' }));
router.get('/admin/api-logs', requireAuth, requireAdmin, (req, res) => res.render('admin/api-logs', { title: 'API Logs' }));

module.exports = router;
