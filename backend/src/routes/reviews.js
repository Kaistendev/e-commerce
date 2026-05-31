const { Router } = require('express');
const { index, store, approve, reject, pending } = require('../controllers/ReviewController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateId } = require('../middleware/validateId');

const router = Router();

router.get('/product/:productId', validateId('productId'), index);
router.post('/product/:productId', authenticate, validateId('productId'), store);
router.get('/pending', authenticate, authorize('ADMIN'), pending);
router.put('/:id/approve', authenticate, authorize('ADMIN'), validateId(), approve);
router.delete('/:id/reject', authenticate, authorize('ADMIN'), validateId(), reject);

module.exports = router;
