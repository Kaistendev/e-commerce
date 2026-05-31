const ManualDriver = require('./ManualDriver');
const StripeDriver = require('./StripeDriver');
const MercadoPagoDriver = require('./MercadoPagoDriver');

const drivers = {
  manual: ManualDriver,
  stripe: StripeDriver,
  mercadopago: MercadoPagoDriver,
};

function getPaymentDriver(driverName = 'manual', config = {}) {
  const DriverClass = drivers[driverName];
  if (!DriverClass) {
    throw new Error(`Payment driver "${driverName}" not found`);
  }
  return new DriverClass(config);
}

async function getActiveDriver(prisma) {
  const gateway = await prisma.paymentGateway.findFirst({
    where: { isActive: true },
    orderBy: { position: 'asc' },
  });
  const driverName = gateway?.driver || 'manual';
  return getPaymentDriver(driverName, gateway?.config || {});
}

module.exports = { getPaymentDriver, getActiveDriver };
