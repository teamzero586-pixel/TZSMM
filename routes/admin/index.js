const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');

const dashboardController = require('../../controllers/admin/dashboardController');
const userAdminController = require('../../controllers/admin/userAdminController');
const serviceAdminController = require('../../controllers/admin/serviceAdminController');
const categoryAdminController = require('../../controllers/admin/categoryAdminController');
const providerAdminController = require('../../controllers/admin/providerAdminController');
const orderAdminController = require('../../controllers/admin/orderAdminController');
const depositAdminController = require('../../controllers/admin/depositAdminController');
const paymentMethodAdminController = require('../../controllers/admin/paymentMethodAdminController');
const ticketAdminController = require('../../controllers/admin/ticketAdminController');
const settingsAdminController = require('../../controllers/admin/settingsAdminController');
const profitRuleAdminController = require('../../controllers/admin/profitRuleAdminController');
const apiLogAdminController = require('../../controllers/admin/apiLogAdminController');

const router = express.Router();

// NOTE: requireAuth + requireAdmin are applied once where this router is mounted (see app.js).

router.get('/dashboard', asyncHandler(dashboardController.getAdminDashboard));

router.get('/users', asyncHandler(userAdminController.listUsers));
router.get('/users/:id', asyncHandler(userAdminController.getUser));
router.put('/users/:id', asyncHandler(userAdminController.updateUser));

router.get('/services', asyncHandler(serviceAdminController.listServices));
router.post('/services', asyncHandler(serviceAdminController.createService));
router.put('/services/:id', asyncHandler(serviceAdminController.updateService));
router.delete('/services/:id', asyncHandler(serviceAdminController.deleteService));
router.post('/services/sync/:providerId', asyncHandler(serviceAdminController.syncProviderServices));

router.get('/categories', asyncHandler(categoryAdminController.listCategories));
router.post('/categories', asyncHandler(categoryAdminController.createCategory));
router.put('/categories/:id', asyncHandler(categoryAdminController.updateCategory));
router.delete('/categories/:id', asyncHandler(categoryAdminController.deleteCategory));

router.get('/providers', asyncHandler(providerAdminController.listProviders));
router.post('/providers', asyncHandler(providerAdminController.createProvider));
router.put('/providers/:id', asyncHandler(providerAdminController.updateProvider));
router.delete('/providers/:id', asyncHandler(providerAdminController.deleteProvider));
router.get('/providers/:id/balance', asyncHandler(providerAdminController.checkProviderBalance));

router.get('/orders', asyncHandler(orderAdminController.listOrders));
router.put('/orders/:id', asyncHandler(orderAdminController.updateOrderStatus));
router.post('/orders/:id/refund', asyncHandler(orderAdminController.refundOrderAdmin));

router.get('/deposits', asyncHandler(depositAdminController.listDeposits));
router.post('/deposits/:id/approve', asyncHandler(depositAdminController.approveDepositAdmin));
router.post('/deposits/:id/reject', asyncHandler(depositAdminController.rejectDepositAdmin));

router.get('/payment-methods', asyncHandler(paymentMethodAdminController.listPaymentMethods));
router.post('/payment-methods', asyncHandler(paymentMethodAdminController.createPaymentMethod));
router.put('/payment-methods/:id', asyncHandler(paymentMethodAdminController.updatePaymentMethod));
router.delete('/payment-methods/:id', asyncHandler(paymentMethodAdminController.deletePaymentMethod));

router.get('/tickets', asyncHandler(ticketAdminController.listTickets));
router.get('/tickets/:id', asyncHandler(ticketAdminController.getTicket));
router.post('/tickets/:id/messages', asyncHandler(ticketAdminController.replyTicketAdmin));
router.put('/tickets/:id', asyncHandler(ticketAdminController.updateTicketStatus));

router.get('/settings', asyncHandler(settingsAdminController.getSettings));
router.put('/settings', asyncHandler(settingsAdminController.updateSettings));

router.get('/profit-rules', asyncHandler(profitRuleAdminController.listProfitRules));
router.post('/profit-rules', asyncHandler(profitRuleAdminController.createProfitRule));
router.put('/profit-rules/:id', asyncHandler(profitRuleAdminController.updateProfitRule));
router.delete('/profit-rules/:id', asyncHandler(profitRuleAdminController.deleteProfitRule));

router.get('/api-logs', asyncHandler(apiLogAdminController.listApiLogs));

module.exports = router;
