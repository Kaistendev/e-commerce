const { payoutSchema } = require('../validators/shop');
const AppError = require('../utils/AppError');

async function index(req, res, next) {
  try {
    const where = {};
    if (req.userRole === 'VENDOR') where.vendorId = req.userId;
    const payouts = await req.prisma.payout.findMany({
      where,
      include: { vendor: { select: { id: true, storeName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(payouts);
  } catch (err) {
    next(err);
  }
}

async function generate(req, res, next) {
  try {
    const data = payoutSchema.parse(req.body);

    const existing = await req.prisma.payout.findFirst({
      where: {
        vendorId: data.vendorId,
        OR: [
          {
            periodStart: { lte: new Date(data.periodEnd) },
            periodEnd: { gte: new Date(data.periodStart) },
          },
        ],
      },
    });
    if (existing) throw new AppError(409, 'A payout for this period already exists');

    const orders = await req.prisma.order.findMany({
      where: {
        status: 'COMPLETED',
        paidAt: { gte: new Date(data.periodStart), lte: new Date(data.periodEnd) },
        items: { some: { vendorId: data.vendorId } },
      },
      include: { items: { where: { vendorId: data.vendorId } } },
    });

    let totalCommission = 0;
    for (const order of orders) {
      for (const item of order.items) {
        totalCommission += Number(item.commission);
      }
    }

    const payout = await req.prisma.payout.create({
      data: {
        vendorId: data.vendorId,
        amount: totalCommission,
        commissionTotal: totalCommission,
        periodStart: new Date(data.periodStart),
        periodEnd: new Date(data.periodEnd),
        status: 'PENDING',
      },
      include: { vendor: { select: { id: true, storeName: true } } },
    });

    res.status(201).json(payout);
  } catch (err) {
    next(err);
  }
}

async function markPaid(req, res, next) {
  try {
    const payout = await req.prisma.payout.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'PAID', paidAt: new Date() },
    });
    res.json(payout);
  } catch (err) {
    next(err);
  }
}

module.exports = { index, generate, markPaid };
