const { updateStoreSchema } = require('../validators/shop');
const { slugify } = require('../utils/helpers');
const AppError = require('../utils/AppError');
const { getStorageDriver } = require('../services/storage');

async function show(req, res, next) {
  try {
    const vendor = await req.prisma.user.findFirst({
      where: { storeSlug: req.params.slug, role: 'VENDOR', vendorVerifiedAt: { not: null } },
      select: {
        id: true, storeName: true, storeSlug: true, storeBio: true, storeLogo: true,
        createdAt: true,
      },
    });
    if (!vendor) throw new AppError(404, 'Store not found');

    const products = await req.prisma.product.findMany({
      where: { vendorId: vendor.id, status: 'PUBLISHED', isActive: true },
      include: {
        productType: { select: { name: true, slug: true, icon: true } },
        _count: { select: { reviews: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ vendor, products });
  } catch (err) {
    next(err);
  }
}

async function vendorProducts(req, res, next) {
  try {
    const { page = 1 } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const skip = (parseInt(page) - 1) * limit;
    const where = { vendorId: req.userId };

    const [products, total] = await Promise.all([
      req.prisma.product.findMany({
        where,
        include: {
          productType: { select: { id: true, name: true, slug: true } },
          categories: { include: { category: { select: { id: true, name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      req.prisma.product.count({ where }),
    ]);

    res.json({
      products,
      pagination: {
        page: parseInt(page), limit, total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function vendorSales(req, res, next) {
  try {
    const { period = 'month' } = req.query;
    const now = new Date();
    let startDate;

    switch (period) {
      case 'day': startDate = new Date(now.setDate(now.getDate() - 1)); break;
      case 'week': startDate = new Date(now.setDate(now.getDate() - 7)); break;
      case 'year': startDate = new Date(now.setFullYear(now.getFullYear() - 1)); break;
      default: startDate = new Date(now.setMonth(now.getMonth() - 1));
    }

    const orders = await req.prisma.orderItem.findMany({
      where: {
        vendorId: req.userId,
        order: { status: 'COMPLETED', createdAt: { gte: startDate } },
      },
      include: { order: { select: { createdAt: true, orderNumber: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const totalSales = orders.reduce((sum, item) => sum + Number(item.price), 0);
    const totalCommission = orders.reduce((sum, item) => sum + Number(item.commission), 0);

    const salesByDay = Object.entries(
      orders.reduce((acc, item) => {
        const day = item.createdAt.toISOString().slice(0, 10);
        acc[day] = (acc[day] || 0) + Number(item.price);
        return acc;
      }, {})
    ).map(([date, sales]) => ({ date, sales })).sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      totalSales,
      totalCommission,
      totalOrders: orders.length,
      period,
      salesByDay,
      orders,
    });
  } catch (err) {
    next(err);
  }
}

async function updateStore(req, res, next) {
  try {
    const data = updateStoreSchema.parse(req.body);
    const user = await req.prisma.user.update({
      where: { id: req.userId },
      data: {
        storeName: data.storeName || undefined,
        storeSlug: data.storeName ? slugify(data.storeName) : undefined,
        storeBio: data.storeBio !== undefined ? data.storeBio : undefined,
      },
      select: {
        id: true, name: true, storeName: true, storeSlug: true,
        storeBio: true, storeLogo: true,
      },
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
}

async function uploadLogo(req, res, next) {
  try {
    if (!req.file) throw new AppError(400, 'No file uploaded');
    const storage = getStorageDriver();
    const result = await storage.save(req.file, 'logos');
    const user = await req.prisma.user.update({
      where: { id: req.userId },
      data: { storeLogo: result.filePath },
      select: { id: true, storeName: true, storeLogo: true },
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
}

module.exports = { show, vendorProducts, vendorSales, updateStore, uploadLogo };
