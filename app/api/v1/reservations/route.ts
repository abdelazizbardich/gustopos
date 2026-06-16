import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

export async function GET(request: Request) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const url = new URL(request.url)
  const skip = Number(url.searchParams.get('skip')) || 0
  const limit = Number(url.searchParams.get('limit')) || 50
  const status = url.searchParams.get('status')
  const forDate = url.searchParams.get('for_date')
  const customerId = url.searchParams.get('customer_id')

  let query = supabaseAdmin
    .from('reservations')
    .select('*, customers(full_name, phone_number)')
    .order('created_at', { ascending: false })
    .range(skip, skip + limit - 1)

  if (status) query = query.eq('status', status)
  if (forDate) query = query.eq('reservation_date', forDate)
  if (customerId) query = query.eq('customer_id', Number(customerId))

  const { data, error } = await query

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  const rows = (data || []).map((r: any) => ({
    ...r,
    customer: r.customers ?? undefined,
    customers: undefined,
  }))

  return Response.json(rows)
}

export async function POST(request: Request) {
  const body = await request.json()
  const { customer_id, reservation_date, reservation_time, guest_count, notes } = body

  if (!customer_id || !reservation_date || !reservation_time || !guest_count) {
    return Response.json(
      { detail: 'customer_id, reservation_date, reservation_time, and guest_count are required' },
      { status: 400 }
    )
  }

  const { data: customer } = await supabaseAdmin
    .from('customers')
    .select('id')
    .eq('id', customer_id)
    .single()

  if (!customer) {
    return Response.json({ detail: 'Customer not found' }, { status: 404 })
  }

  const { data, error } = await supabaseAdmin
    .from('reservations')
    .insert({
      customer_id,
      reservation_date,
      reservation_time,
      guest_count,
      status: 'pending',
      notes: notes || null,
    })
    .select()
    .single()

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json(data, { status: 201 })
}
