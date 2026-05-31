const { z } = require('zod');

const reorderSchema = z.object({
  files: z.array(z.object({
    id: z.number().int().positive(),
    sortOrder: z.number().int().min(0),
  })),
});

module.exports = { reorderSchema };
