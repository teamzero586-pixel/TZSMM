const Service = require('../../models/Service');
const Provider = require('../../models/Provider');
const { ProviderClient } = require('../../services/providerService');
const { calculateCustomerRate } = require('../../utils/pricing');
const { ok, fail } = require('../../utils/apiResponse');

async function listServices(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 30, 200);
  const filter = {};
  if (req.query.category_id) filter.category_id = req.query.category_id;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) filter.name = { $regex: req.query.q, $options: 'i' };

  const [services, total] = await Promise.all([
    Service.find(filter)
      .populate('category_id', 'name')
      .populate('provider_id', 'name')
      .sort({ sort_order: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Service.countDocuments(filter),
  ]);

  return ok(res, 'Services fetched', {
    services: services.map((s) => s.toSafeJSON()),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function createService(req, res) {
  const body = req.body;
  if (!body.name || !body.category_id) return fail(res, 'Name and category are required');

  let rate = body.rate ? parseFloat(body.rate) : null;
  const providerCostRate = body.provider_cost_rate ? parseFloat(body.provider_cost_rate) : 0;
  let manualOverride = !!rate;

  if (!rate) {
    rate = await calculateCustomerRate(providerCostRate);
  }

  const service = await Service.create({
    ...body,
    rate,
    provider_cost_rate: providerCostRate,
    manual_price_override: manualOverride,
  });

  return ok(res, 'Service created', { service: service.toSafeJSON() }, 201);
}

async function updateService(req, res) {
  const service = await Service.findById(req.params.id);
  if (!service) return fail(res, 'Service not found', 404);

  const body = req.body;
  Object.assign(service, body);

  if (body.rate) {
    service.rate = parseFloat(body.rate);
    service.manual_price_override = true;
  } else if (body.provider_cost_rate && !service.manual_price_override) {
    // Recalculate automatically if admin hasn't manually overridden pricing.
    service.provider_cost_rate = parseFloat(body.provider_cost_rate);
    service.rate = await calculateCustomerRate(service.provider_cost_rate);
  }

  await service.save();
  return ok(res, 'Service updated', { service: service.toSafeJSON() });
}

async function deleteService(req, res) {
  const service = await Service.findByIdAndDelete(req.params.id);
  if (!service) return fail(res, 'Service not found', 404);
  return ok(res, 'Service deleted');
}

/**
 * Pulls the full catalog from a provider, and creates/updates local Service
 * records with automatically-calculated PKR pricing. Does not touch services
 * that have manual_price_override set to true.
 */
async function syncProviderServices(req, res) {
  const provider = await Provider.findById(req.params.providerId).select('+api_key');
  if (!provider) return fail(res, 'Provider not found', 404);

  const client = new ProviderClient(provider);
  const result = await client.getServices();
  if (!result.success || !Array.isArray(result.data)) {
    return fail(res, result.error || 'Failed to fetch provider services', 502);
  }

  let created = 0;
  let updated = 0;

  for (const item of result.data) {
    const providerCostRate = parseFloat(item.rate) || 0;
    const existing = await Service.findOne({
      provider_id: provider._id,
      provider_service_id: String(item.service),
    });

    if (existing) {
      existing.provider_cost_rate = providerCostRate;
      if (!existing.manual_price_override) {
        existing.rate = await calculateCustomerRate(providerCostRate);
      }
      existing.min = item.min || existing.min;
      existing.max = item.max || existing.max;
      await existing.save();
      updated += 1;
    } else {
      const rate = await calculateCustomerRate(providerCostRate);
      await Service.create({
        provider_id: provider._id,
        provider_service_id: String(item.service),
        category_id: req.body.default_category_id, // admin must map a default category
        name: item.name || `Service ${item.service}`,
        service_type: 'other',
        provider_cost_rate: providerCostRate,
        rate,
        min: item.min || 10,
        max: item.max || 100000,
        refill: !!item.refill,
        cancel: !!item.cancel,
        dripfeed: !!item.dripfeed,
        status: 'inactive', // admin reviews and activates manually
      });
      created += 1;
    }
  }

  return ok(res, `Sync complete: ${created} created, ${updated} updated`, { created, updated });
}

module.exports = { listServices, createService, updateService, deleteService, syncProviderServices };
