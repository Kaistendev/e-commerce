const AppError = require('../utils/AppError');

class CartService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async getCart(sessionId, userId) {
    const where = userId ? { userId } : { sessionId };
    const items = await this.prisma.cartItem.findMany({
      where,
      include: {
        product: {
          include: {
            productType: true,
            vendor: { select: { id: true, storeName: true, storeSlug: true, commissionRate: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    const total = items.reduce((sum, item) => {
      return sum + Number(item.product.price) * item.quantity;
    }, 0);
    return { items, total, count: items.length };
  }

  async addItem(sessionId, userId, productId, quantity = 1) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product || product.status !== 'PUBLISHED' || !product.isActive) {
      throw new AppError(404, 'Product not available');
    }

    const existing = userId
      ? await this.prisma.cartItem.findFirst({ where: { userId, productId } })
      : await this.prisma.cartItem.findFirst({ where: { sessionId, productId } });

    if (existing) {
      return this.prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + quantity },
        include: { product: true },
      });
    }

    const data = userId
      ? { userId, productId, quantity }
      : { sessionId, productId, quantity };

    return this.prisma.cartItem.create({
      data,
      include: { product: true },
    });
  }

  async updateQuantity(sessionId, userId, itemId, quantity) {
    const where = userId
      ? { id: itemId, userId }
      : { id: itemId, sessionId };

    const item = await this.prisma.cartItem.findFirst({ where });
    if (!item) {
      throw new AppError(404, 'Cart item not found');
    }

    if (quantity <= 0) {
      return this.removeItem(sessionId, userId, itemId);
    }

    return this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
      include: { product: true },
    });
  }

  async removeItem(sessionId, userId, itemId) {
    const where = userId
      ? { id: itemId, userId }
      : { id: itemId, sessionId };

    const item = await this.prisma.cartItem.findFirst({ where });
    if (!item) {
      throw new AppError(404, 'Cart item not found');
    }

    await this.prisma.cartItem.delete({ where: { id: itemId } });
    return { message: 'Item removed from cart' };
  }

  async clearCart(sessionId, userId) {
    const where = userId ? { userId } : { sessionId };
    await this.prisma.cartItem.deleteMany({ where });
    return { message: 'Cart cleared' };
  }

  async mergeGuestCart(sessionId, userId) {
    const guestItems = await this.prisma.cartItem.findMany({
      where: { sessionId },
    });

    for (const guestItem of guestItems) {
      const existing = await this.prisma.cartItem.findFirst({
        where: { userId, productId: guestItem.productId },
      });

      if (existing) {
        await this.prisma.cartItem.update({
          where: { id: existing.id },
          data: { quantity: existing.quantity + guestItem.quantity },
        });
      } else {
        await this.prisma.cartItem.create({
          data: {
            userId,
            productId: guestItem.productId,
            quantity: guestItem.quantity,
          },
        });
      }
    }

    await this.prisma.cartItem.deleteMany({ where: { sessionId } });
    return this.getCart(null, userId);
  }
}

module.exports = CartService;
