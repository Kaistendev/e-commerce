const { Router } = require('express');
const { index, show, store, update, remove, uploadFile, uploadPreview, featured, byType } = require('../controllers/ProductController');
const { authenticate, authorizeVendor } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { validateId } = require('../middleware/validateId');

const router = Router();

router.get('/', index);
router.get('/featured', featured);
router.get('/type/:type', byType);
router.get('/:id', validateId(), show);
router.post('/', authenticate, authorizeVendor, store);
router.put('/:id', authenticate, authorizeVendor, validateId(), update);
router.delete('/:id', authenticate, authorizeVendor, validateId(), remove);
router.post('/:id/upload', authenticate, authorizeVendor, validateId(), upload.single('file'), uploadFile);
router.post('/:id/preview', authenticate, authorizeVendor, validateId(), upload.single('preview'), uploadPreview);

module.exports = router;
