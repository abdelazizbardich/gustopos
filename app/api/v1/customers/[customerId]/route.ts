import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

type Params = { params: { customerId: string } }

export async function GET(request: Request, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const { data, error } = await supabaseAdmin
    .from('customers')
    .select('*')
    .eq('id', params.customerId)
    .single()

  if (error || !data) {
    return Response.json({ detail: 'Customer not found' }, { status: 404 })
  }

  return Response.json(data)
}

export async function PUT(request: Request, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const { data: existing } = await supabaseAdmin
    .from('customers')
    .select('id')
    .eq('id', params.customerId)
    .single()

  if (!existing) {
    return Response.json({ detail: 'Customer not found' }, { status: 404 })
  }

  const body = await request.json()
  const { telegram_id, full_name, phone_number } = body

  const updates: Record<string, unknown> = {}
  if (telegram_id !== undefined) updates.telegram_id = telegram_id || null
  if (full_name !== undefined) updates.full_name = full_name
  if (phone_number !== undefined) updates.phone_number = phone_number || null

  const { data, error } = await supabaseAdmin
    .from('customers')
    .update(updates)
    .eq('id', params.customerId)
    .select()
    .single()

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json(data)
}
