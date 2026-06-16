import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

export async function GET(request: Request) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const url = new URL(request.url)
  const limit = Number(url.searchParams.get('limit')) || 10

  // Fetch non-cancelled order items with product info
  const { data: orders } = await supabaseAdmin
    .from('orders')
    .select('id')
    .neq('status', 'cancelled')

  if (!orders || orders.length === 0) {
    return Response.json([])
  }

  const orderIds = orders.map((o: any) => o.id)

  const { data, error } = await supabaseAdmin
    .from('order_items')
    .select('product_id, quantity, subtotal, products(id, name)')
    .in('order_id', orderIds)

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  // Aggregate by product in JS
  const byProduct: Record<number, { id: number; name: string; total_sold: number; total_revenue: number }> = {}
  for (const item of data || []) {
    const product = (item as any).products
    if (!product) continue
    if (!byProduct[product.id]) {
      byProduct[product.id] = { id: product.id, name: product.name, total_sold: 0, total_revenue: 0 }
    }
    byProduct[product.id].total_sold += Number(item.quantity)
    byProduct[product.id].total_revenue += Number(item.subtotal)
  }

  const result = Object.values(byProduct)
    .sort((a, b) => b.total_sold - a.total_sold)
    .slice(0, limit)

  return Response.json(result)
}
