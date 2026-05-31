const { Router } = require('express');
const { index, update, seed } = require('../controllers/PaymentGatewayController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateId } = require('../middleware/validateId');

const router = Router();

router.get('/', index);
router.put('/:id', authenticate, authorize('ADMIN'), validateId(), update);
router.post('/seed', authenticate, authorize('ADMIN'), seed);

module.exports = router;
