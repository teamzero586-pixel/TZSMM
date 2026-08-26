const Provider = require('../../models/Provider');
const { ProviderClient } = require('../../services/providerService');
const { ok, fail } = require('../../utils/apiResponse');

async function listProviders(req, res) {
  const providers = await Provider.find({}).sort({ created_at: -1 });
  return ok(res, 'Providers fetched', { providers: providers.map((p) => p.toSafeJSON()) });
}

async function createProvider(req, res) {
  const { name, api_url: apiUrl, api_key: apiKey, currency, status } = req.body;
  if (!name || !apiUrl || !apiKey) return fail(res, 'Name, API URL and API key are required');

  const provider = await Provider.create({ name, api_url: apiUrl, api_key: apiKey, currency, status });
  return ok(res, 'Provider added', { provider: provider.toSafeJSON() }, 201);
}

async function updateProvider(req, res) {
  const provider = await Provider.findById(req.params.id).select('+api_key');
  if (!provider) return fail(res, 'Provider not found', 404);

  const { name, api_url: apiUrl, api_key: apiKey, currency, status } = req.body;
  if (name) provider.name = name;
  if (apiUrl) provider.api_url = apiUrl;
  if (apiKey) provider.api_key = apiKey; // re-encrypted on save via pre-save hook
  if (currency) provider.currency = currency;
  if (status) provider.status = status;

  await provider.save();
  return ok(res, 'Provider updated', { provider: provider.toSafeJSON() });
}

async function deleteProvider(req, res) {
  const provider = await Provider.findByIdAndDelete(req.params.id);
  if (!provider) return fail(res, 'Provider not found', 404);
  return ok(res, 'Provider deleted');
}

async function checkProviderBalance(req, res) {
  const provider = await Provider.findById(req.params.id).select('+api_key');
  if (!provider) return fail(res, 'Provider not found', 404);

  const client = new ProviderClient(provider);
  const result = await client.getBalance();
  if (!result.success) return fail(res, result.error || 'Failed to fetch balance', 502);

  return ok(res, 'Provider balance fetched', { balance: result.data });
}

module.exports = {
  listProviders,
  createProvider,
  updateProvider,
  deleteProvider,
  checkProviderBalance,
};
