import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const skip = Number(url.searchParams.get('skip')) || 0
  const limit = Number(url.searchParams.get('limit')) || 100
  const categoryId = url.searchParams.get('category_id')
  const availableOnly = url.searchParams.get('available_only') === 'true'
  const search = url.searchParams.get('search')?.trim()

  let query = supabaseAdmin
    .from('products')
    .select('*, categories(name)')
    .order('created_at', { ascending: false })
    .range(skip, skip + limit - 1)

  if (categoryId) {
    query = query.eq('category_id', Number(categoryId))
  }

  if (availableOnly) {
    query = query.eq('available', true)
  }

  if (search) {
    query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
  }

  const { data, error } = await query

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  const rows = (data || []).map((p: any) => ({
    ...p,
    price: Number(p.price),
    category_id: Number(p.category_id),
    category: p.categories ?? undefined,
    categories: undefined,
  }))

  return Response.json(rows)
}

export async function POST(request: Request) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const body = await request.json()
  const { category_id, name, description, image_url, price, available = true } = body

  if (!category_id || !name || price == null) {
    return Response.json({ detail: 'category_id, name, and price are required' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('products')
    .insert({
      category_id,
      name,
      description: description || null,
      image_url: image_url || null,
      price,
      available,
    })
    .select()
    .single()

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json({ ...data, price: Number(data.price) }, { status: 201 })
}
