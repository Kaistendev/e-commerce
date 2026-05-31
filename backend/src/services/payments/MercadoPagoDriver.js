const crypto = require('crypto');
const PaymentGateway = require('./PaymentGateway');

class MercadoPagoDriver extends PaymentGateway {
  get name() {
    return 'mercadopago';
  }

  constructor(config = {}) {
    super();
    this.accessToken = config.accessToken || process.env.MERCADOPAGO_ACCESS_TOKEN;
    this.webhookSecret = config.webhookSecret || process.env.MERCADOPAGO_WEBHOOK_SECRET;
  }

  async getClient() {
    if (!this._client) {
      const { MercadoPagoConfig } = require('mercadopago');
      this._client = new MercadoPagoConfig({ accessToken: this.accessToken });
    }
    return this._client;
  }

  async charge(order) {
    if (!this.accessToken) throw new Error('MercadoPago access token not configured');
    const { Preference } = require('mercadopago');
    const client = await this.getClient();
    const preference = await new Preference(client).create({
      body: {
        items: [{
          title: `Order ${order.orderNumber}`,
          quantity: 1,
          unit_price: Number(order.total),
          currency_id: 'USD',
        }],
        external_reference: order.orderNumber,
        back_urls: {
          success: `${process.env.FRONTEND_URL}/orders/${order.id}/success`,
          failure: `${process.env.FRONTEND_URL}/orders/${order.id}/failure`,
        },
        auto_return: 'approved',
      },
    });
    return {
      success: true,
      paymentId: preference.id,
      initPoint: preference.init_point,
      sandboxInitPoint: preference.sandbox_init_point,
    };
  }

  async refund(order) {
    return { success: false, message: 'MercadoPago refund not yet implemented' };
  }

  async processWebhook(payload, headers) {
    if (!this.webhookSecret) throw new Error('MercadoPago webhook secret not configured');
    const xSignature = headers['x-signature'];
    const xRequestId = headers['x-request-id'];
    if (!xSignature || !xRequestId) throw new Error('Missing MercadoPago signature headers');

    const pairs = xSignature.split(',').reduce((acc, part) => {
      const [k, v] = part.trim().split('=');
      acc[k] = v;
      return acc;
    }, {});

    const ts = pairs['ts'];
    const hash = pairs['v1'];
    if (!ts || !hash) throw new Error('Invalid x-signature format');

    const dataId = payload.data?.id ? `id:${payload.data.id};` : '';
    const manifest = `${dataId}request-id:${xRequestId};ts:${ts}`;
    const expectedHash = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(manifest)
      .digest('hex');

    if (hash !== expectedHash) throw new Error('Invalid MercadoPago webhook signature');

    return { success: true, event: payload.type, data: payload.data };
  }
}

module.exports = MercadoPagoDriver;