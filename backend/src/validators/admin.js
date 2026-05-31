const { z } = require('zod');

const approveVendorSchema = z.object({
  commissionRate: z.coerce.number().min(0).max(100).optional(),
  storeSlug: z.string().optional(),
});

const updateCommissionSchema = z.object({
  commissionRate: z.coerce.number().min(0).max(100),
});

module.exports = { approveVendorSchema, updateCommissionSchema };
