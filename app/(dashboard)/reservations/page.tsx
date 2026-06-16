'use client'

import { useEffect, useState, useCallback } from 'react'
import Header from '@/components/Layout/Header'
import api from '@/utils/api'
import type { Reservation, ReservationStatus } from '@/types'
import StatusBadge from '@/components/ui/StatusBadge'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const STATUSES: { label: string; value: ReservationStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Completed', value: 'completed' },
]

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [tab, setTab] = useState<ReservationStatus | 'all'>('all')
  const [selected, setSelected] = useState<Reservation | null>(null)
  const [loading, setLoading] = useState(false)

  const fetchReservations = useCallback(async () => {
    const params = tab !== 'all' ? { status: tab } : {}
    const { data } = await api.get('/reservations', { params: { ...params, limit: 100 } })
    setReservations(data)
  }, [tab])

  useEffect(() => { fetchReservations() }, [fetchReservations])

  async function updateStatus(r: Reservation, status: ReservationStatus) {
    setLoading(true)
    try {
      await api.put(`/reservations/${r.id}`, { status })
      toast.success(`Reservation ${status}`)
      setSelected(null)
      fetchReservations()
    } catch { toast.error('Failed') } finally { setLoading(false) }
  }

  return (
    <>
      <Header title="Bookings" subtitle="Manage table reservations." />
      <main className="flex-1 p-6 overflow-auto bg-gray-50">
        <div className="flex gap-1 border-b border-gray-200 mb-4">
          {STATUSES.map(({ label, value }) => (
            <button key={value} onClick={() => setTab(value)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${tab === value ? 'border-brand-500 text-brand-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Guests</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {reservations.map(r => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-gray-700">#{r.id}</td>
                  <td className="px-4 py-3 text-gray-800">{r.customer?.full_name ?? '—'}</td>
                  <td className="px-4 py-3">{format(new Date(r.reservation_date + 'T00:00'), 'MMM d, yyyy')}</td>
                  <td className="px-4 py-3">{r.reservation_time}</td>
                  <td className="px-4 py-3">{r.guest_count}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3">
                    <button onClick={() => setSelected(r)} className="text-brand-500 hover:underline text-sm font-medium">View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {reservations.length === 0 && <p className="text-center py-12 text-gray-400">No reservations found.</p>}
        </div>
      </main>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={`Reservation #${selected?.id}`}>
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-xs text-gray-400 font-semibold uppercase">Customer</p><p className="mt-1">{selected.customer?.full_name}</p></div>
              <div><p className="text-xs text-gray-400 font-semibold uppercase">Status</p><div className="mt-1"><StatusBadge status={selected.status} /></div></div>
              <div><p className="text-xs text-gray-400 font-semibold uppercase">Date</p><p className="mt-1">{format(new Date(selected.reservation_date + 'T00:00'), 'MMMM d, yyyy')}</p></div>
              <div><p className="text-xs text-gray-400 font-semibold uppercase">Time</p><p className="mt-1">{selected.reservation_time}</p></div>
              <div><p className="text-xs text-gray-400 font-semibold uppercase">Guests</p><p className="mt-1">{selected.guest_count}</p></div>
              {selected.notes && <div className="col-span-2"><p className="text-xs text-gray-400 font-semibold uppercase">Notes</p><p className="mt-1">{selected.notes}</p></div>}
            </div>
            {selected.status === 'pending' && (
              <div className="flex gap-2 pt-2">
                <Button loading={loading} onClick={() => updateStatus(selected, 'confirmed')}>Confirm</Button>
                <Button variant="danger" loading={loading} onClick={() => updateStatus(selected, 'rejected')}>Reject</Button>
              </div>
            )}
            {selected.status === 'confirmed' && (
              <Button loading={loading} onClick={() => updateStatus(selected, 'completed')}>Mark Completed</Button>
            )}
          </div>
        )}
      </Modal>
    </>
  )
}
