const { Router } = require('express');
const express = require('express');
const { checkout, confirmPayment, myOrders, showOrder, webhook, requestRefund } = require('../controllers/OrderController');
const { authenticate } = require('../middleware/auth');
const { validateId } = require('../middleware/validateId');

const router = Router();

router.post('/webhook', express.raw({ type: 'application/json' }), webhook);
router.post('/checkout', authenticate, checkout);
router.post('/:id/confirm', authenticate, validateId(), confirmPayment);
router.post('/:id/refund-request', authenticate, validateId(), requestRefund);
router.get('/my-orders', authenticate, myOrders);
router.get('/:id', authenticate, validateId(), showOrder);

module.exports = router;
