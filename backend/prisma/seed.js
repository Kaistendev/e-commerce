const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  // Admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@ecommerce.com' },
    update: {},
    create: {
      name: 'Admin',
      email: 'admin@ecommerce.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  });
  console.log('Admin created:', admin.email);

  // Vendor user
  const vendorPassword = await bcrypt.hash('vendor123', 12);
  const vendor = await prisma.user.upsert({
    where: { email: 'vendor@ecommerce.com' },
    update: {},
    create: {
      name: 'Vendor Demo',
      email: 'vendor@ecommerce.com',
      password: vendorPassword,
      role: 'VENDOR',
      storeName: 'Demo Store',
      storeSlug: 'demo-store',
      storeBio: 'Your favorite digital products store',
      vendorVerifiedAt: new Date(),
      commissionRate: 10,
    },
  });
  console.log('Vendor created:', vendor.email);

  // Customer user
  const customerPassword = await bcrypt.hash('customer123', 12);
  const customer = await prisma.user.upsert({
    where: { email: 'customer@ecommerce.com' },
    update: {},
    create: {
      name: 'Customer Demo',
      email: 'customer@ecommerce.com',
      password: customerPassword,
      role: 'CUSTOMER',
    },
  });
  console.log('Customer created:', customer.email);

  // Product types
  const types = [
    { name: 'PDF', slug: 'pdf', icon: 'file-pdf', position: 1 },
    { name: 'Video', slug: 'video', icon: 'video', position: 2 },
    { name: 'Course', slug: 'course', icon: 'graduation-cap', position: 3 },
    { name: 'Audio', slug: 'audio', icon: 'headphones', position: 4 },
    { name: 'Software', slug: 'software', icon: 'code', position: 5 },
    { name: 'License', slug: 'license', icon: 'key', position: 6 },
    { name: 'Ebook', slug: 'ebook', icon: 'book', position: 7 },
    { name: 'Template', slug: 'template', icon: 'paint-brush', position: 8 },
  ];

  for (const type of types) {
    await prisma.productType.upsert({
      where: { slug: type.slug },
      update: {},
      create: type,
    });
  }
  console.log('Product types seeded');

  // Categories
  const categories = [
    { name: 'Development', slug: 'development', description: 'Software development resources', position: 1 },
    { name: 'Design', slug: 'design', description: 'Design assets and templates', position: 2 },
    { name: 'Business', slug: 'business', description: 'Business and entrepreneurship', position: 3 },
    { name: 'Marketing', slug: 'marketing', description: 'Marketing resources', position: 4 },
    { name: 'Music', slug: 'music', description: 'Music and audio production', position: 5 },
    { name: 'Education', slug: 'education', description: 'Educational content', position: 6 },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }
  console.log('Categories seeded');

  // Payment gateways
  const gateways = [
    { name: 'Manual/Offline', driver: 'manual', isActive: true, position: 1, config: {} },
    { name: 'Stripe', driver: 'stripe', isActive: false, position: 2, config: {} },
    { name: 'Mercado Pago', driver: 'mercadopago', isActive: false, position: 3, config: {} },
  ];

  for (const gw of gateways) {
    await prisma.paymentGateway.upsert({
      where: { driver: gw.driver },
      update: {},
      create: gw,
    });
  }
  console.log('Payment gateways seeded');

  // Sample products
  const pdfType = await prisma.productType.findUnique({ where: { slug: 'pdf' } });
  const ebookType = await prisma.productType.findUnique({ where: { slug: 'ebook' } });
  const templateType = await prisma.productType.findUnique({ where: { slug: 'template' } });
  const devCategory = await prisma.category.findUnique({ where: { slug: 'development' } });
  const designCategory = await prisma.category.findUnique({ where: { slug: 'design' } });

  const products = [
    {
      name: 'Complete React Guide 2026',
      description: 'Comprehensive PDF guide covering React 19, hooks, patterns, and best practices.',
      price: 29.99,
      productTypeId: pdfType.id,
      vendorId: vendor.id,
      status: 'PUBLISHED',
      featured: true,
      categoryIds: [devCategory.id],
    },
    {
      name: 'Laravel 13 Mastery',
      description: 'Deep dive into Laravel 13, from basics to advanced topics.',
      price: 39.99,
      productTypeId: ebookType.id,
      vendorId: vendor.id,
      status: 'PUBLISHED',
      featured: true,
      categoryIds: [devCategory.id],
    },
    {
      name: 'Modern Dashboard UI Kit',
      description: 'Responsive admin dashboard template built with Tailwind CSS.',
      price: 49.99,
      productTypeId: templateType.id,
      vendorId: vendor.id,
      status: 'PUBLISHED',
      featured: true,
      categoryIds: [devCategory.id, designCategory.id],
    },
  ];

  for (const product of products) {
    const { categoryIds, ...productData } = product;
    const existing = await prisma.product.findFirst({
      where: { name: product.name, vendorId: vendor.id },
    });
    if (!existing) {
      await prisma.product.create({
        data: {
          ...productData,
          publishedAt: new Date(),
          categories: {
            create: categoryIds.map(catId => ({ categoryId: catId })),
          },
        },
      });
    }
  }
  console.log('Sample products created');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
