const { Router } = require('express');
const { dashboard, users, approveVendor, updateVendorCommission, orders, markOrderPaid, approveRefund, rejectRefund } = require('../controllers/AdminController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateId } = require('../middleware/validateId');

const router = Router();

router.get('/dashboard', authenticate, authorize('ADMIN'), dashboard);
router.get('/users', authenticate, authorize('ADMIN'), users);
router.get('/orders', authenticate, authorize('ADMIN'), orders);
router.put('/vendors/:id/approve', authenticate, authorize('ADMIN'), validateId(), approveVendor);
router.put('/vendors/:id/commission', authenticate, authorize('ADMIN'), validateId(), updateVendorCommission);
router.put('/orders/:id/paid', authenticate, authorize('ADMIN'), validateId(), markOrderPaid);
router.post('/orders/:id/approve-refund', authenticate, authorize('ADMIN'), validateId(), approveRefund);
router.post('/orders/:id/reject-refund', authenticate, authorize('ADMIN'), validateId(), rejectRefund);

module.exports = router;
