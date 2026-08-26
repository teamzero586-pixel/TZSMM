const ApiLog = require('../../models/ApiLog');
const { ok } = require('../../utils/apiResponse');

async function listApiLogs(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
  const filter = {};
  if (req.query.direction) filter.direction = req.query.direction;
  if (req.query.success !== undefined) filter.success = req.query.success === 'true';

  const [logs, total] = await Promise.all([
    ApiLog.find(filter)
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ApiLog.countDocuments(filter),
  ]);

  return ok(res, 'API logs fetched', {
    logs,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

module.exports = { listApiLogs };
