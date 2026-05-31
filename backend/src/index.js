const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { PrismaClient } = require('@prisma/client');
const config = require('./config');
const errorHandler = require('./middleware/errorHandler');
const logger = require('./services/logger');

const prisma = new PrismaClient();
const app = express();

app.use(helmet());
app.use(cors({
  origin: config.frontendUrl,
  credentials: true,
}));
app.use('/api/orders/webhook', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

app.use((req, res, next) => {
  const sessionId = req.headers['x-session-id'];
  if (sessionId) req.sessionId = sessionId;
  next();
});

app.use('/uploads', express.static('uploads'));

app.use((req, res, next) => {
  req.prisma = prisma;
  req.config = config;
  next();
});

const authRoutes = require('./routes/auth');
const categoryRoutes = require('./routes/categories');
const productTypeRoutes = require('./routes/productTypes');
const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const downloadRoutes = require('./routes/downloads');
const reviewRoutes = require('./routes/reviews');
const couponRoutes = require('./routes/coupons');
const payoutRoutes = require('./routes/payouts');
const notificationRoutes = require('./routes/notifications');
const paymentGatewayRoutes = require('./routes/paymentGateways');
const vendorRoutes = require('./routes/vendors');
const adminRoutes = require('./routes/admin');
const productFileRoutes = require('./routes/productFiles');

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/product-types', productTypeRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/downloads', downloadRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/payouts', payoutRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/payment-gateways', paymentGatewayRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/product-files', productFileRoutes);

app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: 'error', database: 'disconnected', error: err.message });
  }
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    const [products, categories, productTypes, vendors] = await Promise.all([
      prisma.product.findMany({ where: { status: 'PUBLISHED' }, select: { id: true, updatedAt: true } }),
      prisma.category.findMany({ select: { slug: true } }),
      prisma.productType.findMany({ select: { slug: true } }),
      prisma.user.findMany({ where: { role: 'VENDOR', storeSlug: { not: null } }, select: { storeSlug: true } }),
    ]);

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const urls = [
      { loc: baseUrl, priority: 1.0 },
      { loc: `${baseUrl}/catalog`, priority: 0.9 },
      ...productTypes.map((t) => ({ loc: `${baseUrl}/type/${t.slug}`, priority: 0.7 })),
      ...vendors.map((v) => ({ loc: `${baseUrl}/stores/${v.storeSlug}`, priority: 0.6 })),
      ...products.map((p) => ({ loc: `${baseUrl}/catalog/${p.id}`, priority: 0.8, lastmod: p.updatedAt })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>
    <loc>${u.loc}</loc>
    ${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString().slice(0, 10)}</lastmod>` : ''}
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>`;
    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (err) {
    logger.error('Sitemap generation error', { error: err.message });
    res.status(500).send('Error generating sitemap');
  }
});

app.use(errorHandler);

app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

if (require.main === module) {
  app.listen(config.port, () => {
    logger.info(`Server running on port ${config.port}`);
  });
}

module.exports = app;
