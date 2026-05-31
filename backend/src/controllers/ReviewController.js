const { reviewSchema } = require('../validators/shop');
const AppError = require('../utils/AppError');

async function index(req, res, next) {
  try {
    const reviews = await req.prisma.review.findMany({
      where: { productId: parseInt(req.params.productId), approvedAt: { not: null } },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(reviews);
  } catch (err) {
    next(err);
  }
}

async function store(req, res, next) {
  try {
    const data = reviewSchema.parse(req.body);
    const productId = parseInt(req.params.productId);

    const hasPurchased = await req.prisma.orderItem.findFirst({
      where: {
        productId,
        order: { userId: req.userId, status: 'COMPLETED' },
      },
    });

    if (!hasPurchased) throw new AppError(403, 'You must purchase this product before reviewing');

    const existing = await req.prisma.review.findUnique({
      where: { userId_productId: { userId: req.userId, productId } },
    });
    if (existing) throw new AppError(409, 'You already reviewed this product');

    const review = await req.prisma.review.create({
      data: { userId: req.userId, productId, rating: data.rating, comment: data.comment },
      include: { user: { select: { id: true, name: true } } },
    });

    const avg = await req.prisma.review.aggregate({
      where: { productId, approvedAt: { not: null } },
      _avg: { rating: true },
    });
    await req.prisma.product.update({
      where: { id: productId },
      data: { avgRating: avg._avg.rating || data.rating },
    });

    res.status(201).json(review);
  } catch (err) {
    next(err);
  }
}

async function approve(req, res, next) {
  try {
    const review = await req.prisma.review.update({
      where: { id: parseInt(req.params.id) },
      data: { approvedAt: new Date() },
    });

    const avg = await req.prisma.review.aggregate({
      where: { productId: review.productId, approvedAt: { not: null } },
      _avg: { rating: true },
    });
    await req.prisma.product.update({
      where: { id: review.productId },
      data: { avgRating: avg._avg.rating || 0 },
    });

    res.json({ message: 'Review approved', review });
  } catch (err) {
    next(err);
  }
}

async function reject(req, res, next) {
  try {
    await req.prisma.review.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ message: 'Review rejected and removed' });
  } catch (err) {
    next(err);
  }
}

async function pending(req, res, next) {
  try {
    const reviews = await req.prisma.review.findMany({
      where: { approvedAt: null },
      include: {
        user: { select: { id: true, name: true } },
        product: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json(reviews);
  } catch (err) {
    next(err);
  }
}

module.exports = { index, store, approve, reject, pending };
