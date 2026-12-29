const express = require('express');
const PaymentController = require('../controllers/PaymentController');
const authMiddleware = require('../Middleware/auth');

const router = express.Router();

router.get('/packages', PaymentController.getPackages);
router.get('/verify', PaymentController.verifyPayment);
router.post('/verify', PaymentController.verifyPayment);
router.post('/webhook', PaymentController.webhook);

router.post('/create', authMiddleware(), PaymentController.createPayment);
router.get('/transactions', authMiddleware(), PaymentController.getTransactions);
router.get('/transaction/:transactionId', authMiddleware(), PaymentController.getTransactionStatus);

module.exports = router;
