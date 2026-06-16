/**
 * Applies the database schema to Supabase via the Management API,
 * then seeds initial data.
 * Run: node scripts/setup-db.mjs
 */
import { readFileSync } from 'fs'
import { createClient } from '@supabase/supabase-js'
import bcrypt from 'bcryptjs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Load .env.local manually
const envPath = join(__dirname, '..', '.env.local')
const envContent = readFileSync(envPath, 'utf8')
const env = {}
for (const line of envContent.split('\n')) {
  const [key, ...rest] = line.split('=')
  if (key && rest.length) env[key.trim()] = rest.join('=').trim()
}

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}

// Extract project ref from URL
const projectRef = new URL(SUPABASE_URL).hostname.split('.')[0]
console.log(`📡 Project: ${projectRef}`)

// Apply schema via Supabase Management REST API
const schemaSQL = readFileSync(join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8')
// Split into individual statements (skip comments and empty lines)
const statements = schemaSQL
  .split(';')
  .map(s => s.trim())
  .filter(s => s.length > 0 && !s.startsWith('--'))

console.log(`\n📋 Applying schema (${statements.length} statements)…`)

// Use Supabase's SQL execution via postgres REST endpoint
// Supabase exposes pg functions via rpc – we use a direct HTTP call to the SQL endpoint
const sqlEndpoint = `${SUPABASE_URL}/rest/v1/rpc/exec_sql`

// First try executing each statement directly via PostgREST SQL endpoint
async function runSQL(sql) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/`, {
    method: 'HEAD',
    headers: { 'Authorization': `Bearer ${SERVICE_KEY}`, 'apikey': SERVICE_KEY }
  })
  // Use the pg connection via Supabase's internal SQL API
  const response = await fetch(`${SUPABASE_URL}/pg/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SERVICE_KEY}`,
      'apikey': SERVICE_KEY
    },
    body: JSON.stringify({ query: sql })
  })
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`SQL failed: ${text}`)
  }
  return response.json().catch(() => ({}))
}

// Try the Management API approach
async function runSchemaViaMgmt(sql) {
  const response = await fetch(
    `https://api.supabase.com/v1/projects/${projectRef}/database/query`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SERVICE_KEY}`,
      },
      body: JSON.stringify({ query: sql })
    }
  )
  return response
}

// Test management API
let schemaApplied = false
const testRes = await runSchemaViaMgmt('SELECT 1')
if (testRes.ok) {
  console.log('✅ Management API accessible, applying schema…')
  // Apply all at once
  const res = await runSchemaViaMgmt(schemaSQL)
  if (res.ok) {
    console.log('✅ Schema applied via Management API')
    schemaApplied = true
  } else {
    const err = await res.text()
    console.log(`⚠️  Management API error: ${err}`)
  }
}

if (!schemaApplied) {
  console.log('\n⚠️  Could not apply schema automatically.')
  console.log('👉 Please do this ONE manual step:')
  console.log('   1. Go to https://supabase.com/dashboard/project/' + projectRef + '/sql/new')
  console.log('   2. Paste the contents of supabase/schema.sql and click Run')
  console.log('   3. Re-run: node scripts/setup-db.mjs\n')
  process.exit(1)
}

// ─── Seed ────────────────────────────────────────────────────────────────────
const supabase = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })

console.log('\n🌱 Seeding data…')

const passwordHash = bcrypt.hashSync('admin123', 10)
const { error: userError } = await supabase
  .from('users')
  .upsert({ name: 'Admin', email: 'admin@gustopos.com', password_hash: passwordHash, role: 'admin', is_active: true }, { onConflict: 'email' })
if (userError) console.error('users:', userError.message)
else console.log('✅ Admin user: admin@gustopos.com / admin123')

const categories = [
  { name: 'Pizzas', description: 'Wood-fired artisan pizzas', sort_order: 1 },
  { name: 'Burgers', description: 'Gourmet beef & chicken burgers', sort_order: 2 },
  { name: 'Pasta', description: 'Fresh handmade pasta dishes', sort_order: 3 },
  { name: 'Salads', description: 'Fresh seasonal salads', sort_order: 4 },
  { name: 'Drinks', description: 'Beverages & cocktails', sort_order: 5 },
  { name: 'Desserts', description: 'Sweet endings', sort_order: 6 },
]
const { error: catError } = await supabase.from('categories').upsert(categories, { onConflict: 'name' })
if (catError) console.error('categories:', catError.message)
else console.log(`✅ ${categories.length} categories`)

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
  Salads: [{ name: 'Harvest Green Bowl', description: 'Seasonal greens, citrus vinaigrette, toasted nuts', price: 14.5 }],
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
  if (!categoryId) continue
  const rows = prods.map(p => ({ ...p, category_id: categoryId, available: true }))
  const { error } = await supabase.from('products').upsert(rows, { onConflict: 'name' })
  if (error) console.error(`products (${catName}):`, error.message)
  else productCount += rows.length
}
console.log(`✅ ${productCount} products`)

const customers = [
  { full_name: 'John Smith', phone_number: '+1 555 0101' },
  { full_name: 'Alice Wong', phone_number: '+1 555 0102' },
  { full_name: 'Marcus Brown', phone_number: '+1 555 0103' },
]
const { error: custError } = await supabase.from('customers').upsert(customers, { onConflict: 'full_name' })
if (custError) console.error('customers:', custError.message)
else console.log(`✅ ${customers.length} customers`)

console.log('\n🎉 Done! Run: npm run dev')
