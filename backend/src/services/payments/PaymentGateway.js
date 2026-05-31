class PaymentGateway {
  async charge(order) {
    throw new Error('Method not implemented');
  }

  async refund(order) {
    throw new Error('Method not implemented');
  }

  async processWebhook(payload, headers = {}) {
    throw new Error('Method not implemented');
  }

  get name() {
    throw new Error('Method not implemented');
  }
}

module.exports = PaymentGateway;
