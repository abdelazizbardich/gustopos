'use client'

import { useEffect, useState, useCallback } from 'react'
import Header from '@/components/Layout/Header'
import api from '@/utils/api'
import type { Category } from '@/types'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, GripVertical } from 'lucide-react'

interface CatForm { name: string; description: string; sort_order: string; active: boolean }
const EMPTY: CatForm = { name: '', description: '', sort_order: '0', active: true }

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [form, setForm] = useState<CatForm>(EMPTY)
  const [saving, setSaving] = useState(false)

  const fetchCategories = useCallback(async () => {
    const { data } = await api.get('/categories')
    setCategories(data)
  }, [])

  useEffect(() => { fetchCategories() }, [fetchCategories])

  function openNew() { setEditing(null); setForm(EMPTY); setModalOpen(true) }
  function openEdit(c: Category) {
    setEditing(c)
    setForm({ name: c.name, description: c.description ?? '', sort_order: String(c.sort_order), active: c.active })
    setModalOpen(true)
  }

  async function handleSave() {
    if (!form.name) return toast.error('Name is required')
    setSaving(true)
    try {
      const payload = { ...form, sort_order: parseInt(form.sort_order) || 0 }
      if (editing) { await api.put(`/categories/${editing.id}`, payload); toast.success('Category updated') }
      else { await api.post('/categories', payload); toast.success('Category created') }
      setModalOpen(false); fetchCategories()
    } catch { toast.error('Failed to save') } finally { setSaving(false) }
  }

  async function handleDelete(c: Category) {
    if (!confirm(`Delete "${c.name}"?`)) return
    try { await api.delete(`/categories/${c.id}`); toast.success('Deleted'); fetchCategories() }
    catch { toast.error('Failed to delete') }
  }

  async function handleToggle(c: Category) {
    try { await api.put(`/categories/${c.id}`, { active: !c.active }); fetchCategories() }
    catch { toast.error('Failed to update') }
  }

  return (
    <>
      <Header title="Categories" subtitle="Organize your menu into categories." />
      <main className="flex-1 p-6 overflow-auto bg-gray-50">
        <div className="flex justify-end mb-4">
          <Button onClick={openNew}><Plus size={16} />New Category</Button>
        </div>

        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <th className="px-4 py-3 w-6"></th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {categories.map(c => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-300"><GripVertical size={16} /></td>
                  <td className="px-4 py-3 font-semibold text-gray-800">{c.name}</td>
                  <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{c.description ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{c.product_count ?? 0}</td>
                  <td className="px-4 py-3 text-gray-600">{c.sort_order}</td>
                  <td className="px-4 py-3">
                    <div onClick={() => handleToggle(c)} className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer inline-flex ${c.active ? 'bg-brand-500' : 'bg-gray-300'}`}>
                      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${c.active ? 'translate-x-4' : 'translate-x-0.5'}`} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(c)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"><Pencil size={14} /></button>
                      <button onClick={() => handleDelete(c)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {categories.length === 0 && <p className="text-center py-12 text-gray-400">No categories yet.</p>}
        </div>
      </main>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Category' : 'New Category'}>
        <div className="space-y-3">
          <div>
            <label className="form-label">Name *</label>
            <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div>
            <label className="form-label">Description</label>
            <textarea className="form-input" rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div>
            <label className="form-label">Sort Order</label>
            <input type="number" className="form-input" value={form.sort_order} onChange={e => setForm(f => ({ ...f, sort_order: e.target.value }))} />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} />
            <span className="text-sm">Active</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button loading={saving} onClick={handleSave}>{editing ? 'Update' : 'Create'}</Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
