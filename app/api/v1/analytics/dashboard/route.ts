import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

export async function GET(request: Request) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const today = new Date().toISOString().slice(0, 10)
  const todayStart = `${today}T00:00:00`
  const todayEnd = `${today}T23:59:59`

  const [ordersToday, activeOrders, reservationsToday, revenueToday, revenueTotal] =
    await Promise.all([
      supabaseAdmin
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', todayStart)
        .lte('created_at', todayEnd),

      supabaseAdmin
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .in('status', ['new', 'confirmed', 'preparing', 'ready']),

      supabaseAdmin
        .from('reservations')
        .select('*', { count: 'exact', head: true })
        .eq('reservation_date', today),

      supabaseAdmin
        .from('orders')
        .select('total_amount')
        .gte('created_at', todayStart)
        .lte('created_at', todayEnd),

      supabaseAdmin.from('orders').select('total_amount'),
    ])

  const revToday = (revenueToday.data || []).reduce(
    (sum: number, o: any) => sum + Number(o.total_amount),
    0
  )
  const revTotal = (revenueTotal.data || []).reduce(
    (sum: number, o: any) => sum + Number(o.total_amount),
    0
  )

  return Response.json({
    orders_today: ordersToday.count ?? 0,
    active_orders: activeOrders.count ?? 0,
    reservations_today: reservationsToday.count ?? 0,
    revenue_today: revToday,
    revenue_total: revTotal,
  })
}
