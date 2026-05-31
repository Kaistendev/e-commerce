const { v4: uuidv4 } = require('uuid');
const { generateOrderNumber } = require('../utils/helpers');
const { queueEmail, emailQueue } = require('./queue');
const { orderConfirmationEmail } = require('./email');
const AppError = require('../utils/AppError');
const logger = require('./logger');

class PurchaseService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async createOrder(userId, cartItems, couponCode = null) {
    if (!cartItems || cartItems.length === 0) {
      throw new AppError(400, 'Cart is empty');
    }

    let subtotal = 0;
    const orderItems = [];

    for (const cartItem of cartItems) {
      const product = cartItem.product;
      const price = Number(product.price);
      const commissionRate = product.vendor.commissionRate || 10;
      const commission = (price * commissionRate) / 100;

      subtotal += price * cartItem.quantity;
      orderItems.push({
        productId: product.id,
        vendorId: product.vendorId,
        productName: product.name,
        price,
        commission,
        quantity: cartItem.quantity,
      });
    }

    let discountAmount = 0;
    let couponId = null;

    if (couponCode) {
      const coupon = await this.prisma.coupon.findUnique({
        where: { code: couponCode },
      });
      if (coupon && coupon.isActive) {
        if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
          throw new AppError(400, 'Coupon has expired');
        }
        if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
          throw new AppError(400, 'Coupon usage limit reached');
        }
        if (coupon.minAmount > 0 && subtotal < Number(coupon.minAmount)) {
          throw new AppError(400, 'Minimum order amount not met');
        }

        discountAmount = coupon.type === 'PERCENTAGE'
          ? (subtotal * Number(coupon.value)) / 100
          : Number(coupon.value);

        if (discountAmount > subtotal) discountAmount = subtotal;
        couponId = coupon.id;
      }
    }

    const total = subtotal - discountAmount;
    const commissionTotal = orderItems.reduce((sum, item) => sum + item.commission * item.quantity, 0);

    const order = await this.prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId,
        subtotal,
        discountAmount,
        total,
        commissionTotal,
        status: 'PENDING',
        couponId,
      items: {
        create: orderItems.map(item => ({
          productId: item.productId,
          vendorId: item.vendorId,
          productName: item.productName,
          price: item.price,
          commission: item.commission,
          quantity: item.quantity,
        })),
      },
      },
      include: {
        items: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return order;
  }

  async completeOrder(orderId, paymentId = null, paymentMethod = 'manual', paymentGateway = 'manual') {
    const order = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'COMPLETED',
        paymentId,
        paymentMethod,
        paymentGateway,
        paidAt: new Date(),
      },
      include: {
        items: {
          include: { product: true },
        },
      },
    });

    // Generate download links
    for (const item of order.items) {
      await this.prisma.downloadLink.create({
        data: {
          orderItemId: item.id,
          token: uuidv4(),
          maxDownloads: (item.product.downloadLimit || 5) * item.quantity,
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        },
      });

      await this.prisma.product.update({
        where: { id: item.productId },
        data: { totalSales: { increment: item.quantity } },
      });
    }

    // Update coupon usage
    if (order.couponId) {
      await this.prisma.coupon.update({
        where: { id: order.couponId },
        data: { usedCount: { increment: 1 } },
      });
    }

    // Clear user's cart
    await this.prisma.cartItem.deleteMany({ where: { userId: order.userId } });

    // Send confirmation email async
    try {
      const fullOrder = await this.prisma.order.findUnique({
        where: { id: orderId },
        include: {
          items: { include: { downloadLinks: true } },
          user: { select: { id: true, name: true, email: true } },
        },
      });
      const downloadLinks = fullOrder.items.flatMap(i => i.downloadLinks);
      const mailData = orderConfirmationEmail(fullOrder.user, fullOrder, downloadLinks);
      await queueEmail(mailData);
    } catch (err) {
      logger.error('Failed to queue confirmation email', { error: err.message, orderId });
    }

    return order;
  }

  async cancelOrder(orderId) {
    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'CANCELLED' },
    });
  }

  async canRequestRefund(order) {
    const REFUND_DAYS = 30;
    if (order.status !== 'COMPLETED') return { allowed: false, reason: 'Order is not completed' };
    if (order.refundRequestedAt) return { allowed: false, reason: 'Refund already requested' };
    if (order.paidAt) {
      const daysSincePaid = (Date.now() - new Date(order.paidAt).getTime()) / (1000 * 60 * 60 * 24);
      if (daysSincePaid > REFUND_DAYS) return { allowed: false, reason: `Refund window of ${REFUND_DAYS} days has passed` };
    }
    return { allowed: true };
  }

  async requestRefund(orderId, userId, reason) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new AppError(404, 'Order not found');
    if (order.userId !== userId) throw new AppError(403, 'Not your order');

    const check = await this.canRequestRefund(order);
    if (!check.allowed) throw new AppError(400, check.reason);

    await this.prisma.downloadLink.updateMany({
      where: { orderItem: { orderId } },
      data: { isActive: false },
    });

    return this.prisma.order.update({
      where: { id: orderId },
      data: { refundReason: reason, refundRequestedAt: new Date() },
      select: { id: true, orderNumber: true, status: true, refundReason: true, refundRequestedAt: true },
    });
  }

  async approveRefund(orderId) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new AppError(404, 'Order not found');
    if (!order.refundRequestedAt) throw new AppError(400, 'No refund requested');

    await this.prisma.downloadLink.updateMany({
      where: { orderItem: { orderId } },
      data: { isActive: false },
    });

    for (const item of order.items) {
      await this.prisma.product.update({
        where: { id: item.productId },
        data: { totalSales: { decrement: item.quantity } },
      });
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'REFUNDED', refundReviewedAt: new Date() },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
  }

  async rejectRefund(orderId) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new AppError(404, 'Order not found');
    if (!order.refundRequestedAt) throw new AppError(400, 'No refund requested');

    return this.prisma.order.update({
      where: { id: orderId },
      data: { refundReviewedAt: new Date() },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
  }
}

module.exports = PurchaseService;
