const PaymentGateway = require('./PaymentGateway');

class ManualDriver extends PaymentGateway {
  get name() {
    return 'manual';
  }

  async charge(order) {
    return {
      success: true,
      paymentId: `manual-${order.orderNumber}`,
      message: 'Order registered as pending manual payment',
      instructions: 'Please transfer the total amount to the following bank account:\n' +
        'Bank: Example Bank\n' +
        'Account: 1234-5678-9012\n' +
        'Name: E-commerce Inc.\n' +
        'Reference: ' + order.orderNumber,
    };
  }

  async refund(order) {
    return {
      success: true,
      message: 'Manual refund processed for order ' + order.orderNumber,
    };
  }

  async processWebhook(payload) {
    return { success: true };
  }
}

module.exports = ManualDriver;
