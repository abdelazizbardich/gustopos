const express = require('express');
const { query } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const parseBoolean = (value) => {
  if (typeof value === 'boolean') return value;
  if (!value) return false;
  return String(value).toLowerCase() === 'true';
};

router.get('/', async (req, res) => {
  const skip = Number(req.query.skip) || 0;
  const limit = Number(req.query.limit) || 100;
  const activeOnly = parseBoolean(req.query.active_only);

  const conditions = [];
  const params = [];

  if (activeOnly) {
    params.push(true);
    conditions.push(`active = $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const categories = await query(
    `SELECT c.*, COUNT(p.id) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     ${whereClause}
     GROUP BY c.id
     ORDER BY c.sort_order ASC, c.name ASC
     LIMIT $${params.length + 1}
     OFFSET $${params.length + 2}`,
    [...params, limit, skip],
  );

  return res.json(categories.rows.map((category) => ({
    ...category,
    product_count: Number(category.product_count),
    active: category.active,
    sort_order: Number(category.sort_order || 0),
  })));
});

router.post('/', requireAuth, async (req, res) => {
  const { name, description, image_url, sort_order = 0, active = true } = req.body;

  if (!name) {
    return res.status(400).json({ detail: 'Category name is required' });
  }

  const result = await query(
    'INSERT INTO categories (name, description, image_url, sort_order, active) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [name, description || null, image_url || null, sort_order, active],
  );

  return res.status(201).json(result.rows[0]);
});

router.get('/:categoryId', async (req, res) => {
  const { categoryId } = req.params;
  const result = await query('SELECT * FROM categories WHERE id = $1', [categoryId]);
  if (!result.rows.length) {
    return res.status(404).json({ detail: 'Category not found' });
  }
  return res.json(result.rows[0]);
});

router.put('/:categoryId', requireAuth, async (req, res) => {
  const { categoryId } = req.params;
  const { name, description, image_url, sort_order, active } = req.body;

  const existing = await query('SELECT * FROM categories WHERE id = $1', [categoryId]);
  if (!existing.rows.length) {
    return res.status(404).json({ detail: 'Category not found' });
  }

  const updated = await query(
    `UPDATE categories SET
       name = COALESCE($1, name),
       description = COALESCE($2, description),
       image_url = COALESCE($3, image_url),
       sort_order = COALESCE($4, sort_order),
       active = COALESCE($5, active)
     WHERE id = $6
     RETURNING *`,
    [name, description, image_url, sort_order, active, categoryId],
  );

  return res.json(updated.rows[0]);
});

router.delete('/:categoryId', requireAuth, async (req, res) => {
  const { categoryId } = req.params;
  const existing = await query('SELECT id FROM categories WHERE id = $1', [categoryId]);
  if (!existing.rows.length) {
    return res.status(404).json({ detail: 'Category not found' });
  }

  await query('DELETE FROM categories WHERE id = $1', [categoryId]);
  return res.json({ detail: 'Category deleted' });
});

module.exports = router;
