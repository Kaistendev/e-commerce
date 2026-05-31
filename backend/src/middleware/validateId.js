const { z } = require('zod');

const idSchema = z.number().int().positive();

function validateId(paramName = 'id') {
  return (req, res, next) => {
    const parsed = z.string().regex(/^\d+$/).safeParse(req.params[paramName]);
    if (!parsed.success) {
      return res.status(400).json({ error: `Invalid ${paramName}: must be a positive integer` });
    }
    req.validated = req.validated || {};
    req.validated[paramName] = parseInt(parsed.data, 10);
    next();
  };
}

module.exports = { validateId, idSchema };