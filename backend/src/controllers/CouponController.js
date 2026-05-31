const { couponSchema, applyCouponSchema } = require('../validators/shop');
const AppError = require('../utils/AppError');

async function index(req, res, next) {
  try {
    const where = {};
    if (req.userRole === 'VENDOR') where.vendorId = req.userId;
    const coupons = await req.prisma.coupon.findMany({
      where,
      include: { vendor: { select: { id: true, storeName: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(coupons);
  } catch (err) {
    next(err);
  }
}

async function store(req, res, next) {
  try {
    const data = couponSchema.parse(req.body);
    const coupon = await req.prisma.coupon.create({
      data: {
        ...data,
        vendorId: req.userRole === 'VENDOR' ? req.userId : (req.body.vendorId || null),
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      },
    });
    res.status(201).json(coupon);
  } catch (err) {
    next(err);
  }
}

async function validate(req, res, next) {
  try {
    const { code, subtotal } = applyCouponSchema.parse(req.body);
    const coupon = await req.prisma.coupon.findUnique({ where: { code } });

    if (!coupon || !coupon.isActive) throw new AppError(404, 'Coupon not found');
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) throw new AppError(400, 'Coupon has expired');
    if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) throw new AppError(400, 'Coupon usage limit reached');
    if (coupon.minAmount > 0 && subtotal < Number(coupon.minAmount)) throw new AppError(400, `Minimum amount of $${coupon.minAmount} required`);

    const discount = coupon.type === 'PERCENTAGE'
      ? (subtotal * Number(coupon.value)) / 100
      : Number(coupon.value);

    res.json({
      valid: true,
      coupon: { id: coupon.id, code: coupon.code, type: coupon.type, value: coupon.value },
      discount: Math.min(discount, subtotal),
    });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await req.prisma.coupon.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ message: 'Coupon deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { index, store, validate, remove };
