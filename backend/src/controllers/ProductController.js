const { productSchema, productUpdateSchema } = require('../validators/product');
const cache = require('../services/cache');
const AppError = require('../utils/AppError');
const { getStorageDriver } = require('../services/storage');
const logger = require('../services/logger');

async function index(req, res, next) {
  try {
    const { category, type, vendor, search, minPrice, maxPrice, sort, page = 1 } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 12, 100);
    const cacheKey = `products:index:${JSON.stringify(req.query)}`;
    const isSimpleQuery = !category && !type && !vendor && !search && !minPrice && !maxPrice && page === '1';

    if (isSimpleQuery) {
      const cached = await cache.get(cacheKey);
      if (cached) return res.json(cached);
    }

    const where = { status: 'PUBLISHED', isActive: true };

    if (category) {
      where.categories = { some: { categoryId: parseInt(category) } };
    }
    if (type) {
      where.productType = { slug: type };
    }
    if (vendor) {
      where.vendor = { storeSlug: vendor };
    }
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
      ];
    }
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice);
      if (maxPrice) where.price.lte = parseFloat(maxPrice);
    }

    const orderBy = {};
    switch (sort) {
      case 'price_asc': orderBy.price = 'asc'; break;
      case 'price_desc': orderBy.price = 'desc'; break;
      case 'newest': orderBy.createdAt = 'desc'; break;
      case 'popular': orderBy.totalSales = 'desc'; break;
      default: orderBy.createdAt = 'desc';
    }

    const skip = (parseInt(page) - 1) * limit;
    const [products, total] = await Promise.all([
      req.prisma.product.findMany({
        where,
        include: {
          productType: { select: { id: true, name: true, slug: true, icon: true } },
          categories: { include: { category: { select: { id: true, name: true, slug: true } } } },
          vendor: { select: { id: true, storeName: true, storeSlug: true, storeLogo: true } },
        _count: { select: { reviews: true } },
        files: { select: { id: true, fileName: true, filePath: true, fileSize: true, sortOrder: true }, orderBy: { sortOrder: 'asc' } },
        },
        orderBy,
        skip,
        take: limit,
      }),
      req.prisma.product.count({ where }),
    ]);

    const response = {
      products: products.map(p => ({ ...p, price: Number(p.price) })),
      pagination: {
        page: parseInt(page),
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };

    if (isSimpleQuery) await cache.set(cacheKey, response, 300);
    res.json(response);
  } catch (err) {
    next(err);
  }
}

async function show(req, res, next) {
  try {
    const product = await req.prisma.product.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        productType: { select: { id: true, name: true, slug: true, icon: true } },
        categories: { include: { category: { select: { id: true, name: true, slug: true } } } },
        vendor: {
          select: {
            id: true, storeName: true, storeSlug: true, storeBio: true, storeLogo: true,
            vendorVerifiedAt: true,
            _count: { select: { products: { where: { status: 'PUBLISHED' } } } },
          },
        },
        reviews: {
          where: { approvedAt: { not: null } },
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        _count: { select: { reviews: true } },
      },
    });

    if (!product || product.status !== 'PUBLISHED') throw new AppError(404, 'Product not found');

    const avgResult = await req.prisma.review.aggregate({
      where: { productId: product.id, approvedAt: { not: null } },
      _avg: { rating: true },
    });

    res.json({ ...product, avgRating: avgResult._avg.rating || 0 });
  } catch (err) {
    next(err);
  }
}

async function store(req, res, next) {
  try {
    const data = productSchema.parse(req.body);
    if (req.userRole === 'VENDOR') {
      const vendor = await req.prisma.user.findUnique({ where: { id: req.userId } });
      if (!vendor.vendorVerifiedAt) throw new AppError(403, 'Vendor account not verified');
    }

    const { categoryIds, ...productData } = data;
    const product = await req.prisma.product.create({
      data: {
        ...productData,
        vendorId: req.userId,
        categories: categoryIds
          ? { create: categoryIds.map(id => ({ categoryId: id })) }
          : undefined,
      },
      include: {
        productType: true,
        categories: { include: { category: { select: { id: true, name: true, slug: true } } } },
        vendor: { select: { id: true, storeName: true, storeSlug: true } },
      },
    });

    await cache.delPattern('products:*');
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const data = productUpdateSchema.parse(req.body);
    const product = await req.prisma.product.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!product) throw new AppError(404, 'Product not found');
    if (req.userRole === 'VENDOR' && product.vendorId !== req.userId) throw new AppError(403, 'Not your product');

    const { categoryIds, ...productData } = data;
    const updated = await req.prisma.product.update({
      where: { id: product.id },
      data: {
        ...productData,
        ...(productData.status === 'PUBLISHED' ? { publishedAt: new Date() } : {}),
        categories: categoryIds
          ? { deleteMany: {}, create: categoryIds.map(id => ({ categoryId: id })) }
          : undefined,
      },
      include: {
        productType: { select: { id: true, name: true, slug: true } },
        categories: { include: { category: { select: { id: true, name: true, slug: true } } } },
      },
    });

    await cache.delPattern('products:*');
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const product = await req.prisma.product.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!product) throw new AppError(404, 'Product not found');
    if (req.userRole === 'VENDOR' && product.vendorId !== req.userId) throw new AppError(403, 'Not your product');

    await req.prisma.product.update({
      where: { id: product.id },
      data: { status: 'ARCHIVED', isActive: false },
    });

    await cache.delPattern('products:*');
    res.json({ message: 'Product archived' });
  } catch (err) {
    next(err);
  }
}

async function uploadFile(req, res, next) {
  try {
    const productId = parseInt(req.params.id);
    const product = await req.prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new AppError(404, 'Product not found');
    if (req.userRole === 'VENDOR' && product.vendorId !== req.userId) throw new AppError(403, 'Not your product');
    if (!req.file) throw new AppError(400, 'No file uploaded');

    const storage = getStorageDriver();
    const result = await storage.save(req.file);

    const updated = await req.prisma.product.update({
      where: { id: productId },
      data: {
        filePath: result.filePath,
        fileSize: result.fileSize,
        fileName: result.fileName,
      },
    });

    logger.info(`File uploaded for product ${productId}: ${result.filePath}`);
    res.json({ message: 'File uploaded', product: updated });
  } catch (err) {
    next(err);
  }
}

async function uploadPreview(req, res, next) {
  try {
    const productId = parseInt(req.params.id);
    const product = await req.prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new AppError(404, 'Product not found');
    if (req.userRole === 'VENDOR' && product.vendorId !== req.userId) throw new AppError(403, 'Not your product');
    if (!req.file) throw new AppError(400, 'No file uploaded');

    const storage = getStorageDriver();
    const result = await storage.save(req.file, 'previews');

    const updated = await req.prisma.product.update({
      where: { id: productId },
      data: {
        previewUrl: result.filePath,
        previewType: req.body.previewType || 'image',
      },
    });

    res.json({ message: 'Preview uploaded', product: updated });
  } catch (err) {
    next(err);
  }
}

async function featured(req, res, next) {
  try {
    const cached = await cache.get('products:featured');
    if (cached) return res.json(cached);

    const products = await req.prisma.product.findMany({
      where: { featured: true, status: 'PUBLISHED', isActive: true },
      include: {
        productType: { select: { name: true, slug: true, icon: true } },
        vendor: { select: { id: true, storeName: true, storeSlug: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    });
    const serialized = products.map(p => ({ ...p, price: Number(p.price) }));
    await cache.set('products:featured', serialized, 600);
    res.json(serialized);
  } catch (err) {
    next(err);
  }
}

async function byType(req, res, next) {
  try {
    const { type } = req.params;
    const { page = 1 } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 12, 100);
    const skip = (parseInt(page) - 1) * limit;

    const where = {
      productType: { slug: type },
      status: 'PUBLISHED',
      isActive: true,
    };

    const [products, total] = await Promise.all([
      req.prisma.product.findMany({
        where,
        include: {
          productType: { select: { name: true, slug: true, icon: true } },
          vendor: { select: { id: true, storeName: true, storeSlug: true } },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      req.prisma.product.count({ where }),
    ]);

    res.json({
      products,
      pagination: {
        page: parseInt(page),
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { index, show, store, update, remove, uploadFile, uploadPreview, featured, byType };
