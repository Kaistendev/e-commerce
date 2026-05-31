const { categorySchema, categoryUpdateSchema } = require('../validators/product');
const { slugify } = require('../utils/helpers');

async function index(req, res, next) {
  try {
    const categories = await req.prisma.category.findMany({
      where: { isActive: true },
      include: { _count: { select: { products: true } } },
      orderBy: { position: 'asc' },
    });
    res.json(categories);
  } catch (err) {
    next(err);
  }
}

async function store(req, res, next) {
  try {
    const data = categorySchema.parse(req.body);
    const category = await req.prisma.category.create({
      data: { ...data, slug: data.slug || slugify(data.name) },
    });
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const data = categoryUpdateSchema.parse(req.body);
    const category = await req.prisma.category.update({
      where: { id: parseInt(req.params.id) },
      data,
    });
    res.json(category);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await req.prisma.category.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { index, store, update, remove };
