const { z } = require('zod');

const addCartSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().positive().default(1),
});

const updateQuantitySchema = z.object({
  quantity: z.coerce.number().int().min(0).max(999),
});

const mergeCartSchema = z.object({
  sessionId: z.string().min(1),
});

module.exports = { addCartSchema, updateQuantitySchema, mergeCartSchema };
