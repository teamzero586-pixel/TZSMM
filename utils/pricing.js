const ProfitRule = require('../models/ProfitRule');

/**
 * Given a provider cost (per 1000, in PKR), find the applicable profit rule
 * and return the calculated customer-facing rate.
 *
 * Falls back to the spec's default ladder if no rules exist in the DB yet:
 *   0    - 100   PKR cost -> 50% profit
 *   100  - 500   PKR cost -> 70% profit
 *   500  - 2000  PKR cost -> 50% profit
 *   2000+        PKR cost -> 30% profit
 */
const FALLBACK_RULES = [
  { min: 0, max: 100, percent: 50 },
  { min: 100, max: 500, percent: 70 },
  { min: 500, max: 2000, percent: 50 },
  { min: 2000, max: Number.MAX_SAFE_INTEGER, percent: 30 },
];

async function getProfitPercentForCost(cost) {
  const rules = await ProfitRule.find({ status: 'active' }).sort({ min_cost: 1 });

  if (rules && rules.length > 0) {
    const match = rules.find((r) => {
      const min = parseFloat(r.min_cost.toString());
      const max = parseFloat(r.max_cost.toString());
      return cost >= min && cost < max;
    });
    if (match) return match.profit_percent;
    // If cost is above every configured rule, use the highest bracket.
    const highest = rules[rules.length - 1];
    return highest.profit_percent;
  }

  const fallback = FALLBACK_RULES.find((r) => cost >= r.min && cost < r.max);
  return fallback ? fallback.percent : 30;
}

/**
 * Calculate the customer-facing rate (per 1000) from a provider cost (per 1000).
 * Returns a number rounded to 4 decimal places to keep per-unit math stable.
 */
async function calculateCustomerRate(providerCostPer1000) {
  const cost = Number(providerCostPer1000) || 0;
  const percent = await getProfitPercentForCost(cost);
  const rate = cost + cost * (percent / 100);
  return Math.round(rate * 10000) / 10000;
}

/**
 * Safe money math helper - rounds to 2 decimals for PKR display/storage.
 */
function toMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

module.exports = { calculateCustomerRate, getProfitPercentForCost, toMoney };
