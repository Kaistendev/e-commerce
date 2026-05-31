const { Router } = require('express');
const { index, markRead, markAllRead } = require('../controllers/NotificationController');
const { authenticate } = require('../middleware/auth');

const router = Router();

router.get('/', authenticate, index);
router.put('/read', authenticate, markRead);
router.put('/read-all', authenticate, markAllRead);

module.exports = router;
