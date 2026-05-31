const bcrypt = require('bcryptjs');
const { registerSchema, loginSchema, updateProfileSchema, requestVendorSchema } = require('../validators/auth');
const { generateToken } = require('../utils/helpers');
const CartService = require('../services/CartService');
const AppError = require('../utils/AppError');

async function register(req, res, next) {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await req.prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new AppError(409, 'Email already registered');

    const hashedPassword = await bcrypt.hash(data.password, 12);
    const user = await req.prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: hashedPassword,
        role: data.role,
      },
    });

    const token = generateToken(user);

    if (req.sessionId) {
      const cartService = new CartService(req.prisma);
      await cartService.mergeGuestCart(req.sessionId, user.id);
    }

    res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const data = loginSchema.parse(req.body);
    const user = await req.prisma.user.findUnique({ where: { email: data.email } });
    if (!user) throw new AppError(401, 'Invalid credentials');

    const valid = await bcrypt.compare(data.password, user.password);
    if (!valid) throw new AppError(401, 'Invalid credentials');

    const token = generateToken(user);

    if (req.sessionId) {
      const cartService = new CartService(req.prisma);
      await cartService.mergeGuestCart(req.sessionId, user.id);
    }

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    const user = await req.prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true, name: true, email: true, role: true,
        storeName: true, storeSlug: true, storeBio: true, storeLogo: true,
        vendorVerifiedAt: true, commissionRate: true,
        createdAt: true,
      },
    });
    if (!user) throw new AppError(404, 'User not found');
    res.json(user);
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const data = updateProfileSchema.parse(req.body);
    const user = await req.prisma.user.update({
      where: { id: req.userId },
      data,
      select: {
        id: true, name: true, email: true, role: true,
        storeName: true, storeSlug: true, storeBio: true, storeLogo: true,
      },
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
}

async function requestVendor(req, res, next) {
  try {
    const data = requestVendorSchema.parse(req.body);
    const existing = await req.prisma.user.findUnique({ where: { id: req.userId } });
    if (existing.role === 'VENDOR') throw new AppError(400, 'Already a vendor');

    const user = await req.prisma.user.update({
      where: { id: req.userId },
      data: {
        role: 'VENDOR',
        storeName: data.storeName || `${existing.name}'s Store`,
        storeBio: data.storeBio || '',
        vendorVerifiedAt: null,
      },
    });

    res.json({ message: 'Vendor request submitted. Awaiting admin approval.', user });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, me, updateProfile, requestVendor };
