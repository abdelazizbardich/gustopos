const express = require('express');
const path = require('path');
const cors = require('cors');
const config = require('./config');
const authRoutes = require('./routes/auth');
const categoriesRoutes = require('./routes/categories');
const productsRoutes = require('./routes/products');
const customersRoutes = require('./routes/customers');
const ordersRoutes = require('./routes/orders');
const reservationsRoutes = require('./routes/reservations');
const analyticsRoutes = require('./routes/analytics');

const app = express();
const uploadDir = path.resolve(process.cwd(), config.UPLOAD_DIR);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: config.ALLOWED_ORIGINS, credentials: true }));
app.use('/uploads', express.static(uploadDir));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/categories', categoriesRoutes);
app.use('/api/v1/products', productsRoutes);
app.use('/api/v1/customers', customersRoutes);
app.use('/api/v1/orders', ordersRoutes);
app.use('/api/v1/reservations', reservationsRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

app.get('/health', (req, res) => {
  return res.json({ status: 'ok' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  const status = err.status || 500;
  return res.status(status).json({ detail: err.message || 'Internal Server Error' });
});

if (!require('fs').existsSync(uploadDir)) {
  require('fs').mkdirSync(uploadDir, { recursive: true });
}

const port = config.PORT;
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend running on http://0.0.0.0:${port}`);
});
