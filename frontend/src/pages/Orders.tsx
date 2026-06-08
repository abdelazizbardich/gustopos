import { useEffect, useState, useCallback } from 'react'
import Layout from '@/components/Layout/Layout'
import api from '@/utils/api'
import type { Order, OrderStatus } from '@/types'
import StatusBadge from '@/components/ui/StatusBadge'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'
import { Eye, Plus } from 'lucide-react'

const STATUS_FLOW: OrderStatus[] = ['new', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled']
const TABS: { label: string; value: OrderStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'New', value: 'new' },
  { label: 'Preparing', value: 'preparing' },
  { label: 'Ready', value: 'ready' },
  { label: 'Completed', value: 'delivered' },
]

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [tab, setTab] = useState<OrderStatus | 'all'>('all')
  const [selected, setSelected] = useState<Order | null>(null)
  const [loading, setLoading] = useState(false)

  const fetchOrders = useCallback(async () => {
    const params = tab !== 'all' ? { status: tab } : {}
    const { data } = await api.get('/orders', { params: { ...params, limit: 100 } })
    setOrders(data)
  }, [tab])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  async function updateStatus(order: Order, status: OrderStatus) {
    setLoading(true)
    try {
      await api.put(`/orders/${order.id}/status`, { status })
      toast.success(`Order updated to ${status}`)
      setSelected(null)
      fetchOrders()
    } catch {
      toast.error('Failed to update order')
    } finally {
      setLoading(false)
    }
  }

  const nextStatus = (order: Order): OrderStatus | null => {
    const idx = STATUS_FLOW.indexOf(order.status)
    return idx >= 0 && idx < STATUS_FLOW.length - 2 ? STATUS_FLOW[idx + 1] : null
  }

  return (
    <Layout title="Order Management" subtitle="Real-time tracker for all active and historical orders.">
      <div className="space-y-4">
        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200">
          {TABS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setTab(value)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                tab === value
                  ? 'border-brand-500 text-brand-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map(order => (
                <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-semibold text-gray-800">
                    #{`GP-${String(order.id).padStart(4, '0')}`}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{order.customer?.full_name ?? '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={order.status} /></td>
                  <td className="px-4 py-3 font-semibold">${Number(order.total_amount).toFixed(2)}</td>
                  <td className="px-4 py-3 text-gray-500">
                    {formatDistanceToNow(new Date(order.created_at), { addSuffix: true })}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setSelected(order)}
                      className="inline-flex items-center gap-1 text-brand-500 hover:text-brand-700 text-sm font-medium"
                    >
                      <Eye size={15} /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {orders.length === 0 && (
            <p className="text-center py-12 text-gray-400">No orders found.</p>
          )}
        </div>
      </div>

      {/* Order detail modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={`Order #GP-${String(selected?.id ?? 0).padStart(4, '0')}`} maxWidth="max-w-2xl">
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <StatusBadge status={selected.status} />
              <span className="text-sm text-gray-500 capitalize">{selected.order_type}</span>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase text-gray-400 mb-2">Order Items ({selected.items.length})</p>
              <div className="space-y-2">
                {selected.items.map(item => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>{item.quantity}x {item.product?.name ?? `Product #${item.product_id}`}</span>
                    <span className="font-semibold">${Number(item.subtotal).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-100 mt-3 pt-3 flex justify-between font-bold">
                <span>Total</span>
                <span>${Number(selected.total_amount).toFixed(2)}</span>
              </div>
            </div>

            {selected.customer && (
              <div>
                <p className="text-xs font-semibold uppercase text-gray-400 mb-2">Customer</p>
                <p className="text-sm">{selected.customer.full_name}</p>
                {selected.customer.phone_number && <p className="text-sm text-gray-500">{selected.customer.phone_number}</p>}
              </div>
            )}

            {selected.notes && (
              <div>
                <p className="text-xs font-semibold uppercase text-gray-400 mb-1">Notes</p>
                <p className="text-sm text-gray-600">{selected.notes}</p>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-2 pt-2">
              {nextStatus(selected) && (
                <Button loading={loading} onClick={() => updateStatus(selected, nextStatus(selected)!)}>
                  Mark as {nextStatus(selected)}
                </Button>
              )}
              {selected.status !== 'cancelled' && (
                <Button variant="danger" loading={loading} onClick={() => updateStatus(selected, 'cancelled')}>
                  Cancel Order
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  )
}
