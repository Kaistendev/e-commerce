const AppError = require('../utils/AppError');
const { approveVendorSchema, updateCommissionSchema } = require('../validators/admin');

async function dashboard(req, res, next) {
  try {
    const [totalUsers, totalVendors, totalProducts, totalOrders, totalRevenue, recentOrders] = await Promise.all([
      req.prisma.user.count(),
      req.prisma.user.count({ where: { role: 'VENDOR' } }),
      req.prisma.product.count(),
      req.prisma.order.count(),
      req.prisma.order.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { total: true },
      }),
      req.prisma.order.findMany({
        where: { status: 'COMPLETED' },
        select: { total: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);

    const revenueByDay = Object.entries(
      recentOrders.reduce((acc, order) => {
        const day = order.createdAt.toISOString().slice(0, 10);
        acc[day] = (acc[day] || 0) + Number(order.total);
        return acc;
      }, {})
    ).map(([date, revenue]) => ({ date, revenue })).sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      totalUsers,
      totalVendors,
      totalProducts,
      totalOrders,
      totalRevenue: totalRevenue._sum.total || 0,
      revenueByDay,
    });
  } catch (err) {
    next(err);
  }
}

async function users(req, res, next) {
  try {
    const { page = 1, role } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const skip = (parseInt(page) - 1) * limit;
    const where = {};
    if (role) where.role = role;

    const [users, total] = await Promise.all([
      req.prisma.user.findMany({
        where,
        select: {
          id: true, name: true, email: true, role: true,
          storeName: true, storeSlug: true, vendorVerifiedAt: true,
          commissionRate: true, createdAt: true,
          _count: { select: { products: true, orders: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      req.prisma.user.count({ where }),
    ]);

    res.json({
      users,
      pagination: { page: parseInt(page), limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

async function approveVendor(req, res, next) {
  try {
    const data = approveVendorSchema.parse(req.body);
    const user = await req.prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: {
        vendorVerifiedAt: new Date(),
        role: 'VENDOR',
        commissionRate: data.commissionRate || 10,
        storeSlug: data.storeSlug || undefined,
      },
      select: { id: true, name: true, email: true, storeName: true, vendorVerifiedAt: true, commissionRate: true },
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
}

async function updateVendorCommission(req, res, next) {
  try {
    const data = updateCommissionSchema.parse(req.body);
    const user = await req.prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: { commissionRate: data.commissionRate },
      select: { id: true, name: true, storeName: true, commissionRate: true },
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
}

async function orders(req, res, next) {
  try {
    const { page = 1, status } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const skip = (parseInt(page) - 1) * limit;
    const where = {};
    if (status) where.status = status;

    const orderBy = status === 'COMPLETED' && !req.query.status
      ? [{ refundRequestedAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }]
      : { createdAt: 'desc' };

    const [orders, total] = await Promise.all([
      req.prisma.order.findMany({
        where,
        select: {
          id: true, orderNumber: true, total: true, status: true,
          paymentMethod: true, paidAt: true, createdAt: true,
          refundReason: true, refundRequestedAt: true, refundReviewedAt: true,
          user: { select: { id: true, name: true, email: true } },
          items: { select: { id: true, price: true, commission: true, productName: true, quantity: true, vendor: { select: { id: true, storeName: true } } } },
        },
        orderBy,
        skip,
        take: limit,
      }),
      req.prisma.order.count({ where }),
    ]);

    res.json({
      orders,
      pagination: { page: parseInt(page), limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

async function markOrderPaid(req, res, next) {
  try {
    const order = await req.prisma.order.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'COMPLETED', paidAt: new Date(), paymentMethod: 'manual', paymentGateway: 'manual' },
      select: { id: true, orderNumber: true, status: true, paidAt: true },
    });
    res.json(order);
  } catch (err) {
    next(err);
  }
}

const PurchaseService = require('../services/PurchaseService');
const { queueEmail } = require('../services/queue');
const { refundApprovedEmail, refundRejectedEmail } = require('../services/email');

async function approveRefund(req, res, next) {
  try {
    const ps = new PurchaseService(req.prisma);
    const order = await ps.approveRefund(parseInt(req.params.id));
    try {
      await queueEmail(refundApprovedEmail(order.user, order));
    } catch (_) {}
    res.json(order);
  } catch (err) {
    next(err);
  }
}

async function rejectRefund(req, res, next) {
  try {
    const ps = new PurchaseService(req.prisma);
    const order = await ps.rejectRefund(parseInt(req.params.id));
    try {
      await queueEmail(refundRejectedEmail(order.user, order));
    } catch (_) {}
    res.json(order);
  } catch (err) {
    next(err);
  }
}

module.exports = { dashboard, users, approveVendor, updateVendorCommission, orders, markOrderPaid, approveRefund, rejectRefund };
