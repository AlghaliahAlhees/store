'use client'

import { useEffect, useState } from 'react'

export function useAdminLang() {
  const [lang, setLang] = useState<'en' | 'ar'>('en')

  useEffect(() => {
    const saved = localStorage.getItem('admin_lang')
    if (saved === 'ar' || saved === 'en') {
      setLang(saved)
    }
  }, [])

  const toggleLang = () => {
    const next = lang === 'en' ? 'ar' : 'en'
    setLang(next)
    localStorage.setItem('admin_lang', next)
  }

  return { lang, isAr: lang === 'ar', toggleLang }
}
