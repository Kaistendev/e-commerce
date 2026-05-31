const { Router } = require('express');
const { index, store, remove, reorder } = require('../controllers/ProductFileController');
const { authenticate, authorizeVendor } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { validateId } = require('../middleware/validateId');

const router = Router();

router.get('/product/:productId', validateId('productId'), index);
router.post('/product/:productId', authenticate, authorizeVendor, validateId('productId'), upload.single('file'), store);
router.put('/reorder', authenticate, authorizeVendor, reorder);
router.delete('/:id', authenticate, authorizeVendor, validateId(), remove);

module.exports = router;