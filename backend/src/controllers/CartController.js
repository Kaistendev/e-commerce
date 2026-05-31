const CartService = require('../services/CartService');
const AppError = require('../utils/AppError');
const { addCartSchema, updateQuantitySchema, mergeCartSchema } = require('../validators/cart');

function getSessionId(req) {
  const sessionId = req.headers['x-session-id'];
  if (sessionId) req.sessionId = sessionId;
  return sessionId;
}

async function index(req, res, next) {
  try {
    const sessionId = getSessionId(req);
    const cartService = new CartService(req.prisma);
    const cart = await cartService.getCart(sessionId, req.userId);
    res.json(cart);
  } catch (err) {
    next(err);
  }
}

async function add(req, res, next) {
  try {
    const sessionId = getSessionId(req);
    const { productId, quantity } = addCartSchema.parse(req.body);
    const cartService = new CartService(req.prisma);
    const item = await cartService.addItem(sessionId, req.userId, productId, quantity);
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
}

async function updateQuantity(req, res, next) {
  try {
    const sessionId = getSessionId(req);
    const { quantity } = updateQuantitySchema.parse(req.body);
    const cartService = new CartService(req.prisma);
    const item = await cartService.updateQuantity(sessionId, req.userId, parseInt(req.params.id), quantity);
    res.json(item);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const sessionId = getSessionId(req);
    const cartService = new CartService(req.prisma);
    const result = await cartService.removeItem(sessionId, req.userId, parseInt(req.params.id));
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function clear(req, res, next) {
  try {
    const sessionId = getSessionId(req);
    const cartService = new CartService(req.prisma);
    const result = await cartService.clearCart(sessionId, req.userId);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function merge(req, res, next) {
  try {
    const { sessionId } = mergeCartSchema.parse(req.body);

    const cartService = new CartService(req.prisma);
    const cart = await cartService.mergeGuestCart(sessionId, req.userId);
    res.json(cart);
  } catch (err) {
    next(err);
  }
}

module.exports = { index, add, updateQuantity, remove, clear, merge };
