import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

type Params = { params: { orderId: string } }

export async function GET(request: Request, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*, customers(*), order_items(*, products(name, description))')
    .eq('id', params.orderId)
    .single()

  if (error || !data) {
    return Response.json({ detail: 'Order not found' }, { status: 404 })
  }

  return Response.json({
    ...data,
    total_amount: Number(data.total_amount),
    customer: (data as any).customers ?? undefined,
    customers: undefined,
    items: ((data as any).order_items || []).map((item: any) => ({
      ...item,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
      subtotal: Number(item.subtotal),
      product: item.products ?? undefined,
      products: undefined,
    })),
    order_items: undefined,
  })
}
