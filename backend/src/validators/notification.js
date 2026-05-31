const { z } = require('zod');

const markReadSchema = z.object({
  ids: z.array(z.number().int().positive()).optional(),
});

module.exports = { markReadSchema };
