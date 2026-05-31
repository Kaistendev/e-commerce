const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const { download, myDownloads, regenerate } = require('../controllers/DownloadController');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { validateId } = require('../middleware/validateId');

const router = Router();

const downloadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many download requests, please try again later.' },
});

router.get('/my-downloads', authenticate, myDownloads);
router.post('/regenerate/:orderItemId', authenticate, validateId('orderItemId'), regenerate);
router.get('/token/:token', downloadLimiter, optionalAuth, download);

module.exports = router;
