const { markReadSchema } = require('../validators/notification');

async function index(req, res, next) {
  try {
    const notifications = await req.prisma.notification.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const unreadCount = await req.prisma.notification.count({
      where: { userId: req.userId, read: false },
    });
    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
}

async function markRead(req, res, next) {
  try {
    const { ids } = markReadSchema.parse(req.body);
    await req.prisma.notification.updateMany({
      where: { userId: req.userId, id: { in: ids || [] } },
      data: { read: true },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

async function markAllRead(req, res, next) {
  try {
    await req.prisma.notification.updateMany({
      where: { userId: req.userId, read: false },
      data: { read: true },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { index, markRead, markAllRead };
