'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function AdminSettings() {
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


  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSavedMsg(false)

    const { error } = await supabase
      .from('stores')
             .update({
        name: storeName,
        admin_email: adminEmail,
        brand_color: brandColor,
        whatsapp_number: whatsappNumber.trim(),
        delivery_fee: parseFloat(deliveryFee) || 0,
        free_delivery_above: freeDeliveryAbove ? parseFloat(freeDeliveryAbove) : null,
        myfatoorah_token: mfToken.trim(),
        myfatoorah_is_live: mfIsLive,
        allow_cod: allowCod,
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
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center space-x-6">
          <span className="font-bold text-lg text-gray-900">{storeName || 'Store Admin'}</span>
          <Link href="/admin" className="text-sm font-medium text-gray-500 hover:text-black">
            Orders
          </Link>
          <Link href="/admin/products" className="text-sm font-medium text-gray-500 hover:text-black">
            Products
          </Link>
          <Link href="/admin/settings" className="text-sm font-medium text-black border-b-2 border-black pb-1">
            Settings & Payments
          </Link>
        </div>
        {storeSlug && (
          <Link href={`/s/${storeSlug}`} target="_blank" className="text-sm text-blue-600 hover:underline">
            View Live Store ↗
          </Link>
        )}
      </nav>

      <main className="max-w-2xl mx-auto p-6">
        <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm">
          <h1 className="text-xl font-bold text-gray-900 mb-1">Store & Payment Settings</h1>
          <p className="text-sm text-gray-500 mb-6">
            Connect your MyFatoorah account to accept KNET, Apple Pay, and Cards.
          </p>

          {savedMsg && (
            <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm mb-4 font-medium">
              Settings saved successfully!
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Store Name</label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Order Notification Email</label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
              />
            </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Brand Header Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="w-10 h-10 rounded cursor-pointer border border-gray-300"
                  />
                  <input
                    type="text"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono uppercase text-gray-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  WhatsApp Support <span className="text-xs text-gray-400">(Optional)</span>
                </label>
                <input
                  type="tel"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="96599999999"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                />
              </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Delivery Fee (KWD)
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                  placeholder="2.000"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                />
                <p className="text-[11px] text-gray-400 mt-1">Set to 0 for free delivery on all orders.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Free Delivery Above (KWD) <span className="text-xs text-gray-400">(Optional)</span>
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  value={freeDeliveryAbove}
                  onChange={(e) => setFreeDeliveryAbove(e.target.value)}
                  placeholder="20.000"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                />
                <p className="text-[11px] text-gray-400 mt-1">Leave empty if no free-shipping minimum.</p>
              </div>
            </div>

            </div>


            <hr className="border-gray-200" />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                MyFatoorah API Token <span className="text-xs text-gray-400">(Bearer Token)</span>
              </label>
              <textarea
                rows={3}
                value={mfToken}
                onChange={(e) => setMfToken(e.target.value)}
                placeholder="Paste your MyFatoorah API token here..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono text-gray-900"
              />
              <p className="text-xs text-gray-500 mt-1">
                Leave empty if you only want to accept Cash on Delivery for now.
              </p>
            </div>

            <div className="flex items-center justify-between bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div>
                <p className="text-sm font-medium text-gray-900">MyFatoorah Live Mode</p>
                <p className="text-xs text-gray-500">Turn OFF for Demo/Test token, ON for real Kuwait KNET/Card payments</p>
              </div>
              <input
                type="checkbox"
                checked={mfIsLive}
                onChange={(e) => setMfIsLive(e.target.checked)}
                className="w-5 h-5 accent-black"
              />
            </div>

            <div className="flex items-center justify-between bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div>
                <p className="text-sm font-medium text-gray-900">Allow Cash on Delivery (COD)</p>
                <p className="text-xs text-gray-500">Let customers place orders without paying online</p>
              </div>
              <input
                type="checkbox"
                checked={allowCod}
                onChange={(e) => setAllowCod(e.target.checked)}
                className="w-5 h-5 accent-black"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-black text-white py-2.5 rounded-lg font-medium hover:bg-gray-800 transition disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
