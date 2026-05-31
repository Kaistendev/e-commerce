const { z } = require('zod');

const categorySchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  icon: z.string().max(50).optional(),
  position: z.coerce.number().int().optional(),
  isActive: z.preprocess((v) => v === undefined ? v : v === 'true' || v === true || v === 1, z.boolean().optional()),
});

const categoryUpdateSchema = categorySchema.partial();

const productTypeSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  icon: z.string().max(50).optional(),
  position: z.coerce.number().int().optional(),
  isActive: z.preprocess((v) => v === undefined ? v : v === 'true' || v === true || v === 1, z.boolean().optional()),
});

const productTypeUpdateSchema = productTypeSchema.partial();

const productSchema = z.object({
  name: z.string().min(2).max(255),
  description: z.string().optional(),
  price: z.coerce.number().positive(),
  productTypeId: z.coerce.number().int().positive(),
  categoryIds: z.array(z.coerce.number().int().positive()).optional(),
  downloadLimit: z.coerce.number().int().min(0).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
  featured: z.preprocess((v) => v === undefined ? v : v === 'true' || v === true || v === 1, z.boolean().optional()),
  previewType: z.string().optional(),
  currency: z.string().length(3).optional(),
});

const productUpdateSchema = productSchema.partial();

module.exports = { categorySchema, categoryUpdateSchema, productTypeSchema, productTypeUpdateSchema, productSchema, productUpdateSchema };
