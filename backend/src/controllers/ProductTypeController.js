const { productTypeSchema, productTypeUpdateSchema } = require('../validators/product');
const { slugify } = require('../utils/helpers');

async function index(req, res, next) {
  try {
    const types = await req.prisma.productType.findMany({
      where: { isActive: true },
      include: { _count: { select: { products: { where: { status: 'PUBLISHED', isActive: true } } } } },
      orderBy: { position: 'asc' },
    });
    res.json(types);
  } catch (err) {
    next(err);
  }
}

async function store(req, res, next) {
  try {
    const data = productTypeSchema.parse(req.body);
    const type = await req.prisma.productType.create({
      data: { ...data, slug: data.slug || slugify(data.name) },
    });
    res.status(201).json(type);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const data = productTypeUpdateSchema.parse(req.body);
    const type = await req.prisma.productType.update({
      where: { id: parseInt(req.params.id) },
      data,
    });
    res.json(type);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await req.prisma.productType.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ message: 'Product type deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { index, store, update, remove };
