import { useEffect, useState, useCallback } from 'react'
import Layout from '@/components/Layout/Layout'
import api from '@/utils/api'
import type { Product, Category } from '@/types'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Upload } from 'lucide-react'

interface ProductForm {
  name: string; description: string; price: string; category_id: string; available: boolean
}

const EMPTY: ProductForm = { name: '', description: '', price: '', category_id: '', available: true }

export default function MenuItems() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductForm>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [uploadingId, setUploadingId] = useState<number | null>(null)

  const fetchAll = useCallback(async () => {
    const [p, c] = await Promise.all([
      api.get('/products', { params: { limit: 200 } }),
      api.get('/categories'),
    ])
    setProducts(p.data)
    setCategories(c.data)
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  function openNew() {
    setEditing(null)
    setForm(EMPTY)
    setModalOpen(true)
  }

  function openEdit(p: Product) {
    setEditing(p)
    setForm({ name: p.name, description: p.description ?? '', price: String(p.price), category_id: String(p.category_id), available: p.available })
    setModalOpen(true)
  }

  async function handleSave() {
    if (!form.name || !form.price || !form.category_id) return toast.error('Fill all required fields')
    setSaving(true)
    try {
      const payload = { ...form, price: parseFloat(form.price), category_id: parseInt(form.category_id) }
      if (editing) {
        await api.put(`/products/${editing.id}`, payload)
        toast.success('Product updated')
      } else {
        await api.post('/products', payload)
        toast.success('Product created')
      }
      setModalOpen(false)
      fetchAll()
    } catch {
      toast.error('Failed to save product')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(p: Product) {
    if (!confirm(`Delete "${p.name}"?`)) return
    try {
      await api.delete(`/products/${p.id}`)
      toast.success('Product deleted')
      fetchAll()
    } catch {
      toast.error('Failed to delete')
    }
  }

  async function handleToggle(p: Product) {
    try {
      await api.put(`/products/${p.id}`, { available: !p.available })
      fetchAll()
    } catch {
      toast.error('Failed to update availability')
    }
  }

  async function handleImageUpload(p: Product, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingId(p.id)
    try {
      const fd = new FormData()
      fd.append('file', file)
      await api.post(`/products/${p.id}/image`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('Image uploaded')
      fetchAll()
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploadingId(null)
    }
  }

  const total = products.length
  const active = products.filter(p => p.available).length
  const outOfStock = products.filter(p => !p.available).length

  return (
    <Layout title="Menu Items" subtitle="Manage your restaurant offerings and pricing.">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Products', value: total },
          { label: 'Active Now', value: active },
          { label: 'Out of Stock', value: outOfStock },
          { label: 'Best Seller', value: products[0]?.name ?? '—' },
        ].map(({ label, value }) => (
          <div key={label} className="card py-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">{label}</p>
            <p className="text-xl font-bold text-gray-900 mt-1 truncate">{value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <input
          className="form-input flex-1 max-w-xs"
          placeholder="Search menu items..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={() => {/* CSV export */ toast('Coming soon')}}>
            Export CSV
          </Button>
          <Button onClick={openNew}><Plus size={16} /> Add New Product</Button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map(p => (
          <div key={p.id} className="card p-0 overflow-hidden group">
            <div className="relative h-44 bg-gray-100">
              {p.image_url ? (
                <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-300 text-4xl">🍽️</div>
              )}
              {!p.available && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">OUT OF STOCK</span>
                </div>
              )}
              {p.category && (
                <span className="absolute top-2 left-2 bg-white/90 text-xs font-semibold px-2 py-0.5 rounded">
                  {p.category.name}
                </span>
              )}
            </div>
            <div className="p-4">
              <div className="flex justify-between items-start">
                <h4 className="font-semibold text-gray-900 text-sm leading-tight">{p.name}</h4>
                <span className="text-brand-500 font-bold text-sm ml-2">${Number(p.price).toFixed(2)}</span>
              </div>
              <p className="text-xs text-gray-500 mt-1 line-clamp-2">{p.description}</p>
              <div className="flex items-center justify-between mt-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <div
                    onClick={() => handleToggle(p)}
                    className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${p.available ? 'bg-brand-500' : 'bg-gray-300'}`}
                  >
                    <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${p.available ? 'translate-x-4' : 'translate-x-0.5'}`} />
                  </div>
                </label>
                <div className="flex gap-1">
                  <label className="p-1.5 rounded hover:bg-gray-100 cursor-pointer text-gray-400 hover:text-gray-600">
                    <Upload size={14} />
                    <input type="file" accept="image/*" className="hidden" onChange={e => handleImageUpload(p, e)} disabled={uploadingId === p.id} />
                  </label>
                  <button onClick={() => openEdit(p)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => handleDelete(p)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Add Item card */}
        <button
          onClick={openNew}
          className="border-2 border-dashed border-gray-200 rounded-xl h-64 flex flex-col items-center justify-center text-gray-400 hover:border-brand-300 hover:text-brand-500 transition-colors group"
        >
          <Plus size={32} className="mb-2" />
          <span className="text-sm font-medium">Add Item</span>
          <span className="text-xs mt-1">Quickly add a new product to your menu.</span>
        </button>
      </div>

      <p className="text-xs text-gray-400 mt-4">Showing 1 to {filtered.length} of {total} results</p>

      {/* Create/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Product' : 'New Product'}>
        <div className="space-y-3">
          <div>
            <label className="form-label">Name *</label>
            <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Margherita Pizza" />
          </div>
          <div>
            <label className="form-label">Description</label>
            <textarea className="form-input" rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Price *</label>
              <input type="number" step="0.01" min="0" className="form-input" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} placeholder="0.00" />
            </div>
            <div>
              <label className="form-label">Category *</label>
              <select className="form-input" value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))}>
                <option value="">Select…</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.available} onChange={e => setForm(f => ({ ...f, available: e.target.checked }))} className="rounded" />
            <span className="text-sm">Available</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button loading={saving} onClick={handleSave}>{editing ? 'Update' : 'Create'}</Button>
          </div>
        </div>
      </Modal>
    </Layout>
  )
}
