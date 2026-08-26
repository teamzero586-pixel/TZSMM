const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth, apiKeyAuth } = require('../middleware/auth');
const { userApiLimiter } = require('../middleware/rateLimiters');
const upload = require('../middleware/upload');

const profileController = require('../controllers/profileController');
const serviceController = require('../controllers/serviceController');
const orderController = require('../controllers/orderController');
const depositController = require('../controllers/depositController');
const transactionController = require('../controllers/transactionController');
const ticketController = require('../controllers/ticketController');
const dashboardController = require('../controllers/dashboardController');
const userApiController = require('../controllers/userApiController');

const router = express.Router();

// --- Profile ---
router.get('/profile', requireAuth, asyncHandler(profileController.getProfile));
router.put('/profile', requireAuth, asyncHandler(profileController.updateProfile));
router.put('/profile/password', requireAuth, asyncHandler(profileController.updatePassword));

// --- Dashboard ---
router.get('/dashboard', requireAuth, asyncHandler(dashboardController.getUserDashboard));

// --- Services (public catalog) ---
router.get('/services', asyncHandler(serviceController.listServices));
router.get('/services/:id', asyncHandler(serviceController.getService));
router.get('/categories', asyncHandler(serviceController.listCategories));

// --- Orders ---
router.post('/orders', requireAuth, asyncHandler(orderController.createOrder));
router.get('/orders', requireAuth, asyncHandler(orderController.listOrders));
router.get('/orders/:id', requireAuth, asyncHandler(orderController.getOrder));

// --- Deposits ---
router.get('/payment-methods', asyncHandler(depositController.listPaymentMethods));
router.get('/deposits', requireAuth, asyncHandler(depositController.listDeposits));
router.post(
  '/deposits',
  requireAuth,
  upload.single('proof'),
  asyncHandler(depositController.createDeposit)
);

// --- Transactions ---
router.get('/transactions', requireAuth, asyncHandler(transactionController.listTransactions));

// --- Tickets ---
router.get('/tickets', requireAuth, asyncHandler(ticketController.listTickets));
router.post('/tickets', requireAuth, asyncHandler(ticketController.createTicket));
router.get('/tickets/:id', requireAuth, asyncHandler(ticketController.getTicket));
router.post('/tickets/:id/messages', requireAuth, asyncHandler(ticketController.replyTicket));

// --- Public "User API" (SMMCheep-style, authenticated via api_key in body/query) ---
router.post('/v1', userApiLimiter, asyncHandler(apiKeyAuth), asyncHandler(userApiController.handle));

module.exports = router;
