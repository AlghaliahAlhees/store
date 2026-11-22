'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface Coupon {
  id: string
  code: string
  discount_type: 'percent' | 'fixed'
  discount_value: number
  is_active: boolean
  expires_at: string | null
}

export default function AdminDiscounts() {
  const [storeId, setStoreId] = useState('')
  const [storeName, setStoreName] = useState('')
  const [storeSlug, setStoreSlug] = useState('')
  const [coupons, setCoupons] = useState<Coupon[]>([])

  const [code, setCode] = useState('')
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent')
  const [discountValue, setDiscountValue] = useState('')
  const [daysValid, setDaysValid] = useState('7')
  const [saving, setSaving] = useState(false)

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    initDiscounts()
  }, [])

  const initDiscounts = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/admin/login')
      return
    }

    const { data: store } = await supabase
      .from('stores')
      .select('id, name, slug')
      .eq('owner_id', user.id)
      .single()

    if (!store) {
      router.push('/admin/setup')
      return
    }

    setStoreId(store.id)
    setStoreName(store.name)
    setStoreSlug(store.slug)
    fetchCoupons(store.id)
  }

  const fetchCoupons = async (sId: string) => {
    const { data } = await supabase
      .from('coupons')
      .select('*')
      .eq('store_id', sId)
      .order('created_at', { ascending: false })
    if (data) setCoupons(data)
  }

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!storeId) return
    setSaving(true)

    let expiresAt: string | null = null
    if (daysValid !== 'never') {
      const date = new Date()
      date.setDate(date.getDate() + parseInt(daysValid))
      expiresAt = date.toISOString()
    }

    const { error } = await supabase.from('coupons').insert([
      {
        store_id: storeId,
        code: code.trim().toUpperCase(),
        discount_type: discountType,
        discount_value: parseFloat(discountValue),
        expires_at: expiresAt,
      },
    ])

    setSaving(false)
    if (error) {
      alert(error.code === '23505' ? 'That promo code already exists!' : error.message)
    } else {
      setCode('')
      setDiscountValue('')
      fetchCoupons(storeId)
    }
  }

  const toggleActive = async (coupon: Coupon) => {
    await supabase
      .from('coupons')
      .update({ is_active: !coupon.is_active })
      .eq('id', coupon.id)
    fetchCoupons(storeId)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this promo code?')) return
    await supabase.from('coupons').delete().eq('id', id)
    fetchCoupons(storeId)
  }
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center flex-wrap gap-4">
        <div className="flex items-center space-x-6">
          <span className="font-bold text-lg text-gray-900">{storeName || 'Store Admin'}</span>
          <Link href="/admin" className="text-sm font-medium text-gray-500 hover:text-black">
            Orders
          </Link>
          <Link href="/admin/products" className="text-sm font-medium text-gray-500 hover:text-black">
            Products
          </Link>
          <Link href="/admin/discounts" className="text-sm font-medium text-black border-b-2 border-black pb-1">
            Promo Codes
          </Link>
          <Link href="/admin/settings" className="text-sm font-medium text-gray-500 hover:text-black">
            Settings & Payments
          </Link>
        </div>
        {storeSlug && (
          <Link href={`/s/${storeSlug}`} target="_blank" className="text-sm text-blue-600 hover:underline">
            View Live Store ↗
          </Link>
        )}
      </nav>

      <main className="max-w-5xl mx-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm h-fit">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Create Promo Code</h2>
          <form onSubmit={handleCreateCoupon} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Code Name</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                placeholder="e.g. SAVE15 or HALA20"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg uppercase font-mono text-gray-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 text-sm"
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="fixed">Fixed (KWD)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {discountType === 'percent' ? 'Percent Off' : 'Amount (KWD)'}
                </label>
                <input
                  type="number"
                  step={discountType === 'percent' ? '1' : '0.001'}
                  required
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  placeholder={discountType === 'percent' ? '15' : '2.000'}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duration</label>
              <select
                value={daysValid}
                onChange={(e) => setDaysValid(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 text-sm"
              >
                <option value="1">24 Hours (1 Day)</option>
                <option value="3">3 Days</option>
                <option value="7">7 Days</option>
                <option value="30">30 Days</option>
                <option value="never">No Expiration</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-black text-white py-2.5 rounded-lg font-medium hover:bg-gray-800 transition disabled:opacity-50"
            >
              {saving ? 'Creating...' : '+ Create Promo Code'}
            </button>
          </form>
        </div>

        <div className="md:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Active & Past Codes ({coupons.length})</h2>
          {coupons.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-500">
              No promo codes yet. Create one on the left to share on Instagram or WhatsApp!
            </div>
          ) : (
            <div className="space-y-3">
              {coupons.map((c) => {
                const isExpired = c.expires_at && new Date(c.expires_at) < new Date()
                return (
                  <div key={c.id} className="bg-white p-4 rounded-xl border border-gray-200 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-base bg-gray-100 px-2.5 py-0.5 rounded text-gray-900">
                          {c.code}
                        </span>
                        <span className="text-sm font-semibold text-green-700">
                          {c.discount_type === 'percent'
                            ? `${c.discount_value}% OFF`
                            : `${Number(c.discount_value).toFixed(3)} KWD OFF`}
                        </span>
                        {isExpired && (
                          <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            EXPIRED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {c.expires_at ? `Expires: ${new Date(c.expires_at).toLocaleDateString()}` : 'Never expires'}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => toggleActive(c)}
                        className={`text-xs px-3 py-1 rounded-full font-medium ${
                          c.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {c.is_active ? 'Active' : 'Paused'}
                      </button>
                      <button onClick={() => handleDelete(c.id)} className="text-xs text-red-600 hover:underline">
                        Delete
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
