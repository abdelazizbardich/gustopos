'use client'

import { useEffect, useState } from 'react'
import Header from '@/components/Layout/Header'
import api from '@/utils/api'
import type { DashboardStats, Order } from '@/types'
import { ShoppingBag, DollarSign, Zap, Clock } from 'lucide-react'
import StatusBadge from '@/components/ui/StatusBadge'
import { formatDistanceToNow } from 'date-fns'
import Link from 'next/link'

function StatCard({ icon: Icon, label, value, color, delta }: {
  icon: React.ElementType; label: string; value: string | number; color: string; delta?: string
}) {
  return (
    <div className="card flex items-start gap-4">
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
        {delta && <p className="text-xs text-green-600 mt-1 font-medium">{delta}</p>}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentOrders, setRecentOrders] = useState<Order[]>([])

  useEffect(() => {
    api.get('/analytics/dashboard').then(r => setStats(r.data))
    api.get('/orders?limit=6').then(r => setRecentOrders(r.data))
  }, [])

  return (
    <>
      <Header title="Dashboard Overview" />
      <main className="flex-1 p-6 overflow-auto bg-gray-50">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <StatCard icon={ShoppingBag} label="Today's Orders" value={stats?.orders_today ?? '—'} color="bg-brand-500" delta="+12%" />
          <StatCard icon={DollarSign} label="Revenue" value={stats ? `$${stats.revenue_today.toFixed(2)}` : '—'} color="bg-indigo-500" delta="+8%" />
          <StatCard icon={Zap} label="Active Orders" value={stats?.active_orders ?? '—'} color="bg-green-500" />
          <StatCard icon={Clock} label="Reservations Today" value={stats?.reservations_today ?? '—'} color="bg-amber-500" />
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Recent Activity</h3>
            <Link href="/orders" className="text-sm text-brand-500 hover:underline font-medium">View All Orders</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide border-b border-gray-100">
                  <th className="pb-3 pr-4">Order ID</th>
                  <th className="pb-3 pr-4">Customer</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Items</th>
                  <th className="pb-3 pr-4">Amount</th>
                  <th className="pb-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentOrders.map(order => (
                  <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3 pr-4 font-mono text-gray-700 font-medium">#{`GP-${String(order.id).padStart(4, '0')}`}</td>
                    <td className="py-3 pr-4 text-gray-800">{order.customer?.full_name ?? '—'}</td>
                    <td className="py-3 pr-4"><StatusBadge status={order.status} /></td>
                    <td className="py-3 pr-4 text-gray-600">{order.items.length} items</td>
                    <td className="py-3 pr-4 font-semibold text-gray-900">${Number(order.total_amount).toFixed(2)}</td>
                    <td className="py-3 text-gray-500">{formatDistanceToNow(new Date(order.created_at), { addSuffix: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {recentOrders.length === 0 && (
              <p className="text-center py-8 text-gray-400 text-sm">No orders yet.</p>
            )}
          </div>
        </div>
      </main>
    </>
  )
}
