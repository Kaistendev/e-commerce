const { Router } = require('express');
const { show, vendorProducts, vendorSales, updateStore, uploadLogo } = require('../controllers/VendorController');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = Router();

router.get('/store/:slug', show);
router.get('/products', authenticate, vendorProducts);
router.get('/sales', authenticate, vendorSales);
router.put('/store', authenticate, updateStore);
router.post('/store/logo', authenticate, upload.single('logo'), uploadLogo);

module.exports = router;
