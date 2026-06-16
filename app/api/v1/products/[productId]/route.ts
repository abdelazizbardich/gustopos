import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

type Params = { params: { productId: string } }

export async function GET(_request: Request, { params }: Params) {
  const { data, error } = await supabaseAdmin
    .from('products')
    .select('*, categories(name)')
    .eq('id', params.productId)
    .single()

  if (error || !data) {
    return Response.json({ detail: 'Product not found' }, { status: 404 })
  }

  return Response.json({
    ...data,
    price: Number(data.price),
    category: (data as any).categories ?? undefined,
    categories: undefined,
  })
}

export async function PUT(request: Request, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const { data: existing } = await supabaseAdmin
    .from('products')
    .select('id')
    .eq('id', params.productId)
    .single()

  if (!existing) {
    return Response.json({ detail: 'Product not found' }, { status: 404 })
  }

  const body = await request.json()
  const { category_id, name, description, image_url, price, available } = body

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (category_id !== undefined) updates.category_id = category_id
  if (name !== undefined) updates.name = name
  if (description !== undefined) updates.description = description
  if (image_url !== undefined) updates.image_url = image_url
  if (price !== undefined) updates.price = price
  if (available !== undefined) updates.available = available

  const { data, error } = await supabaseAdmin
    .from('products')
    .update(updates)
    .eq('id', params.productId)
    .select()
    .single()

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json({ ...data, price: Number(data.price) })
}

export async function DELETE(request: Request, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const { data: existing } = await supabaseAdmin
    .from('products')
    .select('id')
    .eq('id', params.productId)
    .single()

  if (!existing) {
    return Response.json({ detail: 'Product not found' }, { status: 404 })
  }

  const { error } = await supabaseAdmin
    .from('products')
    .delete()
    .eq('id', params.productId)

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json({ detail: 'Product deleted' })
}
