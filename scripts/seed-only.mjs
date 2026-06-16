/**
 * Seeds data into Supabase (schema must already be applied).
 * Run: node scripts/seed-only.mjs
 */
import { readFileSync } from 'fs'
import { createClient } from '@supabase/supabase-js'
import bcrypt from 'bcryptjs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

const envContent = readFileSync(join(__dirname, '..', '.env.local'), 'utf8')
const env = {}
for (const line of envContent.split('\n')) {
  const [key, ...rest] = line.split('=')
  if (key && rest.length) env[key.trim()] = rest.join('=').trim()
}

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
})

console.log('🌱 Seeding database…\n')

// Admin user
const passwordHash = bcrypt.hashSync('admin123', 10)
const { error: userError } = await supabase
  .from('users')
  .upsert({ name: 'Admin', email: 'admin@gustopos.com', password_hash: passwordHash, role: 'admin', is_active: true }, { onConflict: 'email' })
if (userError) console.error('❌ users:', userError.message)
else console.log('✅ Admin user: admin@gustopos.com / admin123')

// Categories
const categories = [
  { name: 'Pizzas', description: 'Wood-fired artisan pizzas', sort_order: 1 },
  { name: 'Burgers', description: 'Gourmet beef & chicken burgers', sort_order: 2 },
  { name: 'Pasta', description: 'Fresh handmade pasta dishes', sort_order: 3 },
  { name: 'Salads', description: 'Fresh seasonal salads', sort_order: 4 },
  { name: 'Drinks', description: 'Beverages & cocktails', sort_order: 5 },
  { name: 'Desserts', description: 'Sweet endings', sort_order: 6 },
]
const { error: catError } = await supabase.from('categories').upsert(categories, { onConflict: 'name' })
if (catError) console.error('❌ categories:', catError.message)
else console.log(`✅ ${categories.length} categories`)

// Products
const { data: allCats } = await supabase.from('categories').select('id, name')
const catMap = {}
for (const c of allCats || []) catMap[c.name] = c.id

const productsByCat = {
  Pizzas: [
    { name: 'Signature Gusto Pizza', description: 'Spicy salami, honey drizzle, mozzarella, and fresh basil', price: 18.5 },
    { name: 'Margherita Classica', description: 'San Marzano tomato, fresh mozzarella, basil', price: 14.0 },
  ],
  Burgers: [
    { name: 'Double Wagyu Smash', description: 'Double wagyu beef patties, house sauce, aged cheddar', price: 22.0 },
    { name: 'Crispy Chicken Burger', description: 'Buttermilk fried chicken, slaw, sriracha mayo', price: 16.5 },
  ],
  Pasta: [
    { name: 'Shrimp Scampi Pasta', description: 'Garlic butter, white wine sauce, and fresh herbs', price: 19.75 },
    { name: 'Truffle Carbonara', description: 'Guanciale, egg yolk, pecorino, black truffle shavings', price: 23.0 },
  ],
  Salads: [
    { name: 'Harvest Green Bowl', description: 'Seasonal greens, citrus vinaigrette, toasted nuts', price: 14.5 },
  ],
  Drinks: [
    { name: 'Negroni Gusto', description: 'Classic gin, vermouth, and campari', price: 15.0 },
    { name: 'Fresh Orange Juice', description: 'Freshly squeezed, served with ice', price: 6.0 },
  ],
  Desserts: [
    { name: 'Blueberry Stack', description: 'Buttermilk pancakes with wild blueberries and maple syrup', price: 12.0 },
    { name: 'Tiramisu', description: 'Classic Italian tiramisu with espresso and mascarpone', price: 10.0 },
  ],
}

let productCount = 0
for (const [catName, prods] of Object.entries(productsByCat)) {
  const categoryId = catMap[catName]
  if (!categoryId) { console.error(`❌ Category not found: ${catName}`); continue }
  const rows = prods.map(p => ({ ...p, category_id: categoryId, available: true }))
  const { error } = await supabase.from('products').upsert(rows, { onConflict: 'name' })
  if (error) console.error(`❌ products (${catName}):`, error.message)
  else productCount += rows.length
}
console.log(`✅ ${productCount} products`)

// Customers
const customers = [
  { full_name: 'John Smith', phone_number: '+1 555 0101' },
  { full_name: 'Alice Wong', phone_number: '+1 555 0102' },
  { full_name: 'Marcus Brown', phone_number: '+1 555 0103' },
]
const { error: custError } = await supabase.from('customers').upsert(customers, { onConflict: 'full_name' })
if (custError) console.error('❌ customers:', custError.message)
else console.log(`✅ ${customers.length} customers`)

console.log('\n🎉 Seed complete!')
