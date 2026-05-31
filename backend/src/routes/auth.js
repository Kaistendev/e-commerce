const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const { register, login, me, updateProfile, requestVendor } = require('../controllers/AuthController');
const { authenticate } = require('../middleware/auth');

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many attempts, please try again later.' },
});

const meLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: 'Too many requests, please try again later.' },
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/me', meLimiter, authenticate, me);
router.put('/profile', authenticate, updateProfile);
router.post('/request-vendor', authenticate, requestVendor);

module.exports = router;
