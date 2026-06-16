import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

const VALID_STATUSES = ['new', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled']

type Params = { params: { orderId: string } }

export async function PUT(request: Request, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const body = await request.json()
  const { status, notes } = body

  if (!status || !VALID_STATUSES.includes(status)) {
    return Response.json({ detail: 'Valid status is required' }, { status: 400 })
  }

  const { data: existing } = await supabaseAdmin
    .from('orders')
    .select('id')
    .eq('id', params.orderId)
    .single()

  if (!existing) {
    return Response.json({ detail: 'Order not found' }, { status: 404 })
  }

  const updates: Record<string, unknown> = { status, updated_at: new Date().toISOString() }
  if (notes) updates.notes = notes

  const { data, error } = await supabaseAdmin
    .from('orders')
    .update(updates)
    .eq('id', params.orderId)
    .select()
    .single()

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json({ ...data, total_amount: Number(data.total_amount) })
}
