const AppError = require('../utils/AppError');
const { getStorageDriver } = require('../services/storage');
const { reorderSchema } = require('../validators/productFile');

async function index(req, res, next) {
  try {
    const files = await req.prisma.productFile.findMany({
      where: { productId: parseInt(req.params.productId) },
      orderBy: { sortOrder: 'asc' },
    });
    res.json(files);
  } catch (err) {
    next(err);
  }
}

async function store(req, res, next) {
  try {
    const productId = parseInt(req.params.productId);
    const product = await req.prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new AppError(404, 'Product not found');
    if (req.userRole === 'VENDOR' && product.vendorId !== req.userId) throw new AppError(403, 'Not your product');
    if (!req.file) throw new AppError(400, 'No file uploaded');

    const storage = getStorageDriver();
    const result = await storage.save(req.file, `products/${productId}`);

    const productFile = await req.prisma.productFile.create({
      data: {
        productId,
        fileName: result.fileName,
        filePath: result.filePath,
        fileSize: result.fileSize,
        sortOrder: req.body.sortOrder || 0,
      },
    });

    res.status(201).json(productFile);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const file = await req.prisma.productFile.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { product: { select: { vendorId: true } } },
    });
    if (!file) throw new AppError(404, 'File not found');
    if (req.userRole === 'VENDOR' && file.product.vendorId !== req.userId) throw new AppError(403, 'Not your product');

    const storage = getStorageDriver();
    await storage.delete(file.filePath);
    await req.prisma.productFile.delete({ where: { id: file.id } });

    res.json({ message: 'File deleted' });
  } catch (err) {
    next(err);
  }
}

async function reorder(req, res, next) {
  try {
    const { files } = reorderSchema.parse(req.body);

    await Promise.all(files.map(f =>
      req.prisma.productFile.update({
        where: { id: f.id },
        data: { sortOrder: f.sortOrder },
      })
    ));

    res.json({ message: 'Files reordered' });
  } catch (err) {
    next(err);
  }
}

module.exports = { index, store, remove, reorder };