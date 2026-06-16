import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const skip = Number(url.searchParams.get('skip')) || 0
  const limit = Number(url.searchParams.get('limit')) || 100
  const activeOnly = url.searchParams.get('active_only') === 'true'

  let query = supabaseAdmin
    .from('categories')
    .select('*, products(count)')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })
    .range(skip, skip + limit - 1)

  if (activeOnly) {
    query = query.eq('active', true)
  }

  const { data, error } = await query

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  const rows = (data || []).map((c: any) => ({
    ...c,
    product_count: c.products?.[0]?.count ?? 0,
    products: undefined,
    sort_order: Number(c.sort_order || 0),
  }))

  return Response.json(rows)
}

export async function POST(request: Request) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const body = await request.json()
  const { name, description, image_url, sort_order = 0, active = true } = body

  if (!name) {
    return Response.json({ detail: 'Category name is required' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('categories')
    .insert({ name, description: description || null, image_url: image_url || null, sort_order, active })
    .select()
    .single()

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json(data, { status: 201 })
}
