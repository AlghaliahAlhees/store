'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  Plus,
  Minus,
  Check,
  Heart,
  Share2,
  MessageCircle,
} from 'lucide-react'

interface Store {
  id: string
  name: string
  slug: string
  store_type?: 'retail' | 'booking' | null
  brand_color?: string | null
  whatsapp_number?: string | null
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
  variants?: any[]
}

interface ProductVariant {
  id: string
  color_name: string
  color_hex: string
  image: string
  option_value: string
  stock: number
}


export default function ProductDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string
  const productId = params.productId as string
  const supabase = createClient()

  const [store, setStore] = useState<Store | null>(null)
  const [product, setProduct] = useState<Product | null>(null)
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [lang, setLang] = useState<'ar' | 'en'>('ar')

  const [activePhoto, setActivePhoto] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [liked, setLiked] = useState(false)
  const [added, setAdded] = useState(false)
  const [cartCount, setCartCount] = useState(0)
const isBookingStore = store?.store_type === 'booking'

  const [selectedColor, setSelectedColor] = useState<string>('')
  const [selectedOption, setSelectedOption] = useState<string>('')

  const isAr = lang === 'ar'

  useEffect(() => {
    if (slug && productId) loadProductData()
  }, [slug, productId])

   const loadProductData = async () => {
    setLoading(true)
    setActivePhoto(0)
    setQuantity(1)
    setSelectedColor('')
    setSelectedOption('')

  const { data: storeData } = await supabase
  .from('stores')
  .select('id, name, slug, store_type, brand_color, whatsapp_number')
  .eq('slug', slug)
  .single()

    if (!storeData) {
      setLoading(false)
      return
    }
    setStore(storeData)

    try {
      const savedCart = JSON.parse(localStorage.getItem(`cart_${storeData.id}`) || '[]')
      setCartCount(savedCart.reduce((sum: number, item: any) => sum + item.quantity, 0))
    } catch {
      setCartCount(0)
    }

    const { data: prodData } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .eq('store_id', storeData.id)
      .neq('is_active', false)
      .single()

    if (prodData) {
      setProduct(prodData)
      const vList: ProductVariant[] = prodData.variants || []
      if (vList.length > 0) {
        const firstColor = vList.find((v) => v.color_name)?.color_name || ''
        setSelectedColor(firstColor)
        const matchingForColor = firstColor
          ? vList.filter((v) => v.color_name === firstColor)
          : vList
        const firstInStock = matchingForColor.find((v) => v.stock > 0) || matchingForColor.at(0)
        if (firstInStock?.option_value) setSelectedOption(firstInStock.option_value)
      }

      const { data: relatedData } = await supabase
        .from('products')
        .select('*')
        .eq('store_id', storeData.id)
        .neq('id', productId)
        .neq('is_active', false)
        .limit(4)

      if (relatedData) setRelatedProducts(relatedData)
    }

    setLoading(false)
  }


  const getEffectivePrice = (p: Product) => {
    const isSale =
      p.sale_price &&
      p.sale_ends_at &&
      new Date(p.sale_ends_at) > new Date()
    return isSale ? Number(p.sale_price) : Number(p.price)
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-white text-gray-400 text-sm">Loading...</div>
  if (!store || !product) return <div className="min-h-screen flex items-center justify-center bg-white text-gray-400 text-sm">Product not found.</div>

  const headerBg = store.brand_color || '#18352E'
  const photos =
    product.images && product.images.length > 0
      ? product.images
      : product.image_url
      ? [product.image_url]
      : []
  const isSaleActive =
    product.sale_price &&
    product.sale_ends_at &&
    new Date(product.sale_ends_at) > new Date()

  // Compute unique colors and available options for the selected color
  const variants: ProductVariant[] = product.variants || []
  const hasVariants = variants.length > 0
  const uniqueColors = Array.from(
    new Map(
      variants
        .filter((v) => v.color_name)
        .map((v) => [v.color_name, { name: v.color_name, hex: v.color_hex, image: v.image }])
    ).values()
  )

  const variantsForSelectedColor =
    uniqueColors.length > 0
      ? variants.filter((v) => v.color_name === selectedColor)
      : variants

  const activeVariant = hasVariants
    ? variantsForSelectedColor.find((v) => v.option_value === selectedOption) ||
      variantsForSelectedColor.at(0)
    : null
const availableStock = hasVariants
  ? Number(activeVariant?.stock || 0)
  : Number(product.stock || 0)


  const handleSelectColor = (colorObj: { name: string; hex: string; image: string }) => {
    setSelectedColor(colorObj.name)
    setQuantity(1)
    if (colorObj.image) {
      const idx = photos.indexOf(colorObj.image)
      if (idx > -1) setActivePhoto(idx)
    }
    const matching = variants.filter((v) => v.color_name === colorObj.name)
    const firstAvailable = matching.find((v) => v.stock > 0) || matching.at(0)
    setSelectedOption(firstAvailable?.option_value || '')
  }

   const handleAddToCart = () => {
    if (availableStock <= 0) return
    const activePrice = getEffectivePrice(product)
    const coverImg = activeVariant?.image || photos.at(0) || ''
    const isOnSale = activePrice < Number(product.price)

    const variantText = [selectedColor, selectedOption].filter(Boolean).join(' / ')
    const itemName = variantText ? `${product.name} (${variantText})` : product.name
    const cartItemId = variantText ? `${product.id}-${variantText}` : product.id

    const cartKey = `cart_${store.id}`
    let existingCart: any[] = []
    try {
      existingCart = JSON.parse(localStorage.getItem(cartKey) || '[]')
    } catch {
      existingCart = []
    }

    const foundIndex = existingCart.findIndex((item: any) => item.id === cartItemId)
    if (foundIndex > -1) {
      existingCart[foundIndex].quantity += quantity
      existingCart[foundIndex].isOnSale = isOnSale
    } else {
      existingCart.push({
        id: cartItemId,
        name: itemName,
        price: activePrice,
        quantity,
        image: coverImg,
        isOnSale,
      })
    }

    localStorage.setItem(cartKey, JSON.stringify(existingCart))
    setCartCount(existingCart.reduce((sum: number, item: any) => sum + item.quantity, 0))
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }


  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: product.name, url: window.location.href })
    } else {
      navigator.clipboard.writeText(window.location.href)
      alert(isAr ? 'تم نسخ رابط المنتج!' : 'Product link copied!')
    }
  }
  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-white text-gray-900 pb-24">
      <header style={{ backgroundColor: headerBg }} className="text-white sticky top-0 z-30 shadow-xs">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <button
            onClick={() => router.push(`/s/${store.slug}`)}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium hover:opacity-85"
          >
            {isAr ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
            <span>{isAr ? 'العودة للمتجر' : 'Back to Shop'}</span>
          </button>

          <Link href={`/s/${store.slug}`} className="text-center">
            <span className="font-bold text-base sm:text-lg tracking-wider uppercase block leading-tight">
              {store.name}
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setLang(isAr ? 'en' : 'ar')}
              className="text-[11px] border border-white/30 px-2 py-0.5 rounded-full hover:bg-white/10"
            >
              {isAr ? 'EN' : 'عربي'}
            </button>
            <Link href={`/s/${store.slug}`} className="relative p-1 hover:opacity-80">
              <ShoppingBag className="w-5 h-5" />
              <span className="absolute -top-1 -left-1.5 bg-white text-gray-900 text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {cartCount}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-3 text-xs text-gray-400 border-b border-gray-100">
        <Link href={`/s/${store.slug}`} className="hover:text-gray-700">
          {store.name}
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-gray-700 font-medium">{product.name}</span>
      </div>

      <main className="max-w-5xl mx-auto px-4 py-6 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div>
            <div className="relative aspect-square bg-[#F8F8F8] rounded-2xl overflow-hidden">
              {photos.length > 0 ? (
                <img
                  src={photos[activePhoto] || photos.at(0)}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-300 text-sm">
                  No Image
                </div>
              )}

              {isSaleActive && (
                <span className="absolute top-3 right-3 bg-rose-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                  {isAr ? 'خصم' : 'SALE'}
                </span>
              )}

              <div className="absolute top-3 left-3 flex flex-col gap-2">
                <button
                  onClick={() => setLiked(!liked)}
                  className="w-9 h-9 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center shadow-xs"
                >
                  <Heart className={`w-4 h-4 ${liked ? 'fill-rose-500 text-rose-500' : 'text-gray-700'}`} />
                </button>
                <button
                  onClick={handleShare}
                  className="w-9 h-9 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center shadow-xs"
                >
                  <Share2 className="w-4 h-4 text-gray-700" />
                </button>
              </div>
            </div>

            {photos.length > 1 && (
              <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1">
                {photos.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActivePhoto(idx)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                      activePhoto === idx ? 'border-gray-900 scale-105' : 'border-transparent opacity-60'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="space-y-5">
            <div>
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">{store.name}</p>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">{product.name}</h1>

              {isBookingStore && (
                <div className="mt-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-stone-100 text-stone-800 px-3 py-1 rounded-full">
                    ⏱ {product.duration_minutes || 60} {isAr ? 'دقيقة' : 'mins'}
                  </span>
                </div>
              )}

              <div className="flex items-baseline gap-3 mt-3">
                {isSaleActive ? (
                  <>
                    <span className="text-2xl font-bold text-rose-600">
                      {Number(product.sale_price).toFixed(3)} {isAr ? 'د.ك' : 'KWD'}
                    </span>
                    <span className="text-base text-gray-400 line-through">
                      {Number(product.price).toFixed(3)} {isAr ? 'د.ك' : 'KWD'}
                    </span>
                  </>
                ) : (
                  <span className="text-2xl font-bold text-gray-900">
                    {Number(product.price).toFixed(3)} {isAr ? 'د.ك' : 'KWD'}
                  </span>
                )}
              </div>

              {isBookingStore ? (
                <p className={`text-xs font-semibold mt-2 ${availableStock > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {availableStock > 0
                    ? isAr
                      ? '✓ متاح للحجز'
                      : '✓ Available for Booking'
                    : isAr
                      ? 'غير متاح حالياً (مكتمل)'
                      : 'Currently Full / Unavailable'}
                </p>
              ) : (
                <p className={`text-xs font-semibold mt-2 ${availableStock > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {availableStock > 0
                    ? isAr
                      ? `✓ متوفر (${availableStock} قطعة)`
                      : `✓ In Stock (${availableStock} available)`
                    : isAr
                      ? 'نفذت الكمية لهذا الخيار'
                      : 'Out of Stock for this selection'}
                </p>
              )}
            </div>

            {product.description && (
              <div className="pt-4 border-t border-gray-100">
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                  {isBookingStore
                    ? isAr
                      ? 'تفاصيل الخدمة'
                      : 'Service Details'
                    : isAr
                      ? 'تفاصيل المنتج'
                      : 'Product Details'}
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              </div>
            )}

            {/* Color Swatches (Switches Main Photo & Filters Sizes) */}
            {!isBookingStore && uniqueColors.length > 0 && (
              <div className="pt-3 border-t border-gray-100">
                <span className="text-xs font-bold text-gray-600 block mb-2">
                  {isAr ? 'اللون:' : 'Color:'} <span className="text-gray-900">{selectedColor}</span>
                </span>
                <div className="flex gap-2.5 flex-wrap">
                  {uniqueColors.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => handleSelectColor(c)}
                      className={`w-9 h-9 rounded-full border-2 transition ${
                        selectedColor === c.name ? 'border-gray-900 scale-110 ring-2 ring-gray-200' : 'border-gray-200'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Sizes / Weights Available for the Selected Color */}
            {!isBookingStore && variantsForSelectedColor.some((v) => v.option_value) && (
              <div className="pt-2">
                <span className="text-xs font-bold text-gray-600 block mb-2">
                  {product.option_label || (isAr ? 'المقاس / الخيار' : 'Option')}:
                </span>
                <div className="flex gap-2 flex-wrap">
                  {variantsForSelectedColor
                    .filter((v) => v.option_value)
                    .map((v) => {
                      const outOfStock = v.stock <= 0
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={outOfStock}
                          onClick={() => {
                            setSelectedOption(v.option_value)
                            setQuantity(1)
                          }}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                            outOfStock
                              ? 'bg-gray-50 text-gray-300 border-gray-100 line-through cursor-not-allowed'
                              : selectedOption === v.option_value
                              ? 'bg-gray-900 text-white border-gray-900'
                              : 'bg-white text-gray-800 border-gray-200 hover:border-gray-400'
                          }`}
                        >
                          {v.option_value}
                        </button>
                      )
                    })}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-gray-100 space-y-3">
              {!isBookingStore && availableStock > 0 && (
                <div className="flex items-center justify-between bg-gray-50 px-4 py-2.5 rounded-xl border border-gray-200">
                  <span className="text-xs font-semibold text-gray-600">
                    {isAr ? 'الكمية' : 'Quantity'}
                  </span>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm font-bold w-6 text-center">{quantity}</span>
                    <button
                      onClick={() => setQuantity((q) => Math.min(availableStock, q + 1))}
                      className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
              <button
                disabled={availableStock <= 0}
                onClick={handleAddToCart}
                style={{ backgroundColor: availableStock > 0 ? (added ? '#059669' : headerBg) : undefined }}
                className="w-full text-white py-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition disabled:bg-gray-200 disabled:text-gray-400"
              >
                {added ? (
                  <>
                    <Check className="w-5 h-5" />
                    <span>
                      {isBookingStore
                        ? isAr
                          ? 'تمت الإضافة للحجز!'
                          : 'Added to Booking!'
                        : isAr
                        ? 'تمت الإضافة إلى السلة!'
                        : 'Added to Bag!'}
                    </span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-5 h-5" />
                    <span>
                      {availableStock > 0
                        ? isBookingStore
                          ? isAr
                            ? `احجز الآن • ${(getEffectivePrice(product) * quantity).toFixed(3)} د.ك`
                            : `Book Now • ${(getEffectivePrice(product) * quantity).toFixed(3)} KWD`
                          : isAr
                          ? `أضف إلى السلة • ${(getEffectivePrice(product) * quantity).toFixed(3)} د.ك`
                          : `Add to Bag • ${(getEffectivePrice(product) * quantity).toFixed(3)} KWD`
                        : isBookingStore
                        ? isAr
                          ? 'مكتمل حالياً'
                          : 'Currently Full'
                        : isAr
                        ? 'نفذت الكمية'
                        : 'Out of Stock'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <section className="mt-14 pt-8 border-t border-gray-100">
            <h2 className="text-lg font-bold text-gray-900 mb-5">
              {isBookingStore
                ? isAr
                  ? 'خدمات أخرى'
                  : 'Other Services'
                : isAr
                ? 'قد يعجبك أيضاً'
                : 'You May Also Like'}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {relatedProducts.map((rel) => {
                const relPhoto = rel.images?.at(0) || rel.image_url || ''
                const relSale =
                  rel.sale_price &&
                  rel.sale_ends_at &&
                  new Date(rel.sale_ends_at) > new Date()

                return (
                  <Link
                    key={rel.id}
                    href={`/s/${store.slug}/p/${rel.id}`}
                    className="group text-center flex flex-col items-center"
                  >
                    <div className="relative w-full aspect-square bg-[#F8F8F8] rounded-2xl overflow-hidden mb-2.5">
                      {relPhoto ? (
                        <img
                          src={relPhoto}
                          alt={rel.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-gray-300">
                          No Image
                        </div>
                      )}
                      {relSale && (
                        <span className="absolute top-2 right-2 bg-rose-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                          {isAr ? 'خصم' : 'SALE'}
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-xs sm:text-sm text-gray-900 line-clamp-1 group-hover:underline">
                      {rel.name}
                    </h3>
                    <p className="text-xs font-bold text-gray-700 mt-0.5">
                      {getEffectivePrice(rel).toFixed(2)} {isAr ? 'د.ك' : 'KWD'}
                    </p>
                  </Link>
                )
              })}
            </div>
          </section>
        )}
      </main>

      {store.whatsapp_number && (
        <a
          href={`https://wa.me{store.whatsapp_number.replace(/\D/g, '')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-6 right-4 z-30 bg-[#25D366] text-white px-3.5 py-2 rounded-full shadow-lg flex items-center gap-2 text-xs font-semibold"
        >
          <MessageCircle className="w-4 h-4 fill-white" />
          <span>{isAr ? 'لديك استفسار؟' : 'Need help?'}</span>
        </a>
      )}
    </div>
  )
}
