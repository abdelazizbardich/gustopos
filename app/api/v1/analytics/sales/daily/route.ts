import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

export async function GET(request: Request) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const url = new URL(request.url)
  const days = Number(url.searchParams.get('days')) || 30

  const since = new Date()
  since.setDate(since.getDate() - days)
  const sinceStr = since.toISOString().slice(0, 10)

  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('created_at, total_amount')
    .neq('status', 'cancelled')
    .gte('created_at', sinceStr)
    .order('created_at', { ascending: true })

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  // Aggregate by day in JS
  const byDay: Record<string, { orders: number; revenue: number }> = {}
  for (const row of data || []) {
    const day = row.created_at.slice(0, 10)
    if (!byDay[day]) byDay[day] = { orders: 0, revenue: 0 }
    byDay[day].orders += 1
    byDay[day].revenue += Number(row.total_amount)
  }

  const result = Object.entries(byDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, { orders, revenue }]) => ({ date, orders, revenue }))

  return Response.json(result)
}
