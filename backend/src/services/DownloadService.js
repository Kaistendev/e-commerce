const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const AppError = require('../utils/AppError');
const { getStorageDriver } = require('./storage');

class DownloadService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async validateToken(token) {
    const link = await this.prisma.downloadLink.findUnique({
      where: { token },
      include: {
        orderItem: {
          include: { product: true },
        },
      },
    });

    if (!link) throw new AppError(404, 'Download link not found');
    if (!link.isActive) throw new AppError(410, 'Download link is inactive');
    if (link.expiresAt && new Date(link.expiresAt) < new Date()) throw new AppError(410, 'Download link has expired');
    if (link.downloadCount >= link.maxDownloads) throw new AppError(429, 'Download limit reached');

    return link;
  }

  async processDownload(token) {
    const link = await this.validateToken(token);
    const product = link.orderItem.product;

    if (!product.filePath) throw new AppError(404, 'Product file not found');

    const storage = getStorageDriver();
    const filePath = storage.getLocalPath(product.filePath);
    if (!fs.existsSync(filePath)) throw new AppError(404, 'File not found on server');

    await this.prisma.downloadLink.update({
      where: { id: link.id },
      data: { downloadCount: { increment: 1 } },
    });

    const fileName = product.fileName || `download-${product.id}`;
    return { filePath, fileName };
  }

  async getUserDownloads(userId) {
    const orderItems = await this.prisma.orderItem.findMany({
      where: {
        order: { userId, status: 'COMPLETED' },
      },
      include: {
        product: {
          include: { productType: true },
        },
        downloadLinks: {
          select: {
            id: true,
            token: true,
            downloadCount: true,
            maxDownloads: true,
            expiresAt: true,
            isActive: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return orderItems.map(item => ({
      orderItemId: item.id,
      productId: item.product.id,
      productName: item.productName,
      productType: item.product.productType,
      price: item.price,
      purchasedAt: item.createdAt,
      downloadLinks: item.downloadLinks,
    }));
  }

  async regenerateToken(orderItemId) {
    const item = await this.prisma.orderItem.findUnique({
      where: { id: orderItemId },
      include: { downloadLinks: true },
    });

    if (!item) throw new AppError(404, 'Order item not found');

    await this.prisma.downloadLink.updateMany({
      where: { orderItemId },
      data: { isActive: false },
    });

    return this.prisma.downloadLink.create({
      data: {
        orderItemId,
        token: uuidv4(),
        maxDownloads: 5,
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
    });
  }
}

module.exports = DownloadService;
