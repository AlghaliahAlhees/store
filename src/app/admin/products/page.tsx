'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAdminLang } from '@/lib/useAdminLang'

interface ProductVariant {
  id: string
  color_name: string
  color_hex: string
  image: string
  option_value: string
  stock: number
}

interface Product {
  id: string
  name: string
  description: string
  price: number
  sale_price?: number | null
  sale_ends_at?: string | null
  stock: number
  duration_minutes?: number | null
  image_url: string
  images?: string[]
  option_label?: string | null
  variants?: ProductVariant[]
  is_active?: boolean
}

export default function AdminProducts() {
  const [storeId, setStoreId] = useState<string>('')
  const [storeName, setStoreName] = useState<string>('')
  const [storeSlug, setStoreSlug] = useState<string>('')
  const [products, setProducts] = useState<Product[]>([])
  const { isAr, toggleLang } = useAdminLang()

  // Create / Edit Form State
  const [editingProductId, setEditingProductId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [stock, setStock] = useState('10')
  const [durationMinutes, setDurationMinutes] = useState('60')
  const [isActive, setIsActive] = useState(true)
  const [existingPhotos, setExistingPhotos] = useState<string[]>([])
  const [pendingFiles, setPendingFiles] = useState<{ file: File; previewUrl: string }[]>([])
  const [uploading, setUploading] = useState(false)

  // Variant Matrix State
  const [optionLabel, setOptionLabel] = useState('Size')
  const [variants, setVariants] = useState<ProductVariant[]>([])
  const [vColorName, setVColorName] = useState('')
  const [vColorHex, setVColorHex] = useState('#000000')
  const [vImage, setVImage] = useState('')
  const [vOptionValue, setVOptionValue] = useState('')
  const [vStock, setVStock] = useState('5')

  // Timed Sale Modal State
  const [saleModalProduct, setSaleModalProduct] = useState<Product | null>(null)
  const [salePrice, setSalePrice] = useState('')
  const [saleDurationHours, setSaleDurationHours] = useState('24')

  const [storeType, setStoreType] = useState<'retail' | 'booking'>('retail')

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    initProducts()
  }, [])

  const initProducts = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/admin/login')
      return
    }

    const { data: store } = await supabase
      .from('stores')
      .select('id, name, slug, store_type')
      .eq('owner_id', user.id)
      .single()

    if (!store) {
      router.push('/admin/setup')
      return
    }

    setStoreId(store.id)
    setStoreName(store.name)
    setStoreSlug(store.slug)
    setStoreType(store.store_type === 'booking' ? 'booking' : 'retail')
    fetchProducts(store.id)
  }

  const fetchProducts = async (sId: string) => {
    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('store_id', sId)
      .order('created_at', { ascending: false })
    if (data) setProducts(data)
  }
  const allPreviewPhotos = [
    ...existingPhotos,
    ...pendingFiles.map((item) => item.previewUrl),
  ]

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const mapped = files.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }))
    setPendingFiles((prev) => [...prev, ...mapped])
  }

  const removePhoto = (urlToRemove: string) => {
    setExistingPhotos((prev) => prev.filter((u) => u !== urlToRemove))
    setPendingFiles((prev) => prev.filter((p) => p.previewUrl !== urlToRemove))
    if (vImage === urlToRemove) setVImage('')
  }


    const startEditing = (p: Product) => {
    setEditingProductId(p.id)
    setName(p.name)
    setDescription(p.description || '')
    setPrice(String(p.price))
    setStock(String(p.stock))
    setDurationMinutes(String(p.duration_minutes || 60))
    setIsActive(p.is_active !== false)
    const photos = p.images && p.images.length > 0 ? p.images : p.image_url ? [p.image_url] : []
    setExistingPhotos(photos)
    setPendingFiles([])
    setOptionLabel(p.option_label || 'Size')
    setVariants(p.variants || [])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const resetForm = () => {
    setEditingProductId(null)
    setName('')
    setDescription('')
    setPrice('')
    setStock('10')
    setDurationMinutes('60')
    setIsActive(true)
    setExistingPhotos([])
    setPendingFiles([])
    setOptionLabel('Size')
    setVariants([])
    setVColorName('')
    setVOptionValue('')
    setVImage('')
    setVStock('5')
  }

  const handleAddVariantRow = () => {
    if (!vColorName.trim() && !vOptionValue.trim()) {
      alert('Enter at least a Color or a Size/Option.')
      return
    }

    const sizes = vOptionValue
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const itemsToAdd = sizes.length > 0 ? sizes : ['']
    const chosenPhoto = vImage || allPreviewPhotos.at(0) || ''

    const newRows: ProductVariant[] = itemsToAdd.map((sizeVal, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      color_name: vColorName.trim(),
      color_hex: vColorHex,
      image: chosenPhoto,
      option_value: sizeVal,
      stock: parseInt(vStock) || 0,
    }))

    setVariants((prev) => [...prev, ...newRows])
    setVOptionValue('')
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!storeId) return
    setUploading(true)

    const uploadedUrls: string[] = [...existingPhotos]
    const previewToRealUrlMap: Record<string, string> = {}

    for (const item of pendingFiles) {
      const fileExt = item.file.name.split('.').pop()
      const fileName = `${storeId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(fileName, item.file)

      if (uploadError) {
        alert('Image upload failed: ' + uploadError.message)
        setUploading(false)
        return
      }

      const { data } = supabase.storage.from('product-images').getPublicUrl(fileName)
      uploadedUrls.push(data.publicUrl)
      previewToRealUrlMap[item.previewUrl] = data.publicUrl
    }

    // Automatically swap any temporary blob preview URLs inside variants with the real uploaded URLs
    const finalVariants = variants.map((v) => ({
      ...v,
      image: previewToRealUrlMap[v.image] || v.image,
    }))

    const totalStock =
      storeType === 'booking'
        ? 999
        : finalVariants.length > 0
        ? finalVariants.reduce((sum, v) => sum + Number(v.stock || 0), 0)
        : parseInt(stock) || 0

    const payload = {
      store_id: storeId,
      name: name.trim(),
      description: description.trim(),
      price: parseFloat(price),
      stock: totalStock,
      duration_minutes: storeType === 'booking' ? parseInt(durationMinutes) || 60 : null,
      is_active: isActive,
      image_url: uploadedUrls.at(0) || '',
      images: uploadedUrls,
      option_label: optionLabel.trim() || 'Size',
      variants: storeType === 'booking' ? [] : finalVariants,
    }

    const { error } = editingProductId
      ? await supabase.from('products').update(payload).eq('id', editingProductId)
      : await supabase.from('products').insert([payload])

    setUploading(false)
    if (error) {
      alert('Error saving: ' + error.message)
    } else {
      resetForm()
      fetchProducts(storeId)
    }
  }


  const handleApplyTimedSale = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!saleModalProduct) return
    const endsAt = new Date(Date.now() + parseFloat(saleDurationHours) * 60 * 60 * 1000).toISOString()

    await supabase
      .from('products')
      .update({ sale_price: parseFloat(salePrice), sale_ends_at: endsAt })
      .eq('id', saleModalProduct.id)

    setSaleModalProduct(null)
    fetchProducts(storeId)
  }

  const handleRemoveSale = async (productId: string) => {
    await supabase
      .from('products')
      .update({ sale_price: null, sale_ends_at: null })
      .eq('id', productId)
    fetchProducts(storeId)
  }

    const toggleVisibility = async (product: Product) => {
    const nextActive = product.is_active === false ? true : false
    await supabase
      .from('products')
      .update({ is_active: nextActive })
      .eq('id', product.id)
    fetchProducts(storeId)
  }

  const markSoldOut = async (product: Product) => {
    if (!confirm(`Mark "${product.name}" as Sold Out (0 stock)?`)) return

    const updatedVariants = (product.variants || []).map((v) => ({
      ...v,
      stock: 0,
    }))

    await supabase
      .from('products')
      .update({ stock: 0, variants: updatedVariants })
      .eq('id', product.id)

    fetchProducts(storeId)
  }

  const toggleBookingFull = async (product: Product) => {
    const nextStock = product.stock > 0 ? 0 : 999
    await supabase.from('products').update({ stock: nextStock }).eq('id', product.id)
    fetchProducts(storeId)
  }



  const handleDelete = async (id: string) => {
    if (!confirm('Delete this product?')) return
    await supabase.from('products').delete().eq('id', id)
    fetchProducts(storeId)
  }
  const isBookingStore = storeType === 'booking'

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4 flex justify-between items-center flex-wrap gap-3">
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto">
          <span className="font-bold text-base sm:text-lg text-gray-900 shrink-0">
            {storeName || (isAr ? 'إدارة المتجر' : 'Store Admin')}
          </span>
          <Link href="/admin" className="text-sm font-medium text-gray-500 hover:text-black shrink-0">
            {isBookingStore ? (isAr ? 'الحجوزات' : 'Bookings') : isAr ? 'الطلبات' : 'Orders'}
          </Link>
          <Link href="/admin/products" className="text-sm font-medium text-black border-b-2 border-black pb-1 shrink-0">
            {isBookingStore ? (isAr ? 'الخدمات' : 'Services') : isAr ? 'المنتجات' : 'Products'}
          </Link>
          <Link href="/admin/discounts" className="text-sm font-medium text-gray-500 hover:text-black shrink-0">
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

      <main className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm h-fit">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-gray-900">
              {editingProductId
                ? isBookingStore
                  ? isAr
                    ? 'تعديل الخدمة'
                    : 'Edit Service'
                  : isAr
                  ? 'تعديل المنتج'
                  : 'Edit Product'
                : isBookingStore
                ? isAr
                  ? 'إضافة خدمة / باقة جديدة'
                  : 'Add New Service / Package'
                : isAr
                ? 'إضافة منتج جديد'
                : 'Add New Product'}
            </h2>
            {editingProductId && (
              <button type="button" onClick={resetForm} className="text-xs text-red-600 hover:underline">
                {isAr ? 'إلغاء التعديل' : 'Cancel Edit'}
              </button>
            )}
          </div>

          <form onSubmit={handleSaveProduct} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {isBookingStore
                  ? isAr
                    ? 'اسم الخدمة / الباقة'
                    : 'Service / Package Name'
                  : isAr
                  ? 'اسم المنتج'
                  : 'Product Name'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {isAr ? 'الوصف' : 'Description'}
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {isBookingStore
                    ? isAr
                      ? 'سعر الخدمة (د.ك)'
                      : 'Service Price (KWD)'
                    : isAr
                    ? 'السعر الأصلي (د.ك)'
                    : 'Original Price (KWD)'}
                </label>
                <input
                  type="number"
                  dir="ltr"
                  step="0.001"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                />
              </div>

              {isBookingStore ? (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {isAr ? 'مدة الحجز' : 'Duration'}
                  </label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900"
                  >
                    <option value="30">{isAr ? '30 دقيقة' : '30 mins'}</option>
                    <option value="45">{isAr ? '45 دقيقة' : '45 mins'}</option>
                    <option value="60">{isAr ? 'ساعة واحدة' : '1 hour'}</option>
                    <option value="90">{isAr ? 'ساعة ونصف' : '1.5 hours'}</option>
                    <option value="120">{isAr ? 'ساعتان' : '2 hours'}</option>
                    <option value="180">{isAr ? '3 ساعات' : '3 hours'}</option>
                    <option value="240">{isAr ? '4 ساعات' : '4 hours'}</option>
                    <option value="480">{isAr ? 'يوم كامل' : 'Full Day'}</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {variants.length > 0
                      ? isAr
                        ? 'إجمالي المخزون (تلقائي)'
                        : 'Total Stock (Auto)'
                      : isAr
                      ? 'الكمية المتوفرة'
                      : 'Stock Qty'}
                  </label>
                  <input
                    type="number"
                    dir="ltr"
                    required
                    disabled={variants.length > 0}
                    value={
                      variants.length > 0
                        ? variants.reduce((sum, v) => sum + Number(v.stock || 0), 0)
                        : stock
                    }
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 disabled:bg-gray-100"
                  />
                </div>
              )}
            </div>

            <div className="border-t pt-3">
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {storeType === 'booking'
                  ? isAr
                    ? 'صور الخدمة'
                    : 'Service Photos'
                  : isAr
                  ? 'صور المنتج'
                  : 'Product Photos'}
              </label>
              {allPreviewPhotos.length > 0 && (
                <div className="flex gap-2 flex-wrap mb-2">
                  {allPreviewPhotos.map((url, idx) => (
                    <div key={idx} className="relative w-14 h-14 rounded-lg overflow-hidden border">
                      <img src={url} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removePhoto(url)}
                        className="absolute top-0 right-0 bg-red-600 text-white text-[10px] px-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilesSelected}
                className="w-full text-xs text-gray-600"
              />
            </div>

            {storeType === 'retail' && (







            <div className="border-t pt-3 space-y-2.5 bg-gray-50 p-3 rounded-xl border border-gray-200">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-gray-800">
                  {isAr ? 'الألوان والمقاسات والمخزون' : 'Colors, Sizes & Stock'}
                </label>
                <div className="flex gap-1 text-[10px] font-medium text-gray-700">
                  <button
                    type="button"
                    onClick={() => setOptionLabel(isAr ? 'المقاس' : 'Size')}
                    className="px-1.5 py-0.5 bg-white border rounded"
                  >
                    {isAr ? 'ملابس' : 'Clothes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOptionLabel(isAr ? 'مقاس الحذاء' : 'Shoe Size')}
                    className="px-1.5 py-0.5 bg-white border rounded"
                  >
                    {isAr ? 'أحذية' : 'Shoes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOptionLabel(isAr ? 'الوزن' : 'Weight')}
                    className="px-1.5 py-0.5 bg-white border rounded"
                  >
                    {isAr ? 'قهوة' : 'Coffee'}
                  </button>
                </div>
              </div>

              <input
                type="text"
                placeholder={
                  isAr
                    ? 'نوع الخيار (مثل: المقاس، مقاس الحذاء، الوزن)'
                    : 'Option Label (e.g. Size, Shoe Size, Weight)'
                }
                value={optionLabel}
                onChange={(e) => setOptionLabel(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs text-gray-900"
              />

              {allPreviewPhotos.length > 0 && (
                <div>
                  <p className="text-[10px] text-gray-500 mb-1">
                    {isAr
                      ? '1. اختر الصورة المطابقة لهذا اللون:'
                      : '1. Tap matching photo for this color:'}
                  </p>
                  <div className="flex gap-1.5 flex-wrap">
                    {allPreviewPhotos.map((url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setVImage(vImage === url ? '' : url)}
                        className={`w-10 h-10 rounded-lg overflow-hidden border-2 transition ${
                          vImage === url ? 'border-blue-600 scale-105' : 'border-gray-200 opacity-75'
                        }`}
                      >
                        <img src={url} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  type="text"
                  placeholder={isAr ? 'اللون (أزرق)' : 'Color (Blue)'}
                  value={vColorName}
                  onChange={(e) => setVColorName(e.target.value)}
                  className="col-span-4 px-2 py-1.5 bg-white border border-gray-300 rounded-lg text-xs text-gray-900 placeholder-gray-400"
                />
                <input
                  type="color"
                  value={vColorHex}
                  onChange={(e) => setVColorHex(e.target.value)}
                  className="col-span-2 w-full h-7 rounded cursor-pointer border border-gray-300"
                />
                <input
                  type="text"
                  placeholder="40, 41, 42"
                  value={vOptionValue}
                  onChange={(e) => setVOptionValue(e.target.value)}
                  className="col-span-3 px-2 py-1.5 bg-white border border-gray-300 rounded-lg text-xs text-gray-900 placeholder-gray-400"
                />
                <input
                  type="number"
                  dir="ltr"
                  placeholder={isAr ? 'الكمية' : 'Qty'}
                  value={vStock}
                  onChange={(e) => setVStock(e.target.value)}
                  className="col-span-3 px-2 py-1.5 bg-white border border-gray-300 rounded-lg text-xs text-gray-900"
                />
              </div>

              <button
                type="button"
                onClick={handleAddVariantRow}
                className="w-full py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-800 hover:bg-gray-100"
              >
                {isAr ? '+ إضافة خيار لون / مقاس' : '+ Add Color / Size Option'}
              </button>

              {variants.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-gray-200 max-h-44 overflow-y-auto">
                  {variants.map((v) => (
                    <div key={v.id} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border text-xs">
                      <div className="flex items-center gap-2">
                        {v.image && <img src={v.image} alt="" className="w-6 h-6 rounded object-cover" />}
                        {v.color_name && (
                          <span className="inline-flex items-center gap-1 font-medium text-gray-800">
                            <span className="w-2.5 h-2.5 rounded-full border" style={{ backgroundColor: v.color_hex }} />
                            {v.color_name}
                          </span>
                        )}
                        {v.option_value && (
                          <span className="bg-gray-100 px-1.5 py-0.5 rounded font-mono text-[11px] text-gray-700">
                            {v.option_value}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500">
                          {isAr ? `الكمية: ${v.stock}` : `Qty: ${v.stock}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setVariants((prev) => prev.filter((item) => item.id !== v.id))}
                          className="text-red-500 font-bold"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            )}
            <label className="flex items-center gap-2 text-xs font-medium text-gray-800 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 accent-black rounded"
              />
              <span>
                {isAr
                  ? 'نشر فوراً (أزل التحديد لحفظه كمسودة مخفية)'
                  : 'Publish immediately (Uncheck to save as hidden Draft)'}
              </span>
            </label>

            <button
              type="submit"
              disabled={uploading}
              className="w-full bg-black text-white py-2.5 rounded-lg text-sm font-medium hover:bg-gray-800 transition disabled:opacity-50"
            >
              {uploading
                ? isAr
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : editingProductId
                ? isBookingStore
                  ? isAr
                    ? 'حفظ تعديلات الخدمة'
                    : 'Save Service Changes'
                  : isAr
                  ? 'حفظ تعديلات المنتج'
                  : 'Save Product Changes'
                : isBookingStore
                ? isAr
                  ? '+ إضافة الخدمة'
                  : '+ Add Service'
                : isAr
                ? '+ إضافة المنتج'
                : '+ Add Product'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-gray-900">
            {isBookingStore
              ? isAr
                ? `خدماتك (${products.length})`
                : `Your Services (${products.length})`
              : isAr
              ? `منتجاتك (${products.length})`
              : `Your Products (${products.length})`}
          </h2>
          {products.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-500">
              {isBookingStore
                ? isAr
                  ? 'لا توجد خدمات بعد. أضف أول خدمة أو باقة من القائمة!'
                  : 'No services yet. Add your first service or package on the left!'
                : isAr
                ? 'لا توجد منتجات بعد. أضف أول منتج لك من القائمة!'
                : 'No products yet. Add your first product on the left!'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {products.map((product) => {
                const coverImg = product.images?.at(0) || product.image_url
                const isSaleActive =
                  product.sale_price &&
                  product.sale_ends_at &&
                  new Date(product.sale_ends_at) > new Date()

                const uniqueColors = Array.from(
                  new Map(
                    (product.variants || [])
                      .filter((v) => v.color_name)
                      .map((v) => [v.color_name, v.color_hex])
                  ).entries()
                )

                return (
                  <div key={product.id} className="bg-white p-4 rounded-xl border border-gray-200 flex flex-col justify-between gap-3 shadow-2xs">
                    <div className="flex items-start gap-4">
                      {coverImg ? (
                        <img src={coverImg} alt={product.name} className="w-20 h-20 object-cover rounded-lg bg-gray-100 shrink-0" />
                      ) : (
                        <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center text-xs text-gray-400 shrink-0 text-center px-1">
                          {isAr ? 'لا توجد صورة' : 'No Image'}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-semibold text-gray-900 truncate">{product.name}</h3>
                          {product.is_active === false && (
                            <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0">
                              {isAr ? 'مسودة' : 'DRAFT'}
                            </span>
                          )}
                        </div>
                        {isSaleActive ? (
                          <div className="mt-1 flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-red-600">
                              {Number(product.sale_price).toFixed(3)} {isAr ? 'د.ك' : 'KWD'}
                            </span>
                            <span className="text-xs text-gray-400 line-through">
                              {Number(product.price).toFixed(3)} {isAr ? 'د.ك' : 'KWD'}
                            </span>
                          </div>
                        ) : (
                          <p className="text-sm font-bold text-gray-800 mt-1">
                            {Number(product.price).toFixed(3)} {isAr ? 'د.ك' : 'KWD'}
                          </p>
                        )}
                        <p className="text-xs text-gray-500 mt-1">
                          {isBookingStore
                            ? isAr
                              ? `المدة: ${product.duration_minutes || 60} دقيقة`
                              : `Duration: ${product.duration_minutes || 60} mins`
                            : isAr
                            ? `المخزون: ${product.stock}`
                            : `Stock: ${product.stock}`}
                        </p>
                        {!isBookingStore && uniqueColors.length > 0 && (
                          <div className="flex gap-1 mt-1.5">
                            {uniqueColors.map(([cName, cHex]) => (
                              <span key={cName} className="w-3.5 h-3.5 rounded-full border border-gray-300" style={{ backgroundColor: cHex }} title={cName} />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-gray-100 text-xs">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => startEditing(product)}
                          className="text-gray-900 font-semibold hover:underline"
                        >
                          {isAr ? 'تعديل' : 'Edit'}
                        </button>

                        <button
                          onClick={() => toggleVisibility(product)}
                          className={`font-medium hover:underline ${
                            product.is_active === false ? 'text-emerald-600' : 'text-gray-600'
                          }`}
                        >
                          {product.is_active === false
                            ? isAr
                              ? 'نشر'
                              : 'Publish'
                            : isAr
                            ? 'إخفاء'
                            : 'Hide'}
                        </button>

                        {!isBookingStore && product.stock > 0 && (
                          <button
                            onClick={() => markSoldOut(product)}
                            className="text-orange-600 font-medium hover:underline"
                          >
                            {isAr ? 'نفذت الكمية' : 'Sold Out'}
                          </button>
                        )}{isBookingStore && (
  <button
    onClick={() => toggleBookingFull(product)}
    className={`font-medium hover:underline ${
      product.stock > 0 ? 'text-orange-600' : 'text-emerald-600'
    }`}
  >
    {product.stock > 0
      ? isAr
        ? 'إيقاف (مكتمل)'
        : 'Mark Full'
      : isAr
      ? 'إعادة فتح الحجز'
      : 'Reopen Booking'}
  </button>
)}


                        {isSaleActive ? (
                          <button onClick={() => handleRemoveSale(product.id)} className="text-amber-600 font-medium hover:underline">
                            {isAr ? 'إنهاء الخصم' : 'End Sale'}
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setSaleModalProduct(product)
                              setSalePrice('')
                            }}
                            className="text-blue-600 font-medium hover:underline"
                          >
                            {isAr ? '+ خصم' : '+ Sale'}
                          </button>
                        )}
                      </div>
                      <button onClick={() => handleDelete(product.id)} className="text-red-600 hover:underline">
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

      {saleModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">
              {isAr
                ? `عرض مؤقت: ${saleModalProduct.name}`
                : `Timed Sale: ${saleModalProduct.name}`}
            </h3>
            <form onSubmit={handleApplyTimedSale} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {isAr ? 'سعر العرض (د.ك)' : 'Sale Price (KWD)'}
                </label>
                <input
                  type="number"
                  dir="ltr"
                  step="0.001"
                  required
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {isAr ? 'مدة العرض' : 'Sale Duration'}
                </label>
                <select
                  value={saleDurationHours}
                  onChange={(e) => setSaleDurationHours(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                >
                  <option value="6">{isAr ? '6 ساعات' : '6 Hours'}</option>
                  <option value="12">{isAr ? '12 ساعة' : '12 Hours'}</option>
                  <option value="24">{isAr ? '24 ساعة (يوم واحد)' : '24 Hours (1 Day)'}</option>
                  <option value="48">{isAr ? '48 ساعة (يومان)' : '48 Hours (2 Days)'}</option>
                  <option value="168">{isAr ? '7 أيام' : '7 Days'}</option>
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSaleModalProduct(null)}
                  className="flex-1 py-2 border rounded-lg text-sm text-gray-700"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-black text-white rounded-lg text-sm font-medium"
                >
                  {isAr ? 'بدء العرض' : 'Start Sale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
