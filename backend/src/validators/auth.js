const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  role: z.enum(['CUSTOMER', 'VENDOR']).optional().default('CUSTOMER'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  storeName: z.string().min(2).max(100).optional(),
  storeBio: z.string().max(500).optional(),
});

const requestVendorSchema = z.object({
  storeName: z.string().min(2).max(100).optional(),
  storeBio: z.string().max(500).optional(),
});

module.exports = { registerSchema, loginSchema, updateProfileSchema, requestVendorSchema };
