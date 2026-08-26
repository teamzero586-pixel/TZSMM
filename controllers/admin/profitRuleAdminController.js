const ProfitRule = require('../../models/ProfitRule');
const { ok, fail } = require('../../utils/apiResponse');

async function listProfitRules(req, res) {
  const rules = await ProfitRule.find({}).sort({ min_cost: 1 });
  return ok(res, 'Profit rules fetched', { rules: rules.map((r) => r.toSafeJSON()) });
}

async function createProfitRule(req, res) {
  const { min_cost: minCost, max_cost: maxCost, profit_percent: profitPercent, status } = req.body;
  if (minCost === undefined || maxCost === undefined || profitPercent === undefined) {
    return fail(res, 'min_cost, max_cost and profit_percent are required');
  }
  const rule = await ProfitRule.create({ min_cost: minCost, max_cost: maxCost, profit_percent: profitPercent, status });
  return ok(res, 'Profit rule created', { rule: rule.toSafeJSON() }, 201);
}

async function updateProfitRule(req, res) {
  const rule = await ProfitRule.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!rule) return fail(res, 'Profit rule not found', 404);
  return ok(res, 'Profit rule updated', { rule: rule.toSafeJSON() });
}

async function deleteProfitRule(req, res) {
  const rule = await ProfitRule.findByIdAndDelete(req.params.id);
  if (!rule) return fail(res, 'Profit rule not found', 404);
  return ok(res, 'Profit rule deleted');
}

module.exports = { listProfitRules, createProfitRule, updateProfitRule, deleteProfitRule };
