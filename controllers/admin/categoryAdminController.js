const Category = require('../../models/Category');
const { ok, fail } = require('../../utils/apiResponse');

async function listCategories(req, res) {
  const categories = await Category.find({}).sort({ sort_order: 1, name: 1 });
  return ok(res, 'Categories fetched', { categories });
}

async function createCategory(req, res) {
  const { name, sort_order: sortOrder, status } = req.body;
  if (!name) return fail(res, 'Name is required');
  const category = await Category.create({ name: name.trim(), sort_order: sortOrder || 0, status });
  return ok(res, 'Category created', { category }, 201);
}

async function updateCategory(req, res) {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!category) return fail(res, 'Category not found', 404);
  return ok(res, 'Category updated', { category });
}

async function deleteCategory(req, res) {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) return fail(res, 'Category not found', 404);
  return ok(res, 'Category deleted');
}

module.exports = { listCategories, createCategory, updateCategory, deleteCategory };
