const Service = require('../models/Service');
const Category = require('../models/Category');
const { ok, fail } = require('../utils/apiResponse');

// Strips fields customers should never see (provider identity, cost, internal flags).
function toPublicService(service) {
  return {
    id: service._id,
    category_id: service.category_id,
    name: service.name,
    description: service.description,
    service_type: service.service_type,
    rate: parseFloat(service.rate.toString()),
    min: service.min,
    max: service.max,
    refill: service.refill,
    cancel: service.cancel,
    dripfeed: service.dripfeed,
  };
}

async function listServices(req, res) {
  const { category, q } = req.query;
  const filter = { status: 'active' };
  if (category) filter.category_id = category;
  if (q) filter.name = { $regex: q, $options: 'i' };

  const services = await Service.find(filter).sort({ sort_order: 1, name: 1 });
  return ok(res, 'Services fetched', { services: services.map(toPublicService) });
}

async function getService(req, res) {
  const service = await Service.findOne({ _id: req.params.id, status: 'active' });
  if (!service) return fail(res, 'Service not found', 404);
  return ok(res, 'Service fetched', { service: toPublicService(service) });
}

async function listCategories(req, res) {
  const categories = await Category.find({ status: 'active' }).sort({ sort_order: 1, name: 1 });
  return ok(res, 'Categories fetched', { categories });
}

module.exports = { listServices, getService, listCategories, toPublicService };
