const { z } = require('zod');

const checkoutSchema = z.object({
  couponCode: z.string().optional(),
});

const confirmPaymentSchema = z.object({
  paymentId: z.string().optional(),
  paymentMethod: z.string().optional(),
  paymentGateway: z.string().optional(),
});

module.exports = { checkoutSchema, confirmPaymentSchema };
