const { z } = require('zod');

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

const couponSchema = z.object({
  code: z.string().min(3).max(50),
  type: z.enum(['PERCENTAGE', 'FIXED']),
  value: z.coerce.number().positive(),
  minAmount: z.coerce.number().min(0).optional(),
  maxUses: z.coerce.number().int().min(0).optional(),
  expiresAt: z.string().datetime().optional(),
});

const applyCouponSchema = z.object({
  code: z.string().min(1),
  subtotal: z.coerce.number().positive(),
});

const payoutSchema = z.object({
  vendorId: z.coerce.number().int().positive(),
  periodStart: z.string(),
  periodEnd: z.string(),
});

const updateStoreSchema = z.object({
  storeName: z.string().min(2).max(100).optional(),
  storeBio: z.string().max(500).optional(),
});

module.exports = { reviewSchema, couponSchema, applyCouponSchema, payoutSchema, updateStoreSchema };
