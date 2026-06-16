import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

const VALID_STATUSES = ['pending', 'confirmed', 'rejected', 'completed']

type Params = { params: { reservationId: string } }

export async function GET(request: Request, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const { data, error } = await supabaseAdmin
    .from('reservations')
    .select('*, customers(full_name, phone_number)')
    .eq('id', params.reservationId)
    .single()

  if (error || !data) {
    return Response.json({ detail: 'Reservation not found' }, { status: 404 })
  }

  return Response.json({
    ...data,
    customer: (data as any).customers ?? undefined,
    customers: undefined,
  })
}

export async function PUT(request: Request, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const { data: existing } = await supabaseAdmin
    .from('reservations')
    .select('id')
    .eq('id', params.reservationId)
    .single()

  if (!existing) {
    return Response.json({ detail: 'Reservation not found' }, { status: 404 })
  }

  const body = await request.json()
  const { status, reservation_date, reservation_time, guest_count, notes } = body

  if (status && !VALID_STATUSES.includes(status)) {
    return Response.json({ detail: 'Invalid status' }, { status: 400 })
  }

  const updates: Record<string, unknown> = {}
  if (status !== undefined) updates.status = status
  if (reservation_date !== undefined) updates.reservation_date = reservation_date
  if (reservation_time !== undefined) updates.reservation_time = reservation_time
  if (guest_count !== undefined) updates.guest_count = guest_count
  if (notes !== undefined) updates.notes = notes

  const { data, error } = await supabaseAdmin
    .from('reservations')
    .update(updates)
    .eq('id', params.reservationId)
    .select()
    .single()

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json(data)
}
