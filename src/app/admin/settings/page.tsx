'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAdminLang } from '@/lib/useAdminLang'


export default function AdminSettings() {
  const KUWAIT_AREAS = [
  { key: 'Capital', en: 'Capital (Al Asimah)', ar: 'العاصمة' },
  { key: 'Hawalli', en: 'Hawalli', ar: 'حولي' },
  { key: 'Farwaniya', en: 'Farwaniya', ar: 'الفروانية' },
  { key: 'Mubarak Al-Kabeer', en: 'Mubarak Al-Kabeer', ar: 'مبارك الكبير' },
  { key: 'Ahmadi', en: 'Ahmadi', ar: 'الأحمدي' },
  { key: 'Jahra', en: 'Jahra', ar: 'الجهراء' },
]



  const [storeType, setStoreType] = useState<'retail' | 'booking'>('retail')
  const [openHour, setOpenHour] = useState('10')
  const [closeHour, setCloseHour] = useState('22')
  const [slotMinutes, setSlotMinutes] = useState('60')

// Inside state:
const [deliveryRates, setDeliveryRates] = useState<Record<string, string>>({})
const { isAr, toggleLang } = useAdminLang()

  const [storeId, setStoreId] = useState('')
  const [storeName, setStoreName] = useState('')
  const [storeSlug, setStoreSlug] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [mfToken, setMfToken] = useState('')
  const [mfIsLive, setMfIsLive] = useState(false)
  const [allowCod, setAllowCod] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState(false)
  const [brandColor, setBrandColor] = useState('#18352E')
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [deliveryFee, setDeliveryFee] = useState('0')
  const [freeDeliveryAbove, setFreeDeliveryAbove] = useState('')

  const router = useRouter()
  const supabase = createClient()
  const [newPassword, setNewPassword] = useState('')

const handlePasswordChange = async () => {
  if (newPassword.length < 6) {
    alert('Password must be at least 6 characters.')
    return
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) {
    alert('Error updating password: ' + error.message)
  } else {
    alert('Password updated successfully!')
    setNewPassword('')
  }
}


  useEffect(() => {
    loadSettings()
  }, [])

   const loadSettings = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/admin/login')
      return
    }

    const { data: store } = await supabase
      .from('stores')
      .select('*')
      .eq('owner_id', user.id)
      .single()

    if (!store) {
      router.push('/admin/setup')
      return
    }

    setStoreId(store.id)
    setStoreName(store.name)
    setStoreSlug(store.slug)
    setAdminEmail(store.admin_email || '')
    setMfToken(store.myfatoorah_token || '')
    setMfIsLive(store.myfatoorah_is_live || false)
    setAllowCod(store.allow_cod ?? true)
    setBrandColor(store.brand_color || '#18352E')
    setWhatsappNumber(store.whatsapp_number || '')
    setDeliveryFee(store.delivery_fee != null ? String(store.delivery_fee) : '0')
    setFreeDeliveryAbove(store.free_delivery_above != null ? String(store.free_delivery_above) : '')
    setStoreType(store.store_type === 'booking' ? 'booking' : 'retail')
    setOpenHour(store.open_hour != null ? String(store.open_hour) : '10')
    setCloseHour(store.close_hour != null ? String(store.close_hour) : '22')
    setSlotMinutes(store.slot_minutes != null ? String(store.slot_minutes) : '60')

    if (store.delivery_rates) {
      const formatted: Record<string, string> = {}
      for (const [k, v] of Object.entries(store.delivery_rates)) {
        if (v !== null && v !== undefined) formatted[k] = Number(v).toFixed(3)
      }
      setDeliveryRates(formatted)
    }
  }


   const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSavedMsg(false)

    const customRates: Record<string, number> = {}
    for (const area of KUWAIT_AREAS) {
      const raw = deliveryRates[area.key]
      if (raw !== undefined && raw.trim() !== '' && !isNaN(Number(raw))) {
        customRates[area.key] = Number(raw)
      }
    }

    const { error } = await supabase
      .from('stores')
      .update({
        name: storeName,
        admin_email: adminEmail,
        brand_color: brandColor,
        whatsapp_number: whatsappNumber.trim(),
        delivery_fee: parseFloat(deliveryFee) || 0,
        free_delivery_above: freeDeliveryAbove ? parseFloat(freeDeliveryAbove) : null,
        delivery_rates: customRates,
        myfatoorah_token: mfToken.trim(),
        myfatoorah_is_live: mfIsLive,
        allow_cod: allowCod,
                store_type: storeType,
        open_hour: parseInt(openHour) || 10,
        close_hour: parseInt(closeHour) || 22,
        slot_minutes: parseInt(slotMinutes) || 60,

      })
      .eq('id', storeId)

    setSaving(false)
    if (error) {
      alert('Error saving settings: ' + error.message)
    } else {
      setSavedMsg(true)
      setTimeout(() => setSavedMsg(false), 3000)
    }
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
          <Link href="/admin/discounts" className="text-sm font-medium text-gray-500 hover:text-black shrink-0">
            {isAr ? 'أكواد الخصم' : 'Promo Codes'}
          </Link>
          <Link href="/admin/settings" className="text-sm font-medium text-black border-b-2 border-black pb-1 shrink-0">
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

      <main className="max-w-2xl mx-auto p-6">
        <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm">
          <h1 className="text-xl font-bold text-gray-900 mb-1">
            {isAr ? 'إعدادات المتجر والدفع' : 'Store & Payment Settings'}
          </h1>
          <p className="text-sm text-gray-500 mb-6">
            {isAr
              ? 'اربط حساب ماي فاتورة الخاص بك لاستقبال مدفوعات كي نت، آبل باي، والبطاقات البنكية.'
              : 'Connect your MyFatoorah account to accept KNET, Apple Pay, and Cards.'}
          </p>

          {savedMsg && (
            <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm mb-4 font-medium">
              {isAr ? 'تم حفظ الإعدادات بنجاح!' : 'Settings saved successfully!'}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {isAr ? 'اسم المتجر' : 'Store Name'}
              </label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
              />
            </div>

                        <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {isAr ? 'نوع النشاط' : 'Business Type'}
              </label>
              <select
                value={storeType}
                onChange={(e) => setStoreType(e.target.value as 'retail' | 'booking')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
              >
                <option value="retail">{isAr ? 'متجر منتجات (توصيل)' : 'Retail Store (Delivery)'}</option>
                <option value="booking">{isAr ? 'حجوزات ومواعيد (خدمات)' : 'Booking & Appointments (Services)'}</option>
              </select>
            </div>


            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {isAr ? 'البريد الإلكتروني لإشعارات الطلبات' : 'Order Notification Email'}
              </label>
              <input
                type="email"
                dir="ltr"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {isAr ? 'لون هوية المتجر' : 'Brand Header Color'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="w-10 h-10 rounded cursor-pointer border border-gray-300"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono uppercase text-gray-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {isAr ? 'واتساب خدمة العملاء' : 'WhatsApp Support'}{' '}
                  <span className="text-xs text-gray-400">
                    {isAr ? '(اختياري)' : '(Optional)'}
                  </span>
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="96599999999"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                />
              </div>
            </div>

            {storeType === 'retail' ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {isAr ? 'رسوم التوصيل الافتراضية (د.ك)' : 'Delivery Fee (KWD)'}
                    </label>
                    <input
                      type="number"
                      dir="ltr"
                      step="0.001"
                      min="0"
                      value={deliveryFee}
                      onChange={(e) => setDeliveryFee(e.target.value)}
                      placeholder="2.000"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                    />
                    <p className="text-[11px] text-gray-400 mt-1">
                      {isAr
                        ? 'ضعه 0 للتوصيل المجاني لجميع الطلبات.'
                        : 'Set to 0 for free delivery on all orders.'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {isAr ? 'توصيل مجاني للطلبات فوق (د.ك)' : 'Free Delivery Above (KWD)'}{' '}
                      <span className="text-xs text-gray-400">
                        {isAr ? '(اختياري)' : '(Optional)'}
                      </span>
                    </label>
                    <input
                      type="number"
                      dir="ltr"
                      step="0.001"
                      min="0"
                      value={freeDeliveryAbove}
                      onChange={(e) => setFreeDeliveryAbove(e.target.value)}
                      placeholder="20.000"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                    />
                    <p className="text-[11px] text-gray-400 mt-1">
                      {isAr
                        ? 'اتركه فارغاً إذا لم يكن هناك حد أدنى للتوصيل المجاني.'
                        : 'Leave empty if no free-shipping minimum.'}
                    </p>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">
                      {isAr ? 'رسوم التوصيل حسب المحافظة (د.ك)' : 'Delivery Fee by Governorate (KWD)'}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {isAr
                        ? `اترك الخانة فارغة لاستخدام الرسوم الافتراضية (${deliveryFee || '0.000'} د.ك).`
                        : `Leave blank to use your default delivery fee (${deliveryFee || '0.000'} KWD).`}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {KUWAIT_AREAS.map((area) => (
                      <div key={area.key}>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          {isAr ? area.ar : area.en}
                        </label>
                        <input
                          type="number"
                          dir="ltr"
                          step="0.250"
                          min="0"
                          placeholder={deliveryFee || '0.000'}
                          value={deliveryRates[area.key] ?? ''}
                          onChange={(e) => setDeliveryRates({ ...deliveryRates, [area.key]: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-900"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
                <h3 className="text-sm font-bold text-gray-900">
                  {isAr ? 'ساعات العمل ومدة الموعد' : 'Working Hours & Slot Duration'}
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      {isAr ? 'وقت الفتح (24 ساعة)' : 'Open Hour (0-23)'}
                    </label>
                    <input
                      type="number"
                      dir="ltr"
                      min="0"
                      max="23"
                      value={openHour}
                      onChange={(e) => setOpenHour(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      {isAr ? 'وقت الإغلاق (24 ساعة)' : 'Close Hour (1-24)'}
                    </label>
                    <input
                      type="number"
                      dir="ltr"
                      min="1"
                      max="24"
                      value={closeHour}
                      onChange={(e) => setCloseHour(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      {isAr ? 'مدة الموعد' : 'Slot Length'}
                    </label>
                    <select
                      value={slotMinutes}
                      onChange={(e) => setSlotMinutes(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-900"
                    >
                      <option value="30">30 {isAr ? 'دقيقة' : 'mins'}</option>
                      <option value="45">45 {isAr ? 'دقيقة' : 'mins'}</option>
                      <option value="60">60 {isAr ? 'دقيقة' : 'mins'}</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            <hr className="border-gray-200" />








            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {isAr ? 'رمز الربط MyFatoorah API Token' : 'MyFatoorah API Token'}{' '}
                <span className="text-xs text-gray-400">(Bearer Token)</span>
              </label>
              <textarea
                rows={3}
                dir="ltr"
                value={mfToken}
                onChange={(e) => setMfToken(e.target.value)}
                placeholder={
                  isAr
                    ? 'الصق رمز MyFatoorah API Token هنا...'
                    : 'Paste your MyFatoorah API token here...'
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono text-gray-900"
              />
              <p className="text-xs text-gray-500 mt-1">
                {isAr
                  ? 'اتركه فارغاً إذا كنت ترغب بقبول الدفع عند الاستلام فقط حالياً.'
                  : 'Leave empty if you only want to accept Cash on Delivery for now.'}
              </p>
            </div>

            <div className="flex items-center justify-between bg-gray-50 p-4 rounded-lg border border-gray-200 gap-3">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {isAr ? 'وضع التشغيل الفعلي (MyFatoorah Live Mode)' : 'MyFatoorah Live Mode'}
                </p>
                <p className="text-xs text-gray-500">
                  {isAr
                    ? 'أوقفه للتجربة برمز الاختبار، وفعّله لاستقبال مدفوعات كي نت والبطاقات الحقيقية.'
                    : 'Turn OFF for Demo/Test token, ON for real Kuwait KNET/Card payments'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={mfIsLive}
                onChange={(e) => setMfIsLive(e.target.checked)}
                className="w-5 h-5 accent-black shrink-0"
              />
            </div>

            <div className="flex items-center justify-between bg-gray-50 p-4 rounded-lg border border-gray-200 gap-3">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {isAr ? 'تفعيل الدفع عند الاستلام (COD)' : 'Allow Cash on Delivery (COD)'}
                </p>
                <p className="text-xs text-gray-500">
                  {isAr
                    ? 'السماح للعملاء بإتمام الطلب دون الدفع أونلاين'
                    : 'Let customers place orders without paying online'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={allowCod}
                onChange={(e) => setAllowCod(e.target.checked)}
                className="w-5 h-5 accent-black shrink-0"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-black text-white py-2.5 rounded-lg font-medium hover:bg-gray-800 transition disabled:opacity-50"
            >
              {saving
                ? isAr
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : isAr
                ? 'حفظ الإعدادات'
                : 'Save Settings'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
