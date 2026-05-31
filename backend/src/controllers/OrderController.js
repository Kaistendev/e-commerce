const PurchaseService = require('../services/PurchaseService');
const { getActiveDriver } = require('../services/payments');
const CartService = require('../services/CartService');
const AppError = require('../utils/AppError');
const { checkoutSchema, confirmPaymentSchema } = require('../validators/order');

async function checkout(req, res, next) {
  try {
    const cartService = new CartService(req.prisma);
    const cart = await cartService.getCart(null, req.userId);

    if (cart.items.length === 0) throw new AppError(400, 'Cart is empty');

    const purchaseService = new PurchaseService(req.prisma);
    const { couponCode } = checkoutSchema.parse(req.body);
    const order = await purchaseService.createOrder(req.userId, cart.items, couponCode);

    const paymentDriver = await getActiveDriver(req.prisma);
    const paymentResult = await paymentDriver.charge(order);

    if (paymentResult.success && paymentDriver.name === 'manual') {
      const completed = await purchaseService.completeOrder(order.id, paymentResult.paymentId, 'manual', 'manual');
      return res.json({ order: completed, payment: paymentResult });
    }

    res.json({ order, payment: paymentResult });
  } catch (err) {
    next(err);
  }
}

async function confirmPayment(req, res, next) {
  try {
    const { paymentId, paymentMethod, paymentGateway } = confirmPaymentSchema.parse(req.body);
    const purchaseService = new PurchaseService(req.prisma);
    const order = await purchaseService.completeOrder(
      parseInt(req.params.id),
      paymentId,
      paymentMethod || 'stripe',
      paymentGateway || 'stripe'
    );
    res.json(order);
  } catch (err) {
    next(err);
  }
}

async function myOrders(req, res, next) {
  try {
    const { page = 1 } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const skip = (parseInt(page) - 1) * limit;

    const where = { userId: req.userId };
    const [orders, total] = await Promise.all([
      req.prisma.order.findMany({
        where,
        select: {
          id: true, orderNumber: true, total: true, status: true,
          subtotal: true, discountAmount: true, paymentMethod: true,
          paidAt: true, createdAt: true, refundReason: true,
          refundRequestedAt: true, refundReviewedAt: true,
          items: {
            select: {
              id: true, price: true, productName: true, quantity: true,
              product: {
                select: { id: true, name: true, productType: { select: { slug: true } } },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      req.prisma.order.count({ where }),
    ]);

    res.json({
      orders,
      pagination: { page: parseInt(page), limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

async function showOrder(req, res, next) {
  try {
    const order = await req.prisma.order.findFirst({
      where: { id: parseInt(req.params.id), userId: req.userId },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true, slug: true, filePath: true, fileName: true, previewUrl: true, previewType: true, productType: { select: { name: true, slug: true, icon: true } } },
            },
            downloadLinks: {
              select: { id: true, token: true, downloadCount: true, maxDownloads: true, expiresAt: true, isActive: true },
            },
          },
        },
      },
    });
    if (!order) throw new AppError(404, 'Order not found');
    res.json(order);
  } catch (err) {
    next(err);
  }
}

async function webhook(req, res, next) {
  try {
    const paymentDriver = await getActiveDriver(req.prisma);
    const payload = req.body;
    const result = await paymentDriver.processWebhook(payload, req.headers);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function requestRefund(req, res, next) {
  try {
    const purchaseService = new PurchaseService(req.prisma);
    const order = await purchaseService.requestRefund(parseInt(req.params.id), req.userId, req.body.reason);
    res.json(order);
  } catch (err) {
    next(err);
  }
}

module.exports = { checkout, confirmPayment, myOrders, showOrder, webhook, requestRefund };
