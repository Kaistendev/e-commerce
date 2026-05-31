const { Router } = require('express');
const { index, add, updateQuantity, remove, clear, merge } = require('../controllers/CartController');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { validateId } = require('../middleware/validateId');

const router = Router();

router.get('/', optionalAuth, index);
router.post('/', optionalAuth, add);
router.post('/merge', authenticate, merge);
router.put('/:id', optionalAuth, validateId(), updateQuantity);
router.delete('/:id', optionalAuth, validateId(), remove);
router.delete('/', optionalAuth, clear);

module.exports = router;
