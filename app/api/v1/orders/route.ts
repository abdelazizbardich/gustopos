import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

export async function GET(request: Request) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const url = new URL(request.url)
  const skip = Number(url.searchParams.get('skip')) || 0
  const limit = Number(url.searchParams.get('limit')) || 50
  const status = url.searchParams.get('status')
  const customerId = url.searchParams.get('customer_id')
  const dateFrom = url.searchParams.get('date_from')
  const dateTo = url.searchParams.get('date_to')

  let query = supabaseAdmin
    .from('orders')
    .select('*, customers(full_name, phone_number), order_items(*, products(name, description))')
    .order('created_at', { ascending: false })
    .range(skip, skip + limit - 1)

  if (status) query = query.eq('status', status)
  if (customerId) query = query.eq('customer_id', Number(customerId))
  if (dateFrom) query = query.gte('created_at', dateFrom)
  if (dateTo) query = query.lte('created_at', dateTo + 'T23:59:59')

  const { data, error } = await query

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  const rows = (data || []).map((order: any) => ({
    ...order,
    total_amount: Number(order.total_amount),
    customer: order.customers ?? undefined,
    customers: undefined,
    items: (order.order_items || []).map((item: any) => ({
      ...item,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
      subtotal: Number(item.subtotal),
      product: item.products ?? undefined,
      products: undefined,
    })),
    order_items: undefined,
  }))

  return Response.json(rows)
}

export async function POST(request: Request) {
  const body = await request.json()
  const { customer_id, order_type = 'pickup', notes = null, items } = body

  if (!customer_id || !Array.isArray(items) || items.length === 0) {
    return Response.json({ detail: 'customer_id and items are required' }, { status: 400 })
  }

  const validOrderTypes = ['delivery', 'pickup']
  if (!validOrderTypes.includes(order_type)) {
    return Response.json({ detail: 'Invalid order_type' }, { status: 400 })
  }

  const { data: customer } = await supabaseAdmin
    .from('customers')
    .select('id')
    .eq('id', customer_id)
    .single()

  if (!customer) {
    return Response.json({ detail: 'Customer not found' }, { status: 404 })
  }

  let totalAmount = 0
  const orderItems = items.map((item: any) => {
    const quantity = Number(item.quantity)
    const unit_price = Number(item.unit_price)
    const subtotal = Number((quantity * unit_price).toFixed(2))
    totalAmount += subtotal
    return { product_id: item.product_id, quantity, unit_price, subtotal }
  })

  const { data: order, error: orderError } = await supabaseAdmin
    .from('orders')
    .insert({
      customer_id,
      status: 'new',
      order_type,
      total_amount: totalAmount.toFixed(2),
      notes,
    })
    .select()
    .single()

  if (orderError) {
    return Response.json({ detail: orderError.message }, { status: 500 })
  }

  const itemsWithOrderId = orderItems.map((item) => ({ ...item, order_id: order.id }))
  const { data: createdItems, error: itemsError } = await supabaseAdmin
    .from('order_items')
    .insert(itemsWithOrderId)
    .select()

  if (itemsError) {
    return Response.json({ detail: itemsError.message }, { status: 500 })
  }

  return Response.json(
    { ...order, total_amount: Number(order.total_amount), items: createdItems },
    { status: 201 }
  )
}
