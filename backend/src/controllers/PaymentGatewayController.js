const { updateGatewaySchema } = require('../validators/gateway');

async function index(req, res, next) {
  try {
    const gateways = await req.prisma.paymentGateway.findMany({
      orderBy: { position: 'asc' },
    });
    res.json(gateways);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { isActive, config, position } = updateGatewaySchema.parse(req.body);
    const gateway = await req.prisma.paymentGateway.update({
      where: { id: parseInt(req.params.id) },
      data: { isActive, config, position },
    });

    if (isActive) {
      await req.prisma.paymentGateway.updateMany({
        where: { id: { not: gateway.id }, isActive: true },
        data: { isActive: false },
      });
    }

    res.json(gateway);
  } catch (err) {
    next(err);
  }
}

async function seed(req, res, next) {
  try {
    const gateways = [
      { name: 'Manual/Offline', driver: 'manual', isActive: true, position: 1 },
      { name: 'Stripe', driver: 'stripe', isActive: false, position: 2 },
      { name: 'Mercado Pago', driver: 'mercadopago', isActive: false, position: 3 },
    ];

    for (const gw of gateways) {
      await req.prisma.paymentGateway.upsert({
        where: { driver: gw.driver },
        update: { name: gw.name, position: gw.position },
        create: gw,
      });
    }

    res.json({ message: 'Payment gateways seeded' });
  } catch (err) {
    next(err);
  }
}

module.exports = { index, update, seed };
