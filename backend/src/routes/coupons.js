const { Router } = require('express');
const { index, store, validate, remove } = require('../controllers/CouponController');
const { authenticate, authorize, authorizeVendor } = require('../middleware/auth');
const { validateId } = require('../middleware/validateId');

const router = Router();

router.get('/', authenticate, authorizeVendor, index);
router.post('/validate', authenticate, validate);
router.post('/', authenticate, authorizeVendor, store);
router.delete('/:id', authenticate, authorizeVendor, validateId(), remove);

module.exports = router;
