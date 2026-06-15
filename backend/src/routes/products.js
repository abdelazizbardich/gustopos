const express = require('express');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const { query } = require('../db');
const { requireAuth } = require('../middleware/auth');
const config = require('../config');

const router = express.Router();
const uploadDir = path.resolve(process.cwd(), config.UPLOAD_DIR);

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = file.originalname.split('.').pop() || 'jpg';
    cb(null, `${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: config.MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    cb(null, allowed.includes(file.mimetype));
  },
});

const parseBoolean = (value) => {
  if (typeof value === 'boolean') return value;
  if (!value) return false;
  return String(value).toLowerCase() === 'true';
};

router.get('/', async (req, res) => {
  const skip = Number(req.query.skip) || 0;
  const limit = Number(req.query.limit) || 100;
  const categoryId = req.query.category_id ? Number(req.query.category_id) : null;
  const availableOnly = parseBoolean(req.query.available_only);
  const search = req.query.search ? String(req.query.search).trim() : null;

  const conditions = [];
  const params = [];

  if (categoryId) {
    params.push(categoryId);
    conditions.push(`category_id = $${params.length}`);
  }

  if (availableOnly) {
    params.push(true);
    conditions.push(`available = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(name ILIKE $${params.length} OR description ILIKE $${params.length})`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `SELECT * FROM products ${whereClause} ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, skip],
  );

  return res.json(result.rows.map((row) => ({
    ...row,
    price: Number(row.price),
    available: row.available,
    category_id: Number(row.category_id),
  })));
});

router.post('/', requireAuth, async (req, res) => {
  const { category_id, name, description, image_url, price, available = true } = req.body;

  if (!category_id || !name || price == null) {
    return res.status(400).json({ detail: 'category_id, name, and price are required' });
  }

  const result = await query(
    'INSERT INTO products (category_id, name, description, image_url, price, available) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
    [category_id, name, description || null, image_url || null, price, available],
  );

  return res.status(201).json(result.rows[0]);
});

router.get('/:productId', async (req, res) => {
  const { productId } = req.params;
  const result = await query('SELECT * FROM products WHERE id = $1', [productId]);
  if (!result.rows.length) {
    return res.status(404).json({ detail: 'Product not found' });
  }
  return res.json(result.rows[0]);
});

router.put('/:productId', requireAuth, async (req, res) => {
  const { productId } = req.params;
  const { category_id, name, description, image_url, price, available } = req.body;

  const existing = await query('SELECT * FROM products WHERE id = $1', [productId]);
  if (!existing.rows.length) {
    return res.status(404).json({ detail: 'Product not found' });
  }

  const updated = await query(
    `UPDATE products SET
      category_id = COALESCE($1, category_id),
      name = COALESCE($2, name),
      description = COALESCE($3, description),
      image_url = COALESCE($4, image_url),
      price = COALESCE($5, price),
      available = COALESCE($6, available)
     WHERE id = $7 RETURNING *`,
    [category_id, name, description, image_url, price, available, productId],
  );

  return res.json(updated.rows[0]);
});

router.delete('/:productId', requireAuth, async (req, res) => {
  const { productId } = req.params;
  const existing = await query('SELECT id FROM products WHERE id = $1', [productId]);
  if (!existing.rows.length) {
    return res.status(404).json({ detail: 'Product not found' });
  }

  await query('DELETE FROM products WHERE id = $1', [productId]);
  return res.json({ detail: 'Product deleted' });
});

router.post('/:productId/image', requireAuth, upload.single('file'), async (req, res) => {
  const { productId } = req.params;
  const product = await query('SELECT * FROM products WHERE id = $1', [productId]);
  if (!product.rows.length) {
    return res.status(404).json({ detail: 'Product not found' });
  }

  if (!req.file) {
    return res.status(400).json({ detail: 'Image file is required' });
  }

  const imageUrl = `/uploads/${req.file.filename}`;
  const updated = await query(
    'UPDATE products SET image_url = $1 WHERE id = $2 RETURNING *',
    [imageUrl, productId],
  );

  return res.json(updated.rows[0]);
});

module.exports = router;
