const PaymentGateway = require('./PaymentGateway');

class StripeDriver extends PaymentGateway {
  get name() {
    return 'stripe';
  }

  constructor(config = {}) {
    super();
    this.secretKey = config.secretKey || process.env.STRIPE_SECRET_KEY;
    this.webhookSecret = config.webhookSecret || process.env.STRIPE_WEBHOOK_SECRET;
  }

  getStripe() {
    if (!this._stripe) {
      this._stripe = require('stripe')(this.secretKey);
    }
    return this._stripe;
  }

  async charge(order) {
    if (!this.secretKey) throw new Error('Stripe secret key not configured');
    const stripe = this.getStripe();
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(order.total * 100),
      currency: 'usd',
      metadata: { orderId: order.id, orderNumber: order.orderNumber },
    });
    return {
      success: true,
      paymentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret,
    };
  }

  async refund(order) {
    if (!this.secretKey) throw new Error('Stripe secret key not configured');
    const stripe = this.getStripe();
    const refund = await stripe.refunds.create({
      payment_intent: order.paymentId,
    });
    return { success: refund.status === 'succeeded', refundId: refund.id };
  }

  async processWebhook(payload, headers) {
    if (!this.webhookSecret) throw new Error('Stripe webhook secret not configured');
    const stripe = this.getStripe();
    const sig = headers['stripe-signature'];
    if (!sig) throw new Error('Missing stripe-signature header');
    const event = stripe.webhooks.constructEvent(payload, sig, this.webhookSecret);
    return { success: true, event: event.type, data: event.data.object };
  }
}

module.exports = StripeDriver;