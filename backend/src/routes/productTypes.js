const { Router } = require('express');
const { index, store, update, remove } = require('../controllers/ProductTypeController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateId } = require('../middleware/validateId');

const router = Router();

router.get('/', index);
router.post('/', authenticate, authorize('ADMIN'), store);
router.put('/:id', authenticate, authorize('ADMIN'), validateId(), update);
router.delete('/:id', authenticate, authorize('ADMIN'), validateId(), remove);

module.exports = router;
