'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

export default function StoreSetupPage() {
  const [storeName, setStoreName] = useState('')
  const [slug, setSlug] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    checkUserAndStore()
  }, [])

  const checkUserAndStore = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/admin/login')
      return
    }

    setAdminEmail(user.email || '')

    const { data: existingStore } = await supabase
      .from('stores')
      .select('id')
      .eq('owner_id', user.id)
      .maybeSingle()

    if (existingStore) {
      router.push('/admin')
      return
    }

    setLoading(false)
  }

  const handleNameChange = (val: string) => {
    setStoreName(val)
    const generatedSlug = val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
    setSlug(generatedSlug)
  }

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErrorMsg('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/admin/login')
      return
    }

    const cleanSlug = slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '')
    if (!cleanSlug) {
      setErrorMsg('Please enter a valid store URL link.')
      setSaving(false)
      return
    }

    const { error } = await supabase.from('stores').insert([
      {
        owner_id: user.id,
        name: storeName.trim(),
        slug: cleanSlug,
        admin_email: adminEmail.trim(),
      },
    ])

    if (error) {
      setErrorMsg(
        error.code === '23505'
          ? 'This store link is already taken. Try another one.'
          : error.message
      )
      setSaving(false)
      return
    }

    router.push('/admin')
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500 text-sm">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Create Your Store</h1>
          <p className="text-sm text-gray-500 mt-1">Choose your store name and custom link to get started.</p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleCreateStore} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Store Name</label>
            <input
              type="text"
              required
              value={storeName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Kuwait Kicks"
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Store Link</label>
            <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden bg-gray-50">
              <span className="px-3 text-xs text-gray-500 font-mono">/s/</span>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                placeholder="kuwait-kicks"
                className="flex-1 px-2 py-2.5 bg-white text-sm font-mono text-gray-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notification Email</label>
            <input
              type="email"
              required
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-900"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-black text-white py-3 rounded-xl text-sm font-semibold hover:bg-gray-800 transition disabled:opacity-50"
          >
            {saving ? 'Creating Store...' : 'Launch My Store →'}
          </button>
        </form>
      </div>
    </div>
  )
}
