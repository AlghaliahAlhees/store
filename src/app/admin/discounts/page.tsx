'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAdminLang } from '@/lib/useAdminLang'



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

  const { isAr, toggleLang } = useAdminLang()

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
      <nav className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4 flex justify-between items-center flex-wrap gap-3">
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto">
          <span className="font-bold text-base sm:text-lg text-gray-900 shrink-0">
            {storeName || (isAr ? 'إدارة المتجر' : 'Store Admin')}
          </span>
          <Link href="/admin" className="text-sm font-medium text-gray-500 hover:text-black shrink-0">
            {isAr ? 'الطلبات' : 'Orders'}
          </Link>
          <Link href="/admin/products" className="text-sm font-medium text-gray-500 hover:text-black shrink-0">
            {isAr ? 'المنتجات' : 'Products'}
          </Link>
          <Link href="/admin/discounts" className="text-sm font-medium text-black border-b-2 border-black pb-1 shrink-0">
            {isAr ? 'أكواد الخصم' : 'Promo Codes'}
          </Link>
          <Link href="/admin/settings" className="text-sm font-medium text-gray-500 hover:text-black shrink-0">
            {isAr ? 'الإعدادات' : 'Settings & Payments'}
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleLang}
            className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-bold text-gray-800 hover:bg-gray-100 shrink-0"
          >
            {isAr ? 'English' : 'عربي'}
          </button>
          {storeSlug && (
            <Link href={`/s/${storeSlug}`} target="_blank" className="text-xs sm:text-sm text-blue-600 hover:underline font-medium shrink-0">
              {isAr ? 'عرض المتجر ↗' : 'View Live Store ↗'}
            </Link>
          )}
        </div>
      </nav>
      <main className="max-w-5xl mx-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm h-fit">
          <h2 className="text-lg font-bold text-gray-900 mb-4">
            {isAr ? 'إنشاء كود خصم' : 'Create Promo Code'}
          </h2>
          <form onSubmit={handleCreateCoupon} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {isAr ? 'اسم الكود' : 'Code Name'}
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                placeholder="e.g. SAVE15 or HALA20"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg uppercase font-mono text-gray-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {isAr ? 'نوع الخصم' : 'Type'}
                </label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 text-sm"
                >
                  <option value="percent">{isAr ? 'نسبة مئوية (%)' : 'Percentage (%)'}</option>
                  <option value="fixed">{isAr ? 'مبلغ ثابت (د.ك)' : 'Fixed (KWD)'}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {discountType === 'percent'
                    ? isAr
                      ? 'نسبة الخصم (%)'
                      : 'Percent Off'
                    : isAr
                    ? 'المبلغ (د.ك)'
                    : 'Amount (KWD)'}
                </label>
                <input
                  type="number"
                  dir="ltr"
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
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {isAr ? 'مدة الصلاحية' : 'Duration'}
              </label>
              <select
                value={daysValid}
                onChange={(e) => setDaysValid(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 text-sm"
              >
                <option value="1">{isAr ? '24 ساعة (يوم واحد)' : '24 Hours (1 Day)'}</option>
                <option value="3">{isAr ? '3 أيام' : '3 Days'}</option>
                <option value="7">{isAr ? '7 أيام' : '7 Days'}</option>
                <option value="30">{isAr ? '30 يوم' : '30 Days'}</option>
                <option value="never">{isAr ? 'بدون تاريخ انتهاء' : 'No Expiration'}</option>
              </select>
            </div>

                    <button
              type="submit"
              disabled={saving}
              className="w-full bg-black text-white py-2.5 rounded-lg font-medium hover:bg-gray-800 transition disabled:opacity-50"
            >
              {saving
                ? isAr
                  ? 'جاري الإنشاء...'
                  : 'Creating...'
                : isAr
                ? '+ إنشاء كود خصم'
                : '+ Create Promo Code'}
            </button>

          </form>
        </div>
        <div className="md:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-gray-900">
            {isAr
              ? `الأكواد النشطة والسابقة (${coupons.length})`
              : `Active & Past Codes (${coupons.length})`}
          </h2>
          {coupons.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-500">
              {isAr
                ? 'لا توجد أكواد خصم بعد. أنشئ كوداً من القائمة لمشاركته على انستغرام أو واتساب!'
                : 'No promo codes yet. Create one on the left to share on Instagram or WhatsApp!'}
            </div>
          ) : (
            <div className="space-y-3">
              {coupons.map((c) => {
                const isExpired = c.expires_at && new Date(c.expires_at) < new Date()
                return (
                  <div key={c.id} className="bg-white p-4 rounded-xl border border-gray-200 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span dir="ltr" className="font-mono font-bold text-base bg-gray-100 px-2.5 py-0.5 rounded text-gray-900">
                          {c.code}
                        </span>
                        <span className="text-sm font-semibold text-green-700">
                          {c.discount_type === 'percent'
                            ? isAr
                              ? `خصم ${c.discount_value}%`
                              : `${c.discount_value}% OFF`
                            : isAr
                            ? `خصم ${Number(c.discount_value).toFixed(3)} د.ك`
                            : `${Number(c.discount_value).toFixed(3)} KWD OFF`}
                        </span>
                        {isExpired && (
                          <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            {isAr ? 'منتهي' : 'EXPIRED'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {c.expires_at
                          ? isAr
                            ? `ينتهي في: ${new Date(c.expires_at).toLocaleDateString()}`
                            : `Expires: ${new Date(c.expires_at).toLocaleDateString()}`
                          : isAr
                          ? 'بدون تاريخ انتهاء'
                          : 'Never expires'}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => toggleActive(c)}
                        className={`text-xs px-3 py-1 rounded-full font-medium ${
                          c.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {c.is_active ? (isAr ? 'مفعل' : 'Active') : isAr ? 'متوقف' : 'Paused'}
                      </button>
                      <button onClick={() => handleDelete(c.id)} className="text-xs text-red-600 hover:underline">
                        {isAr ? 'حذف' : 'Delete'}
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
