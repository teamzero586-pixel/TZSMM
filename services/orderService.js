const mongoose = require('mongoose');
const User = require('../models/User');
const Service = require('../models/Service');
const Provider = require('../models/Provider');
const Order = require('../models/Order');
const Transaction = require('../models/Transaction');
const { ProviderClient } = require('./providerService');
const { toMoney } = require('../utils/pricing');

class OrderError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/**
 * Places an order end to end:
 *  1. Validate service + link + quantity + min/max
 *  2. Calculate charge
 *  3. Atomically check balance and deduct it (no negative balances, no double spend)
 *  4. Create the order + a matching transaction record
 *  5. Dispatch to the provider (best-effort - order stays valid even if provider call fails,
 *     but is flagged with an error so admin/cron can retry or refund)
 */
async function placeOrder({ userId, serviceId, link, quantity }) {
  if (!link || typeof link !== 'string' || link.trim().length < 3) {
    throw new OrderError('A valid link is required');
  }
  const qty = parseInt(quantity, 10);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new OrderError('Quantity must be a positive whole number');
  }

  const service = await Service.findById(serviceId);
  if (!service || service.status !== 'active') {
    throw new OrderError('Service not found or inactive');
  }
  if (qty < service.min || qty > service.max) {
    throw new OrderError(`Quantity must be between ${service.min} and ${service.max}`);
  }

  const rate = parseFloat(service.rate.toString());
  const providerCostRate = parseFloat((service.provider_cost_rate || 0).toString());
  const charge = toMoney((rate / 1000) * qty);
  const providerCost = toMoney((providerCostRate / 1000) * qty);
  const profit = toMoney(charge - providerCost);

  // Atomic balance check + deduction: findOneAndUpdate with a balance guard
  // avoids the read-then-write race condition and prevents negative balances.
  const updatedUser = await User.findOneAndUpdate(
    { _id: userId, balance: { $gte: charge } },
    { $inc: { balance: -charge } },
    { new: true }
  );

  if (!updatedUser) {
    const current = await User.findById(userId);
    throw new OrderError(
      `Insufficient balance. Required: ${charge} PKR, available: ${current ? parseFloat(current.balance.toString()) : 0} PKR`
    );
  }

  const balanceBefore = toMoney(parseFloat(updatedUser.balance.toString()) + charge);
  const balanceAfter = parseFloat(updatedUser.balance.toString());

  let order;
  try {
    order = await Order.create({
      user_id: userId,
      service_id: service._id,
      provider_id: service.provider_id || null,
      link: link.trim(),
      quantity: qty,
      charge,
      provider_cost: providerCost,
      profit,
      status: 'pending',
    });

    await Transaction.create({
      user_id: userId,
      type: 'order',
      amount: -charge,
      balance_before: balanceBefore,
      balance_after: balanceAfter,
      reference: order._id.toString(),
      description: `Order for ${service.name}`,
    });
  } catch (err) {
    // Roll back the balance deduction if we failed to record the order/transaction.
    await User.findByIdAndUpdate(userId, { $inc: { balance: charge } });
    throw err;
  }

  // Dispatch to provider (best-effort). If this fails, the order is left as
  // 'pending' with an error message - admin can retry, refund, or fix manually.
  if (service.provider_id) {
    try {
      const provider = await Provider.findById(service.provider_id).select('+api_key');
      if (provider && provider.status === 'active' && service.provider_service_id) {
        const client = new ProviderClient(provider);
        const result = await client.addOrder({
          providerServiceId: service.provider_service_id,
          link: link.trim(),
          quantity: qty,
        });

        if (result.success && result.data && result.data.order) {
          order.provider_order_id = String(result.data.order);
          order.status = 'processing';
        } else {
          order.error = result.error || 'Provider did not return an order id';
        }
        await order.save();
      }
    } catch (err) {
      order.error = err.message;
      await order.save();
    }
  }

  return order;
}

/**
 * Refunds an order: credits the user's balance back and marks the order refunded.
 * Guards against double-refunding.
 */
async function refundOrder(orderId, { reason = 'Order refunded' } = {}) {
  const order = await Order.findById(orderId);
  if (!order) throw new OrderError('Order not found', 404);
  if (order.status === 'refunded') throw new OrderError('Order already refunded');

  const charge = parseFloat(order.charge.toString());

  const user = await User.findByIdAndUpdate(
    order.user_id,
    { $inc: { balance: charge } },
    { new: true }
  );
  if (!user) throw new OrderError('User not found', 404);

  const balanceAfter = parseFloat(user.balance.toString());
  const balanceBefore = toMoney(balanceAfter - charge);

  await Transaction.create({
    user_id: order.user_id,
    type: 'refund',
    amount: charge,
    balance_before: balanceBefore,
    balance_after: balanceAfter,
    reference: order._id.toString(),
    description: reason,
  });

  order.status = 'refunded';
  await order.save();
  return order;
}

module.exports = { placeOrder, refundOrder, OrderError };
