import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

type Params = { params: { categoryId: string } }

export async function GET(_request: Request, { params }: Params) {
  const { data, error } = await supabaseAdmin
    .from('categories')
    .select('*')
    .eq('id', params.categoryId)
    .single()

  if (error || !data) {
    return Response.json({ detail: 'Category not found' }, { status: 404 })
  }

  return Response.json(data)
}

export async function PUT(request: Request, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const { data: existing } = await supabaseAdmin
    .from('categories')
    .select('id')
    .eq('id', params.categoryId)
    .single()

  if (!existing) {
    return Response.json({ detail: 'Category not found' }, { status: 404 })
  }

  const body = await request.json()
  const { name, description, image_url, sort_order, active } = body

  const updates: Record<string, unknown> = {}
  if (name !== undefined) updates.name = name
  if (description !== undefined) updates.description = description
  if (image_url !== undefined) updates.image_url = image_url
  if (sort_order !== undefined) updates.sort_order = sort_order
  if (active !== undefined) updates.active = active

  const { data, error } = await supabaseAdmin
    .from('categories')
    .update(updates)
    .eq('id', params.categoryId)
    .select()
    .single()

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json(data)
}

export async function DELETE(request: Request, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const { data: existing } = await supabaseAdmin
    .from('categories')
    .select('id')
    .eq('id', params.categoryId)
    .single()

  if (!existing) {
    return Response.json({ detail: 'Category not found' }, { status: 404 })
  }

  const { error } = await supabaseAdmin
    .from('categories')
    .delete()
    .eq('id', params.categoryId)

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json({ detail: 'Category deleted' })
}
