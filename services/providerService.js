const axios = require('axios');
const ApiLog = require('../models/ApiLog');

/**
 * Generic SMM provider client. Most SMM panel providers (including SMMCheep-style
 * APIs) speak the same "action" based protocol over a single POST endpoint:
 *
 *   POST {api_url}
 *   body: { key, action, ...params }
 *
 * We normalize responses into a consistent shape regardless of which action
 * is unsupported by a given provider - callers should check `.supported`.
 */
class ProviderClient {
  constructor(provider) {
    this.provider = provider; // Mongoose Provider document
    this.apiUrl = provider.api_url;
    this.apiKey = provider.getDecryptedApiKey();
  }

  async _call(action, params = {}) {
    const body = { key: this.apiKey, action, ...params };
    let response;
    let success = true;
    let errorMessage = null;

    try {
      const { data } = await axios.post(this.apiUrl, body, { timeout: 20000 });
      response = data;
      if (data && data.error) {
        success = false;
        errorMessage = data.error;
      }
    } catch (err) {
      success = false;
      errorMessage = err.message;
      response = { error: err.message };
    }

    // Log every provider call for the admin API logs screen. Never log the raw api key.
    await ApiLog.create({
      provider_id: this.provider._id,
      direction: 'provider',
      action,
      request: { ...params },
      response,
      success,
      error_message: errorMessage,
    }).catch(() => {}); // logging must never break the main flow

    return { success, data: response, error: errorMessage };
  }

  async getServices() {
    return this._call('services');
  }

  async addOrder({ providerServiceId, link, quantity, runs, interval }) {
    const params = { service: providerServiceId, link, quantity };
    if (runs) params.runs = runs;
    if (interval) params.interval = interval;
    return this._call('add', params);
  }

  async getOrderStatus(providerOrderId) {
    return this._call('status', { order: providerOrderId });
  }

  async getMultipleOrderStatus(providerOrderIds) {
    return this._call('status', { orders: providerOrderIds.join(',') });
  }

  async cancelOrder(providerOrderId) {
    // Not every provider supports cancellation - caller should treat
    // an "unsupported" error as a no-op rather than a failure.
    return this._call('cancel', { order: providerOrderId });
  }

  async refillOrder(providerOrderId) {
    return this._call('refill', { order: providerOrderId });
  }

  async getBalance() {
    return this._call('balance');
  }
}

module.exports = { ProviderClient };
