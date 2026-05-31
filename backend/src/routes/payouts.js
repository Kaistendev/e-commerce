const { Router } = require('express');
const { index, generate, markPaid } = require('../controllers/PayoutController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateId } = require('../middleware/validateId');

const router = Router();

router.get('/', authenticate, index);
router.post('/generate', authenticate, authorize('ADMIN'), generate);
router.put('/:id/paid', authenticate, authorize('ADMIN'), validateId(), markPaid);

module.exports = router;
