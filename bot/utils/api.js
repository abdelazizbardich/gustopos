const axios = require('axios');

const API_BASE = process.env.API_BASE_URL || 'http://backend:8000/api/v1';

const client = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
});

async function _get(path, params = {}) {
  const response = await client.get(path, { params });
  return response.data;
}

async function _post(path, data = {}) {
  const response = await client.post(path, data);
  return response.data;
}

async function getCategories() {
  return _get('/categories', { active_only: true });
}

async function getProducts(categoryId) {
  return _get('/products', { category_id: categoryId, available_only: true });
}

async function getProduct(productId) {
  return _get(`/products/${productId}`);
}

async function getOrCreateCustomer(telegramId, fullName, phone) {
  try {
    const customers = await _get('/customers', { skip: 0, limit: 1000 });
    const existing = customers.find((customer) => String(customer.telegram_id) === String(telegramId));
    if (existing) {
      return existing;
    }
  } catch (error) {
    // fallback to creating customer if list is unavailable
  }

  return _post('/customers', {
    telegram_id: telegramId,
    full_name: fullName,
    phone_number: phone,
  });
}

async function placeOrder(customerId, orderType, notes, items) {
  return _post('/orders', {
    customer_id: customerId,
    order_type: orderType,
    notes,
    items,
  });
}

async function getCustomerOrders(customerId) {
  return _get('/orders', { customer_id: customerId, limit: 5 });
}

async function placeReservation(customerId, resDate, resTime, guests, notes) {
  return _post('/reservations', {
    customer_id: customerId,
    reservation_date: resDate,
    reservation_time: resTime,
    guest_count: guests,
    notes,
  });
}

module.exports = {
  getCategories,
  getProducts,
  getProduct,
  getOrCreateCustomer,
  placeOrder,
  getCustomerOrders,
  placeReservation,
};
