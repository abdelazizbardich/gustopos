'use client'

import { useEffect, useState } from 'react'
import Header from '@/components/Layout/Header'
import api from '@/utils/api'
import type { DailySale, TopProduct } from '@/types'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts'
import { format } from 'date-fns'

export default function AnalyticsPage() {
  const [sales, setSales] = useState<DailySale[]>([])
  const [topProducts, setTopProducts] = useState<TopProduct[]>([])

  useEffect(() => {
    api.get('/analytics/sales/daily?days=30').then(r => setSales(r.data))
    api.get('/analytics/products/top?limit=10').then(r => setTopProducts(r.data))
  }, [])

  const formattedSales = sales.map(s => ({
    ...s,
    date: format(new Date(s.date), 'MMM d'),
  }))

  return (
    <>
      <Header title="Analytics" subtitle="Sales performance and insights." />
      <main className="flex-1 p-6 overflow-auto bg-gray-50">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card lg:col-span-2">
            <h3 className="font-semibold text-gray-900 mb-4">Revenue – Last 30 Days</h3>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={formattedSales}>
                <defs>
                  <linearGradient id="revenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#e84c3d" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#e84c3d" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => [`$${v.toFixed(2)}`, 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#e84c3d" fill="url(#revenue)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Orders Per Day</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={formattedSales}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="orders" fill="#e84c3d" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Top Selling Products</h3>
            <div className="space-y-3">
              {topProducts.map((p, i) => (
                <div key={p.id} className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-600 text-xs font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{p.name}</p>
                    <div className="mt-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-500 rounded-full"
                        style={{ width: `${topProducts[0] ? (p.total_sold / topProducts[0].total_sold) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-semibold text-gray-800">{p.total_sold} sold</p>
                    <p className="text-gray-400">${p.total_revenue.toFixed(0)}</p>
                  </div>
                </div>
              ))}
              {topProducts.length === 0 && <p className="text-center py-4 text-gray-400 text-sm">No data yet.</p>}
            </div>
          </div>
        </div>
      </main>
    </>
  )
}
