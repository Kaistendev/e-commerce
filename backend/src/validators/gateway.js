const { z } = require('zod');

const updateGatewaySchema = z.object({
  isActive: z.boolean().optional(),
  config: z.record(z.unknown()).optional(),
  position: z.number().int().min(0).optional(),
});

module.exports = { updateGatewaySchema };
