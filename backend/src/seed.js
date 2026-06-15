const bcrypt = require('bcryptjs');
const { query, pool } = require('./db');

const categories = [
  { name: 'Pizzas', description: 'Wood-fired artisan pizzas', sort_order: 1 },
  { name: 'Burgers', description: 'Gourmet beef & chicken burgers', sort_order: 2 },
  { name: 'Pasta', description: 'Fresh handmade pasta dishes', sort_order: 3 },
  { name: 'Salads', description: 'Fresh seasonal salads', sort_order: 4 },
  { name: 'Drinks', description: 'Beverages & cocktails', sort_order: 5 },
  { name: 'Desserts', description: 'Sweet endings', sort_order: 6 },
];

const products = [
  { category: 'Pizzas', name: 'Signature Gusto Pizza', description: 'Spicy salami, honey drizzle, mozzarella, and fresh basil', price: 18.5 },
  { category: 'Pizzas', name: 'Margherita Classica', description: 'San Marzano tomato, fresh mozzarella, basil', price: 14.0 },
  { category: 'Burgers', name: 'Double Wagyu Smash', description: 'Double wagyu beef patties, house sauce, aged cheddar', price: 22.0 },
  { category: 'Burgers', name: 'Crispy Chicken Burger', description: 'Buttermilk fried chicken, slaw, sriracha mayo', price: 16.5 },
  { category: 'Pasta', name: 'Shrimp Scampi Pasta', description: 'Garlic butter, white wine sauce, and fresh herbs', price: 19.75 },
  { category: 'Pasta', name: 'Truffle Carbonara', description: 'Guanciale, egg yolk, pecorino, black truffle shavings', price: 23.0 },
  { category: 'Salads', name: 'Harvest Green Bowl', description: 'Seasonal greens, citrus vinaigrette, toasted nuts', price: 14.5 },
  { category: 'Drinks', name: 'Negroni Gusto', description: 'Classic gin, vermouth, and campari', price: 15.0 },
  { category: 'Drinks', name: 'Fresh Orange Juice', description: 'Freshly squeezed, served with ice', price: 6.0 },
  { category: 'Desserts', name: 'Blueberry Stack', description: 'Buttermilk pancakes with wild blueberries and grade A maple syrup', price: 12.0 },
  { category: 'Desserts', name: 'Tiramisu', description: 'Classic Italian tiramisu with espresso and mascarpone', price: 10.0 },
];

const customers = [
  { full_name: 'John Smith', phone_number: '+1 555 0101' },
  { full_name: 'Alice Wong', phone_number: '+1 555 0102' },
  { full_name: 'Marcus Brown', phone_number: '+1 555 0103' },
  { full_name: 'Sarah Davis', phone_number: '+1 555 0104' },
];

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'staff',
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        image_url TEXT,
        sort_order INT NOT NULL DEFAULT 0,
        active BOOLEAN NOT NULL DEFAULT true
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        description TEXT,
        image_url TEXT,
        price NUMERIC(10,2) NOT NULL,
        available BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id SERIAL PRIMARY KEY,
        telegram_id BIGINT UNIQUE,
        full_name TEXT NOT NULL,
        phone_number TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'new',
        order_type TEXT NOT NULL DEFAULT 'pickup',
        total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        quantity INT NOT NULL DEFAULT 1,
        unit_price NUMERIC(10,2) NOT NULL,
        subtotal NUMERIC(10,2) NOT NULL
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS reservations (
        id SERIAL PRIMARY KEY,
        customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
        reservation_date DATE NOT NULL,
        reservation_time TIME NOT NULL,
        guest_count INT NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'pending',
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    const users = await client.query('SELECT id FROM users WHERE email IN ($1, $2)', ['admin@gustopos.com', 'staff@gustopos.com']);
    if (users.rows.length < 2) {
      const adminPassword = bcrypt.hashSync('Admin1234!', 10);
      const staffPassword = bcrypt.hashSync('Staff1234!', 10);
      await client.query(
        `INSERT INTO users (name, email, password_hash, role, is_active)
         VALUES ($1, $2, $3, 'admin', true), ($4, $5, $6, 'staff', true)
         ON CONFLICT DO NOTHING`,
        ['Admin Chef', 'admin@gustopos.com', adminPassword, 'Kitchen Staff', 'staff@gustopos.com', staffPassword],
      );
      console.log('✓ Users created');
    }

    const categoryCount = await client.query('SELECT COUNT(*) AS count FROM categories');
    if (Number(categoryCount.rows[0].count) === 0) {
      for (const category of categories) {
        await client.query(
          'INSERT INTO categories (name, description, sort_order, active) VALUES ($1, $2, $3, true)',
          [category.name, category.description, category.sort_order],
        );
      }
      console.log('✓ Categories created');
    }

    const productCount = await client.query('SELECT COUNT(*) AS count FROM products');
    if (Number(productCount.rows[0].count) === 0) {
      for (const product of products) {
        const category = await client.query('SELECT id FROM categories WHERE name = $1', [product.category]);
        if (!category.rows.length) continue;
        await client.query(
          'INSERT INTO products (category_id, name, description, price, available) VALUES ($1, $2, $3, $4, true)',
          [category.rows[0].id, product.name, product.description, product.price],
        );
      }
      console.log('✓ Products created');
    }

    const customerCount = await client.query('SELECT COUNT(*) AS count FROM customers');
    if (Number(customerCount.rows[0].count) === 0) {
      for (const customer of customers) {
        await client.query(
          'INSERT INTO customers (full_name, phone_number) VALUES ($1, $2)',
          [customer.full_name, customer.phone_number],
        );
      }
      console.log('✓ Customers created');
    }

    await client.query('COMMIT');
    console.log('\n✅ Seed data inserted successfully!');
    console.log('Admin credentials:');
    console.log('  Email: admin@gustopos.com');
    console.log('  Password: Admin1234!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Failed to seed database:', error);
    process.exit(1);
  } finally {
    client.release();
  }
}

run();
