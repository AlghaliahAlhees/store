'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const SUPER_ADMIN_EMAIL = 'laveercn@gmail.com'

interface StoreRow {
  id: string
  name: string
  slug: string
  admin_email: string
  store_type?: 'retail' | 'booking' | null
  custom_domain?: string | null
  is_subscribed: boolean
  is_suspended: boolean
  trial_ends_at: string
  created_at: string
}

export default function SuperAdminPanel() {
  const [stores, setStores] = useState<StoreRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Manage / Edit Store Modal State
  const [editingStore, setEditingStore] = useState<StoreRow | null>(null)
  const [editDate, setEditDate] = useState('')
  const [saving, setSaving] = useState(false)

  // Create New Store Modal State
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newName, setNewName] = useState('')
  const [newSlug, setNewSlug] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newStoreType, setNewStoreType] = useState<'retail' | 'booking'>('retail')
  const [newDays, setNewDays] = useState('14')
  const [newIsSubscribed, setNewIsSubscribed] = useState(false)
  const [creatingStore, setCreatingStore] = useState(false)

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    verifySuperAdmin()
  }, [])

  const verifySuperAdmin = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.email?.toLowerCase() !== SUPER_ADMIN_EMAIL.toLowerCase()) {
      router.push('/admin')
      return
    }
    loadAllStores()
  }

  const loadAllStores = async () => {
    const { data } = await supabase
      .from('stores')
      .select('*')
      .order('created_at', { ascending: false })
    if (data) setStores(data)
    setLoading(false)
  }

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreatingStore(true)

    try {
      const res = await fetch('/api/super-admin/create-store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeName: newName,
          slug: newSlug,
          ownerEmail: newEmail,
          ownerPassword: newPassword,
          storeType: newStoreType,
          days: Number(newDays),
          isSubscribed: newIsSubscribed,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        alert(data.error || 'Could not create store')
      } else {
        setShowCreateModal(false)
        setNewName('')
        setNewSlug('')
        setNewEmail('')
        setNewPassword('')
        setNewStoreType('retail')
        setNewDays('14')
        setNewIsSubscribed(false)
        loadAllStores()
      }
    } catch {
      alert('Network error creating store')
    }
    setCreatingStore(false)
  }
  const openManageModal = (s: StoreRow) => {
    setEditingStore({ ...s })
    const isoDate = s.trial_ends_at ? new Date(s.trial_ends_at).toISOString().split('T')[0] : ''
    setEditDate(isoDate)
  }

  const addMonthsToDate = (months: number) => {
    const base =
      editingStore?.is_subscribed && editDate && new Date(editDate) > new Date()
        ? new Date(editDate)
        : new Date()
    base.setMonth(base.getMonth() + months)
    setEditDate(base.toISOString().split('T')[0])
    if (editingStore) {
      setEditingStore({ ...editingStore, is_subscribed: true, is_suspended: false })
    }
  }

  const handleSaveStoreChanges = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStore) return
    setSaving(true)

    const endOfDayIso = editDate
      ? new Date(`${editDate}T23:59:59`).toISOString()
      : editingStore.trial_ends_at

    const { error } = await supabase
      .from('stores')
      .update({
        name: editingStore.name.trim(),
        slug: editingStore.slug.toLowerCase().trim(),
        admin_email: editingStore.admin_email.trim(),
        custom_domain: editingStore.custom_domain?.toLowerCase().trim() || null,
        is_subscribed: editingStore.is_subscribed,
        is_suspended: editingStore.is_suspended,
        trial_ends_at: endOfDayIso,
      })
      .eq('id', editingStore.id)

    setSaving(false)
    if (error) {
      alert('Error updating store: ' + error.message)
    } else {
      setEditingStore(null)
      loadAllStores()
    }
  }

  const handleDeleteStore = async (s: StoreRow) => {
    if (!confirm(`Permanently delete "${s.name}" and all its products/orders? This cannot be undone.`)) return

    const { error } = await supabase.from('stores').delete().eq('id', s.id)
    if (error) {
      alert('Delete failed: ' + error.message)
    } else {
      setEditingStore(null)
      loadAllStores()
    }
  }

  const filtered = stores.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.slug.toLowerCase().includes(search.toLowerCase()) ||
      s.admin_email?.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div className="min-h-screen flex items-center justify-center">Checking access...</div>


  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8 overflow-x-hidden">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Platform Super Admin</h1>
            <p className="text-xs text-gray-500">Full control over all stores & subscriptions</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="bg-black text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold hover:bg-gray-800 transition"
            >
              + Create New Store
            </button>
            <Link href="/admin" className="text-xs sm:text-sm font-medium text-blue-600 hover:underline">
              ← Back to My Store
            </Link>
          </div>
        </div>

        {/* Platform Summary */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-200">
            <p className="text-[11px] sm:text-xs text-gray-500">Total Stores</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">{stores.length}</p>
          </div>
          <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-200">
            <p className="text-[11px] sm:text-xs text-emerald-600">Paid / Active</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
              {stores.filter((s) => s.is_subscribed && !s.is_suspended).length}
            </p>
          </div>
          <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-200">
            <p className="text-[11px] sm:text-xs text-red-600">Expired / Stopped</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
              {stores.filter((s) => s.is_suspended || new Date(s.trial_ends_at) < new Date()).length}
            </p>
          </div>
        </div>

        <input
          type="text"
          placeholder="Search store name, slug, or owner email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-base sm:text-sm text-gray-900"
        />

        {/* MOBILE CARD VIEW */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {filtered.map((s) => {
            const isExpired = new Date(s.trial_ends_at) < new Date()
            return (
              <div key={s.id} className="bg-white p-4 rounded-xl border border-gray-200 space-y-3 shadow-2xs">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-base text-gray-900">{s.name}</span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 uppercase">
                        {s.store_type === 'booking' ? 'Booking' : 'Retail'}
                      </span>
                    </div>
                    <Link href={`/s/${s.slug}`} target="_blank" className="text-xs text-blue-600 hover:underline">
                      /s/{s.slug} ↗
                    </Link>
                    <p className="text-xs text-gray-500 mt-1">{s.admin_email}</p>
                  </div>

                  <div className="text-right shrink-0">
                    {s.is_suspended ? (
                      <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full">SUSPENDED</span>
                    ) : isExpired ? (
                      <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full">EXPIRED</span>
                    ) : (
                      <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {s.is_subscribed ? 'SUBSCRIBED' : 'FREE TRIAL'}
                      </span>
                    )}
                    <p className="text-[11px] text-gray-400 mt-1">
                      Until: {new Date(s.trial_ends_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-gray-100 text-xs">
                  <button
                    onClick={() => openManageModal(s)}
                    className="flex-1 bg-black text-white py-2 rounded-lg font-semibold"
                  >
                    Manage / Edit
                  </button>
                  <button
                    onClick={() => handleDeleteStore(s)}
                    className="px-4 py-2 border border-red-200 text-red-600 rounded-lg font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* DESKTOP TABLE VIEW */}
        <div className="hidden md:block bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50 border-b text-xs uppercase text-gray-500">
                <th className="p-4">Store</th>
                <th className="p-4">Owner Email</th>
                <th className="p-4">Status / Expiry</th>
                <th className="p-4">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((s) => {
                const isExpired = new Date(s.trial_ends_at) < new Date()
                return (
                  <tr key={s.id}>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">{s.name}</span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 uppercase">
                          {s.store_type === 'booking' ? 'Booking' : 'Retail'}
                        </span>
                      </div>
                      <Link href={`/s/${s.slug}`} target="_blank" className="text-xs text-blue-600 hover:underline">
                        /s/{s.slug} ↗
                      </Link>
                    </td>
                    <td className="p-4 text-xs text-gray-600">{s.admin_email}</td>
                    <td className="p-4 text-xs">
                      {s.is_suspended ? (
                        <span className="bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded-full">SUSPENDED</span>
                      ) : isExpired ? (
                        <span className="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">EXPIRED</span>
                      ) : (
                        <span className="bg-emerald-100 text-emerald-700 font-bold px-2 py-0.5 rounded-full">
                          {s.is_subscribed ? 'SUBSCRIBED' : 'FREE TRIAL'}
                        </span>
                      )}
                      <div className="text-gray-400 mt-1">
                        Until: {new Date(s.trial_ends_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          onClick={() => openManageModal(s)}
                          className="bg-black text-white px-3.5 py-1.5 rounded-lg font-semibold hover:bg-gray-800"
                        >
                          Manage / Edit
                        </button>
                        <button
                          onClick={() => handleDeleteStore(s)}
                          className="px-3 py-1.5 border border-red-200 text-red-600 rounded-lg font-medium hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>


      {/* CREATE NEW STORE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-gray-900">Create New Client Store</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-gray-800 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateStore} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Store / Business Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value)
                    setNewSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-|-$/g, '')
                    )
                  }}
                  placeholder="e.g. Glow Salon Kuwait"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Store URL Slug</label>
                <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
                  <span className="bg-gray-50 px-2.5 py-2 text-xs text-gray-500 border-r">/s/</span>
                  <input
                    type="text"
                    required
                    value={newSlug}
                    onChange={(e) => setNewSlug(e.target.value)}
                    placeholder="glow-salon"
                    className="flex-1 px-3 py-2 text-gray-900 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Business Type</label>
                <select
                  value={newStoreType}
                  onChange={(e) => setNewStoreType(e.target.value as 'retail' | 'booking')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                >
                  <option value="retail">Retail Store (Products & Delivery)</option>
                  <option value="booking">Booking & Appointments (Services)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Owner Login Email</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="owner@example.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Owner Password (min 6 chars)</label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="TempPass123"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Plan Type</label>
                  <select
                    value={newIsSubscribed ? 'paid' : 'trial'}
                    onChange={(e) => setNewIsSubscribed(e.target.value === 'paid')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                  >
                    <option value="trial">Free Trial</option>
                    <option value="paid">Subscribed (Paid)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Duration (Days)</label>
                  <select
                    value={newDays}
                    onChange={(e) => setNewDays(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                  >
                    <option value="14">14 Days</option>
                    <option value="30">30 Days (1 Month)</option>
                    <option value="90">90 Days (3 Months)</option>
                    <option value="365">365 Days (1 Year)</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingStore}
                  className="flex-1 py-2.5 bg-black text-white rounded-lg text-sm font-semibold hover:bg-gray-800 disabled:opacity-50"
                >
                  {creatingStore ? 'Creating...' : 'Create Store'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

              {editingStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-gray-900">Manage: {editingStore.name}</h3>
              <button onClick={() => setEditingStore(null)} className="text-gray-400 hover:text-gray-800 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveStoreChanges} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Store Name</label>
                <input
                  type="text"
                  required
                  value={editingStore.name}
                  onChange={(e) => setEditingStore({ ...editingStore, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Store URL Slug</label>
                  <input
                    type="text"
                    required
                    value={editingStore.slug}
                    onChange={(e) => setEditingStore({ ...editingStore, slug: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-xs text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Owner / Contact Email</label>
                  <input
                    type="email"
                    required
                    value={editingStore.admin_email}
                    onChange={(e) => setEditingStore({ ...editingStore, admin_email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs text-gray-900"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Custom Domain <span className="text-gray-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. theirbrand.com"
                    value={editingStore.custom_domain || ''}
                    onChange={(e) => setEditingStore({ ...editingStore, custom_domain: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-xs text-gray-900"
                  />
                </div>
              </div>

              <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 space-y-2.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-gray-800">Active / Subscribed Until</label>
                  <div className="flex gap-1.5 text-[11px] font-semibold text-gray-900">
                    <button type="button" onClick={() => addMonthsToDate(1)} className="px-2.5 py-1 bg-white border border-gray-300 rounded-md hover:bg-gray-100">
                      +1 Mo
                    </button>
                    <button type="button" onClick={() => addMonthsToDate(6)} className="px-2.5 py-1 bg-white border border-gray-300 rounded-md hover:bg-gray-100">
                      +6 Mo
                    </button>
                    <button type="button" onClick={() => addMonthsToDate(12)} className="px-2.5 py-1 bg-white border border-gray-300 rounded-md hover:bg-gray-100">
                      +1 Yr
                    </button>
                  </div>
                </div>

                <input
                  type="date"
                  required
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-900"
                />

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-gray-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingStore.is_subscribed}
                      onChange={(e) => setEditingStore({ ...editingStore, is_subscribed: e.target.checked })}
                      className="w-4 h-4 accent-black"
                    />
                    <span>Paid Subscriber</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs font-medium text-red-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingStore.is_suspended}
                      onChange={(e) => setEditingStore({ ...editingStore, is_suspended: e.target.checked })}
                      className="w-4 h-4 accent-red-600"
                    />
                    <span>Suspend Store</span>
                  </label>
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setEditingStore(null)}
                  className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-black text-white rounded-lg text-sm font-semibold hover:bg-gray-800"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
