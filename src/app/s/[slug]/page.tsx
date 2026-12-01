"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShoppingBag,
  X,
  Plus,
  Minus,
  Check,
  CheckCircle2,
  Search,
  Tag,
  Heart,
  Menu,
  ArrowUpDown,
  Store as StoreIcon,
  MessageCircle,
} from "lucide-react";

interface Store {
  id: string
  name: string
  slug: string
  store_type?: 'retail' | 'booking' | null
  open_hour?: number | null
  close_hour?: number | null
  slot_minutes?: number | null
  myfatoorah_token?: string | null
  allow_cod?: boolean
  brand_color?: string | null
  whatsapp_number?: string | null
  delivery_fee?: number | null
  free_delivery_above?: number | null
  delivery_rates?: Record<string, number> | null
  is_suspended?: boolean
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
  is_active?: boolean
}


interface CartItem {
  id: string;
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  isOnSale?: boolean;
}

interface AppliedCoupon {
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
}

export default function PublicStorefront() {
  const params = useParams();
  const slug = params.slug as string;
  const router = useRouter();

  const supabase = createClient();

  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState<"ar" | "en">("ar");

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc">(
    "newest",
  );
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);
  const [showSaleOnly, setShowSaleOnly] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState<Record<string, number>>(
    {},
  );
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(
    null,
  );
  const [couponError, setCouponError] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [selectedArea, setSelectedArea] = useState("Capital");


    const isBookingStore = store?.store_type === 'booking'
  const todayStr = new Date().toISOString().split('T')[0]
  const [bookingDate, setBookingDate] = useState(todayStr)
  const [bookingTime, setBookingTime] = useState('')
  const [bookedSlots, setBookedSlots] = useState<string[]>([])

  // Fetch already-booked time slots for the selected date so double-booking is blocked
  useEffect(() => {
    if (!store?.id || !isBookingStore || !bookingDate) return
    const fetchTakenSlots = async () => {
      const { data } = await supabase
        .from('orders')
        .select('booking_time')
        .eq('store_id', store.id)
        .eq('booking_date', bookingDate)
        .neq('status', 'Cancelled')
        .neq('status', 'Payment Failed')

      const taken = (data || [])
        .map((row: any) => row.booking_time)
        .filter(Boolean)
      setBookedSlots(taken)
      if (taken.includes(bookingTime)) setBookingTime('')
    }
    fetchTakenSlots()
  }, [store?.id, isBookingStore, bookingDate])

  // Generate time slots from open_hour to close_hour
  const availableSlots = (() => {
    if (!isBookingStore) return []
    const startH = store?.open_hour ?? 10
    const endH = store?.close_hour ?? 22
    const step = store?.slot_minutes ?? 60
    const slots: string[] = []
    for (let mins = startH * 60; mins < endH * 60; mins += step) {
      const h = Math.floor(mins / 60)
      const m = mins % 60
      const label = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
      slots.push(label)
    }
    return slots
  })()

  const [paymentMethod, setPaymentMethod] = useState<"MyFatoorah" | "COD">(
    "MyFatoorah",
  );
  const [submitting, setSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [cartLoaded, setCartLoaded] = useState(false);

  const [activePromos, setActivePromos] = useState<AppliedCoupon[]>([]);

  const isAr = lang === "ar";

  // 1. Keep as-is
  useEffect(() => {
    if (slug) loadStoreAndProducts();
  }, [slug]);

  // 2. Replace ONLY this 2nd one
  useEffect(() => {
    if (!store?.id) return;

    const syncCartFromStorage = () => {
      const saved = localStorage.getItem(`cart_${store.id}`);
      if (saved) {
        try {
          setCart(JSON.parse(saved));
        } catch {}
      }
      setCartLoaded(true);
    };

    syncCartFromStorage();
    window.addEventListener("focus", syncCartFromStorage);
    return () => window.removeEventListener("focus", syncCartFromStorage);
  }, [store?.id]);

  // 3. Keep this 3rd one as-is
  useEffect(() => {
    if (store?.id && cartLoaded) {
      localStorage.setItem(`cart_${store.id}`, JSON.stringify(cart));
    }
  }, [cart, store?.id, cartLoaded]);

  const loadStoreAndProducts = async () => {
       const { data: storeData } = await supabase
      .from('stores')
      .select('id, name, slug, store_type, open_hour, close_hour, slot_minutes, myfatoorah_token, allow_cod, brand_color, whatsapp_number, delivery_fee, free_delivery_above, delivery_rates, is_suspended')
      .eq('slug', slug)
      .single()

    if (!storeData) {
      setLoading(false);
      return;
    }

    setStore(storeData);
    setPaymentMethod(storeData.myfatoorah_token ? "MyFatoorah" : "COD");

    const { data: productsData } = await supabase
      .from("products")
      .select("*")
      .eq("store_id", storeData.id)
      .neq("is_active", false)
      .order("created_at", { ascending: false });

    if (productsData) setProducts(productsData);

    const { data: promosData } = await supabase
      .from("coupons")
      .select("code, discount_type, discount_value, expires_at")
      .eq("store_id", storeData.id)
      .eq("is_active", true);

    if (promosData) {
      const validPromos = promosData.filter(
        (c: any) => !c.expires_at || new Date(c.expires_at) > new Date(),
      );
      setActivePromos(validPromos);
    }

    setLoading(false);
  };

  const getEffectivePrice = (product: Product) => {
    const isSaleActive =
      product.sale_price &&
      product.sale_ends_at &&
      new Date(product.sale_ends_at) > new Date();
    return isSaleActive ? Number(product.sale_price) : Number(product.price);
  };

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId],
    );
  };
  const addToCart = (product: Product) => {
    const activePrice = getEffectivePrice(product);
    const coverImg = product.images?.at(0) || product.image_url || "";
    const isOnSale = activePrice < Number(product.price);

    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1, isOnSale }
            : item,
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: activePrice,
          quantity: 1,
          image: coverImg,
          isOnSale,
        },
      ];
    });

    setJustAddedId(product.id);
    setTimeout(() => setJustAddedId(null), 1200);
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleApplyCoupon = async () => {
    if (!store || !couponInput.trim()) return;
    setCheckingCoupon(true);
    setCouponError("");

    const { data, error } = await supabase
      .from("coupons")
      .select("*")
      .eq("store_id", store.id)
      .eq("code", couponInput.trim().toUpperCase())
      .eq("is_active", true)
      .single();

    setCheckingCoupon(false);

    if (error || !data) {
      setCouponError(isAr ? "كود الخصم غير صحيح" : "Invalid promo code");
      return;
    }

    if (data.expires_at && new Date(data.expires_at) < new Date()) {
      setCouponError(isAr ? "انتهت صلاحية الكود" : "Promo code expired");
      return;
    }

    setAppliedCoupon({
      code: data.code,
      discount_type: data.discount_type,
      discount_value: Number(data.discount_value),
    });
    setCouponInput("");
  };
  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  // Only full-price (non-sale) items are eligible for promo codes
  const eligibleSubtotal = cart.reduce(
    (sum, item) => (item.isOnSale ? sum : sum + item.price * item.quantity),
    0,
  );

  const discountAmount =
    appliedCoupon && eligibleSubtotal > 0
      ? appliedCoupon.discount_type === "percent"
        ? (eligibleSubtotal * appliedCoupon.discount_value) / 100
        : Math.min(eligibleSubtotal, appliedCoupon.discount_value)
      : 0;

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const customAreaRate = store?.delivery_rates?.[selectedArea]
  const baseDelivery = isBookingStore
    ? 0
    : customAreaRate !== undefined && customAreaRate !== null
    ? Number(customAreaRate)
    : Number(store?.delivery_fee || 0)

  const freeThreshold =
    store?.free_delivery_above != null
      ? Number(store.free_delivery_above)
      : null;
  const appliedDeliveryFee =
    afterDiscount === 0
      ? 0
      : freeThreshold !== null && afterDiscount >= freeThreshold
        ? 0
        : baseDelivery;

  const finalTotal = afterDiscount + appliedDeliveryFee;
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store || cart.length === 0) return;

    if (isBookingStore && (!bookingDate || !bookingTime)) {
      alert(
        isAr
          ? "يرجى اختيار التاريخ والوقت للموعد."
          : "Please select a booking date and time slot."
      );
      return;
    }

    setSubmitting(true);

    const orderPayload = {
      store_id: store.id,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      shipping_address: isBookingStore
        ? `Appointment: ${bookingDate} at ${bookingTime}`
        : `[${selectedArea}] ${shippingAddress.trim()}`,
      items: cart,
      coupon_code: appliedCoupon?.code || null,
      discount_amount: discountAmount,
      total_amount: finalTotal,
      booking_date: isBookingStore ? bookingDate : null,
      booking_time: isBookingStore ? bookingTime : null,
    };

    try {
      if (paymentMethod === "MyFatoorah") {
        const res = await fetch("/api/payments/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(orderPayload),
        });
        const data = await res.json();
        if (res.ok && data.paymentUrl) {
          window.location.href = data.paymentUrl;
          return;
        } else {
          alert("Payment error: " + (data.error || "Could not start payment"));
        }
      } else {
        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(orderPayload),
        });
        if (res.ok) {
          setOrderSuccess(true);
          setCart([]);
          setAppliedCoupon(null);
          setBookingTime("");
        } else {
          const errData = await res.json();
          alert("Order failed: " + errData.error);
        }
      }
    } catch {
      alert("Network error placing order");
    }
    setSubmitting(false);
  };

  const displayedProducts = products
    .filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .filter((p) => (!showWishlistOnly ? true : wishlist.includes(p.id)))
    .filter((p) =>
      !showSaleOnly
        ? true
        : Boolean(
            p.sale_price &&
            p.sale_ends_at &&
            new Date(p.sale_ends_at) > new Date(),
          ),
    )
    .sort((a, b) => {
      if (sortBy === "price-asc")
        return getEffectivePrice(a) - getEffectivePrice(b);
      if (sortBy === "price-desc")
        return getEffectivePrice(b) - getEffectivePrice(a);
      return 0;
    });

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-gray-400 text-sm">
        Loading...
      </div>
    );
  if (!store)
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-gray-400 text-sm">
        Store not found.
      </div>
    );
  if (store.is_suspended) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6 text-center">
        <h1 className="text-xl font-bold text-gray-900">
          This store is temporarily unavailable
        </h1>
        <p className="text-sm text-gray-500 mt-1">Please check back later.</p>
      </div>
    );
  }

  const headerBg = store.brand_color || "#18352E";
  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-screen bg-white text-gray-900 pb-24 overflow-x-hidden"
    >
      {activePromos.length > 0 && (
        <div className="bg-gray-900 text-white text-xs py-2 px-4 text-center font-medium">
          {isAr ? "استخدم كود الخصم " : "Use promo code "}
          <span className="font-mono font-bold bg-white/15 px-2 py-0.5 rounded mx-1">
            {activePromos[0].code}
          </span>
          {isAr
            ? `للحصول على خصم ${
                activePromos[0].discount_type === "percent"
                  ? `${activePromos[0].discount_value}%`
                  : `${Number(activePromos[0].discount_value).toFixed(3)} د.ك`
              }!`
            : `for ${
                activePromos[0].discount_type === "percent"
                  ? `${activePromos[0].discount_value}% OFF`
                  : `${Number(activePromos[0].discount_value).toFixed(3)} KWD OFF`
              }!`}
        </div>
      )}

      <header
        style={{ backgroundColor: headerBg }}
        className="text-white sticky top-0 z-30 shadow-xs"
      >
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMenuOpen(true)}
              className="flex items-center gap-1.5 text-sm font-medium opacity-95 hover:opacity-100"
            >
              <Menu className="w-5 h-5" />
              <span className="hidden sm:inline">
                {isAr ? "القائمة" : "Menu"}
              </span>
            </button>
            <button
              onClick={() => setLang(isAr ? "en" : "ar")}
              className="text-[11px] border border-white/30 px-2 py-0.5 rounded-full hover:bg-white/10 transition"
            >
              {isAr ? "EN" : "عربي"}
            </button>
          </div>

          <div className="text-center">
            <span className="font-bold text-base sm:text-lg tracking-wider uppercase block leading-tight">
              {store.name}
            </span>
            <span className="text-[9px] tracking-[0.25em] uppercase opacity-75 block">
              KUWAIT
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="p-1 hover:opacity-80"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              onClick={() => {
                setOrderSuccess(false);
                setIsCartOpen(true);
              }}
              className="relative p-1 hover:opacity-80"
            >
              <ShoppingBag className="w-5 h-5" />
              <span className="absolute -top-1 -left-1.5 bg-white text-gray-900 text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {totalItems}
              </span>
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="bg-black/20 px-4 py-2.5 border-t border-white/10">
            <div className="max-w-5xl mx-auto flex items-center gap-2">
              <Search className="w-4 h-4 text-white/70 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isAr ? "ابحث عن منتج..." : "Search products..."}
                className="bg-transparent text-sm text-white placeholder-white/60 w-full focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-xs text-white/70"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <div className="max-w-5xl mx-auto px-4 pt-5 pb-3 border-b border-gray-100">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
          {showWishlistOnly
            ? isAr
              ? "المفضلة"
              : "My Wishlist"
            : showSaleOnly
              ? isAr
                ? "العروض والخصومات"
                : "On Sale"
              : isAr
                ? "جميع المنتجات"
                : "All Products"}
        </h1>

        <div className="flex items-center justify-between text-xs text-gray-400 mt-1.5">
          <div>
            {isAr ? "الرئيسية" : "Home"} <span className="mx-1">/</span>{" "}
            <span className="text-gray-600">{store.name}</span>
          </div>
          <div>
            {isAr
              ? `عرض 1–${displayedProducts.length} من أصل ${displayedProducts.length} نتيجة`
              : `Showing ${displayedProducts.length} results`}
          </div>
        </div>

        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
          <button
            onClick={() => setShowWishlistOnly(!showWishlistOnly)}
            className={`text-xs font-medium flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition ${
              showWishlistOnly
                ? "bg-gray-900 text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>
              {isAr
                ? `المفضلة (${wishlist.length})`
                : `Wishlist (${wishlist.length})`}
            </span>
          </button>

          <div className="relative flex items-center">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-500 pointer-events-none mx-2" />
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "newest" | "price-asc" | "price-desc",
                )
              }
              className="text-xs font-medium text-gray-800 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-gray-900 cursor-pointer"
            >
              <option value="newest">
                {isAr ? "الترتيب: الأحدث" : "Sort: Newest"}
              </option>
              <option value="price-asc">
                {isAr ? "السعر: من الأقل للأعلى" : "Price: Low to High"}
              </option>
              <option value="price-desc">
                {isAr ? "السعر: من الأعلى للأقل" : "Price: High to Low"}
              </option>
            </select>
          </div>
        </div>
      </div>
      <main className="max-w-5xl mx-auto px-4 py-6">
        {displayedProducts.length === 0 ? (
          <div className="text-center py-20 text-gray-400 text-sm">
            {isAr ? "لا توجد منتجات حالياً." : "No products found."}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-8">
            {displayedProducts.map((product) => {
              const photos =
                product.images && product.images.length > 0
                  ? product.images
                  : product.image_url
                    ? [product.image_url]
                    : [];
              const currentIdx = activePhotoIdx[product.id] || 0;
              const isSaleActive =
                product.sale_price &&
                product.sale_ends_at &&
                new Date(product.sale_ends_at) > new Date();
              const isLiked = wishlist.includes(product.id);
              const isAdded = justAddedId === product.id;

              return (
                <div
                  key={product.id}
                  className="flex flex-col items-center text-center group"
                >
                  <div className="relative w-full aspect-square bg-[#F8F8F8] rounded-2xl overflow-hidden mb-3">
                    <Link
                      href={`/s/${store.slug}/p/${product.id}`}
                      className="block w-full h-full"
                    >
                      {photos.length > 0 ? (
                        <img
                          src={photos[currentIdx]}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">
                          No Image
                        </div>
                      )}
                    </Link>

                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      className="absolute top-2.5 left-2.5 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center shadow-xs hover:scale-105 transition"
                    >
                      <Heart
                        className={`w-4 h-4 ${isLiked ? "fill-rose-500 text-rose-500" : "text-gray-600"}`}
                      />
                    </button>

                    {isSaleActive && (
                      <span className="absolute top-2.5 right-2.5 bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {isAr ? "خصم" : "SALE"}
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => {
                        if (product.variants && product.variants.length > 0) {
                          router.push(`/s/${slug}/p/${product.id}`);
                        } else {
                          addToCart(product);
                        }
                      }}
                      aria-label="Select options or add to cart"
         className={`absolute bottom-2.5 right-2.5 ${isBookingStore ? 'px-3 h-8 text-xs font-bold' : 'w-9 h-9'} rounded-full flex items-center justify-center text-white shadow-md transition active:scale-90 disabled:bg-gray-300 ${
  isAdded ? 'bg-emerald-600' : 'bg-[#2C3E38] hover:bg-black'
}`}
>
  {isAdded ? (
    <Check className="w-4 h-4" />
  ) : isBookingStore ? (
    <span>{isAr ? 'احجز' : 'Book'}</span>
  ) : (
    <Plus className="w-5 h-5" />
  )}
</button>


                  </div>

                  {photos.length > 1 && (
                    <div className="flex gap-1.5 mb-1.5">
                      {photos.map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() =>
                            setActivePhotoIdx((prev) => ({
                              ...prev,
                              [product.id]: idx,
                            }))
                          }
                          className={`h-1.5 rounded-full transition-all ${
                            currentIdx === idx
                              ? "w-4 bg-gray-800"
                              : "w-1.5 bg-gray-300"
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  <Link href={`/s/${store.slug}/p/${product.id}`}>
                    <h2 className="font-bold text-sm text-gray-900 line-clamp-1 hover:underline px-1">
                      {product.name}
                    </h2>
                  </Link>
                  <p className="text-xs text-gray-400 mt-0.5">{store.name}</p>

{isBookingStore && (
  <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-stone-100 text-stone-700 px-2 py-0.5 rounded-full mt-1">
    ⏱ {product.duration_minutes ? `${product.duration_minutes} ${isAr ? 'دقيقة' : 'mins'}` : isAr ? '60 دقيقة' : '60 mins'}
  </span>
)}

                  <div className="mt-1 flex items-center justify-center gap-1.5">
                    {isSaleActive ? (
                      <>
                        <span className="text-sm font-bold text-rose-600">
                          {Number(product.sale_price).toFixed(2)}{" "}
                          {isAr ? "د.ك" : "KWD"}
                        </span>
                        <span className="text-xs text-gray-400 line-through">
                          {Number(product.price).toFixed(2)}{" "}
                          {isAr ? "د.ك" : "KWD"}
                        </span>
                      </>
                    ) : (
                      <span className="text-sm font-bold text-gray-900">
                        {Number(product.price).toFixed(2)}{" "}
                        {isAr ? "د.ك" : "KWD"}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {store.whatsapp_number && (
        <a
          href={`https://wa.me{store.whatsapp_number.replace(/\D/g, '')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-20 right-4 z-30 bg-[#25D366] text-white px-3.5 py-2 rounded-full shadow-lg flex items-center gap-2 text-xs font-semibold hover:brightness-95 transition"
        >
          <MessageCircle className="w-4 h-4 fill-white" />
          <span>{isAr ? "لديك استفسار؟" : "Need help?"}</span>
        </a>
      )}

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-gray-200 h-16 px-4 flex items-center justify-around text-[11px] font-medium text-gray-600">
        <button
          onClick={() => {
            setShowWishlistOnly(false);
            setShowSaleOnly(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`flex flex-col items-center gap-1 ${!showWishlistOnly ? "text-gray-950 font-bold" : ""}`}
        >
          <StoreIcon className="w-5 h-5" />
          <span>{isAr ? "المتجر" : "Shop"}</span>
        </button>

        <button
          onClick={() => setShowWishlistOnly(!showWishlistOnly)}
          className={`relative flex flex-col items-center gap-1 ${showWishlistOnly ? "text-rose-600 font-bold" : ""}`}
        >
          <Heart className="w-5 h-5" />
          <span>{isAr ? "المفضلة" : "Wishlist"}</span>
        </button>

        <button
          onClick={() => {
            setOrderSuccess(false);
            setIsCartOpen(true);
          }}
          className="relative flex flex-col items-center gap-1"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            <span
              style={{ backgroundColor: headerBg }}
              className="absolute -top-1.5 -right-2 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center"
            >
              {totalItems}
            </span>
          </div>
          <span>{isAr ? "السلة" : "Cart"}</span>
        </button>
      </nav>
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-xs">
          <div className="bg-white w-72 h-full flex flex-col justify-between p-5 shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <span className="font-bold text-base text-gray-900">
                  {store.name}
                </span>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4 space-y-1 text-sm font-medium">
                <button
                  onClick={() => {
                    setShowWishlistOnly(false);
                    setShowSaleOnly(false);
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-start px-3 py-2.5 rounded-xl hover:bg-gray-100 text-gray-900"
                >
                  {isAr ? "جميع المنتجات" : "All Products"}
                </button>

                <button
                  onClick={() => {
                    setShowWishlistOnly(false);
                    setShowSaleOnly(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-start px-3 py-2.5 rounded-xl hover:bg-gray-100 text-rose-600 font-semibold"
                >
                  {isAr ? "العروض والخصومات 🔥" : "On Sale 🔥"}
                </button>

                <button
                  onClick={() => {
                    setShowSaleOnly(false);
                    setShowWishlistOnly(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-start px-3 py-2.5 rounded-xl hover:bg-gray-100 text-gray-900"
                >
                  {isAr
                    ? `المفضلة (${wishlist.length})`
                    : `Wishlist (${wishlist.length})`}
                </button>

                {store.whatsapp_number && (
                  <a
                    href={`https://wa.me{store.whatsapp_number.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block px-3 py-2.5 rounded-xl hover:bg-gray-100 text-emerald-700"
                  >
                    {isAr ? "تواصل معنا عبر واتساب" : "Contact via WhatsApp"}
                  </a>
                )}
              </div>
            </div>

            <button
              onClick={() => {
                setLang(isAr ? "en" : "ar");
                setIsMenuOpen(false);
              }}
              className="w-full py-2.5 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              {isAr ? "Switch to English" : "التبديل إلى العربية"}
            </button>
          </div>
          <div className="flex-1" onClick={() => setIsMenuOpen(false)} />
        </div>
      )}

      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
          <div className="bg-white w-full sm:max-w-md h-full flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-stone-200 flex justify-between items-center bg-white shrink-0">
              <div>
                <h2 className="text-base font-bold text-stone-900">
                  {isAr ? "سلة التسوق" : "Your Shopping Bag"}
                </h2>
                <p className="text-xs text-stone-400">{totalItems} item(s)</p>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-stone-600 hover:bg-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overflow-x-hidden p-5 space-y-6">
              {orderSuccess ? (
                <div className="py-12 text-center space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h3 className="text-xl font-bold text-stone-900">
                    {isAr ? "تم تأكيد طلبك!" : "Order Confirmed!"}
                  </h3>
                  <p className="text-sm text-stone-500">
                    {isAr
                      ? "أرسلنا تفاصيل الطلب إلى"
                      : "We sent your receipt to"}{" "}
                    <strong>{customerEmail}</strong>.
                  </p>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="mt-4 bg-stone-900 text-white px-6 py-2.5 rounded-xl text-sm font-medium"
                  >
                    {isAr ? "متابعة التسوق" : "Continue Shopping"}
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="text-center py-20 space-y-2">
                  <ShoppingBag className="w-10 h-10 text-stone-300 mx-auto" />
                  <p className="text-sm text-stone-400">
                    {isAr
                      ? "سلتك فارغة حالياً."
                      : "Your bag is currently empty."}
                  </p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-stone-100">
                    {cart.map((item) => (
                      <div
                        key={item.id}
                        className="py-3 first:pt-0 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {item.image && (
                            <img
                              src={item.image}
                              alt=""
                              className="w-14 h-14 rounded-xl object-cover bg-stone-100 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <h4 className="font-semibold text-sm text-stone-900 truncate">
                              {item.name}
                            </h4>
                            <p className="text-xs text-stone-500 mt-0.5">
                              {item.price.toFixed(3)} KWD
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-lg shrink-0">
                          <button
                            onClick={() => updateQty(item.id, -1)}
                            className="w-6 h-6 rounded bg-white flex items-center justify-center shadow-2xs"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold w-5 text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQty(item.id, 1)}
                            className="w-6 h-6 rounded bg-white flex items-center justify-center shadow-2xs"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="bg-stone-50 p-3.5 rounded-2xl border border-stone-200/80">
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-emerald-700 flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5" />
                          Code <strong>{appliedCoupon.code}</strong> applied
                        </span>
                        <button
                          type="button"
                          onClick={() => setAppliedCoupon(null)}
                          className="text-rose-600 hover:underline font-medium"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={couponInput}
                            onChange={(e) =>
                              setCouponInput(e.target.value.toUpperCase())
                            }
                            placeholder={isAr ? "كود الخصم" : "Discount code"}
                            className="min-w-0 flex-1 px-3 py-2 bg-white border border-stone-200 rounded-xl text-base sm:text-xs uppercase font-mono focus:outline-none focus:ring-2 focus:ring-stone-900"
                          />
                          <button
                            type="button"
                            disabled={checkingCoupon || !couponInput}
                            onClick={handleApplyCoupon}
                            className="bg-stone-900 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-stone-800 disabled:opacity-40 shrink-0"
                          >
                            {checkingCoupon ? "..." : isAr ? "تطبيق" : "Apply"}
                          </button>
                        </div>
                        {couponError && (
                          <p className="text-xs text-rose-600 mt-1.5">
                            {couponError}
                          </p>
                        )}
                        {activePromos.length > 0 && (
                          <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] text-stone-500">
                              {isAr ? "أكواد متاحة:" : "Available:"}
                            </span>
                            {activePromos.map((promo) => (
                              <button
                                key={promo.code}
                                type="button"
                                onClick={() => {
                                  setAppliedCoupon(promo);
                                  setCouponError("");
                                }}
                                className="text-[11px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-lg hover:bg-emerald-100 transition"
                              >
                                {promo.code} (
                                {promo.discount_type === "percent"
                                  ? `${promo.discount_value}%`
                                  : `${Number(promo.discount_value).toFixed(3)} KWD`}
                                )
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {appliedCoupon && eligibleSubtotal === 0 && (
                      <p className="text-[11px] text-amber-700 mt-1.5">
                        {isAr
                          ? "كود الخصم لا يشمل المنتجات المخفضة مسبقاً."
                          : "Promo codes do not apply to items already on sale."}
                      </p>
                    )}
                    {appliedCoupon &&
                      eligibleSubtotal > 0 &&
                      eligibleSubtotal < subtotal && (
                        <p className="text-[11px] text-stone-500 mt-1.5">
                          {isAr
                            ? "تم تطبيق الخصم على المنتجات غير المخفضة فقط."
                            : "Discount applied to full-price items only."}
                        </p>
                      )}
                  </div>

                  <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200/80 space-y-2 text-xs sm:text-sm">
                    <div className="flex justify-between text-stone-500">
                      <span>{isAr ? "المجموع الفرعي" : "Subtotal"}</span>
                      <span>{subtotal.toFixed(3)} KWD</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-600 font-medium">
                        <span>
                          {isAr ? "الخصم" : "Discount"} ({appliedCoupon?.code})
                        </span>
                        <span>-{discountAmount.toFixed(3)} KWD</span>
                      </div>
                    )}
                    <div className="flex justify-between text-stone-500">
                      <span>{isAr ? "رسوم التوصيل" : "Delivery Fee"}</span>
                      <span>
                        {appliedDeliveryFee === 0
                          ? isAr
                            ? "مجاني"
                            : "FREE"
                          : `${appliedDeliveryFee.toFixed(3)} KWD`}
                      </span>
                    </div>

                    <div className="flex justify-between font-bold text-base text-stone-900 pt-2 border-t border-stone-200">
                      <span>{isAr ? "الإجمالي" : "Total"}</span>
                      <span>{finalTotal.toFixed(3)} KWD</span>
                    </div>
                  </div>

                  <form onSubmit={handleCheckout} className="space-y-4">
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
                        {isAr ? "بيانات التوصيل" : "Delivery Information"}
                      </h3>
                      <input
                        type="text"
                        required
                        placeholder={isAr ? "الاسم الكامل" : "Full Name"}
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-base sm:text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-900 transition"
                      />
                      <input
                        type="email"
                        required
                        placeholder={
                          isAr
                            ? "البريد الإلكتروني (لإشعارات الطلب)"
                            : "Email Address"
                        }
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-base sm:text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-900 transition"
                      />
                      <input
                        type="tel"
                        required
                        placeholder={
                          isAr
                            ? "رقم الهاتف (مثال: 99999999)"
                            : "Kuwait Mobile (e.g. 99999999)"
                        }
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-base sm:text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-900 transition"
                      />





{isBookingStore ? (
  <div className="space-y-3 bg-stone-50 p-3.5 rounded-2xl border border-stone-200">
    <div>
      <label className="block text-xs font-semibold text-stone-700 mb-1">
        {isAr ? 'اختر التاريخ' : 'Select Date'}
      </label>
      <input
        type="date"
        min={todayStr}
        required
        value={bookingDate}
        onChange={(e) => setBookingDate(e.target.value)}
        className="w-full px-3.5 py-2 bg-white border border-stone-200 rounded-xl text-sm text-gray-900"
      />
    </div>

    <div>
      <label className="block text-xs font-semibold text-stone-700 mb-1.5">
        {isAr ? 'اختر الوقت المتاح' : 'Select Available Time'}
      </label>
      <div className="grid grid-cols-3 gap-2">
        {availableSlots.map((slot) => {
          const isTaken = bookedSlots.includes(slot)
          const isSelected = bookingTime === slot
          return (
            <button
              key={slot}
              type="button"
              disabled={isTaken}
              onClick={() => setBookingTime(slot)}
              className={`py-2 px-2 rounded-xl text-xs font-mono font-bold border transition ${
                isTaken
                  ? 'bg-stone-100 text-stone-400 border-stone-200 line-through cursor-not-allowed'
                  : isSelected
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-white text-stone-800 border-stone-200 hover:border-stone-900'
              }`}
            >
              {slot}
            </button>
          )
        })}
      </div>
    </div>
  </div>
) : (
<>

                      <div>
                        <label className="block text-xs font-medium text-stone-600 mb-1">
                          {isAr ? "المحافظة" : "Governorate"}
                        </label>
                        <select
                          value={selectedArea}
                          onChange={(e) => setSelectedArea(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-base sm:text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                        >
                          <option value="Capital">
                            {isAr ? "العاصمة" : "Capital (Al Asimah)"}
                          </option>
                          <option value="Hawalli">
                            {isAr ? "حولي" : "Hawalli"}
                          </option>
                          <option value="Farwaniya">
                            {isAr ? "الفروانية" : "Farwaniya"}
                          </option>
                          <option value="Mubarak Al-Kabeer">
                            {isAr ? "مبارك الكبير" : "Mubarak Al-Kabeer"}
                          </option>
                          <option value="Ahmadi">
                            {isAr ? "الأحمدي" : "Ahmadi"}
                          </option>
                          <option value="Jahra">
                            {isAr ? "الجهراء" : "Jahra"}
                          </option>
                        </select>
                      </div>

                      <textarea
                        required
                        rows={2}
                        placeholder={
                          isAr
                            ? "المنطقة، القطعة، الشارع، المنزل..."
                            : "Area, Block, Street, House / Building..."
                        }
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-base sm:text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-900 transition"
                      />
                  </>
)} 
                    </div>




                    <div className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
                        {isAr ? "طريقة الدفع" : "Payment Method"}
                      </h3>
                      {store.myfatoorah_token && (
                        <label
                          className={`flex items-center justify-between p-3 border rounded-xl cursor-pointer transition ${
                            paymentMethod === "MyFatoorah"
                              ? "border-stone-900 bg-stone-50"
                              : "border-stone-200 hover:bg-stone-50"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="radio"
                              name="paymentMethod"
                              checked={paymentMethod === "MyFatoorah"}
                              onChange={() => setPaymentMethod("MyFatoorah")}
                              className="accent-stone-900"
                            />
                            <span className="text-sm font-medium text-stone-900">
                              {isAr ? "دفع إلكتروني" : "Pay Online"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-[10px] font-bold text-stone-500">
                            <span className="bg-white border border-stone-200 px-1.5 py-0.5 rounded">
                              KNET
                            </span>
                            <span className="bg-white border border-stone-200 px-1.5 py-0.5 rounded">
                              Apple Pay
                            </span>
                            <span className="bg-white border border-stone-200 px-1.5 py-0.5 rounded">
                              Card
                            </span>
                          </div>
                        </label>
                      )}

                      {store.allow_cod !== false && (
                        <label
                          className={`flex items-center gap-2.5 p-3 border rounded-xl cursor-pointer transition ${
                            paymentMethod === "COD"
                              ? "border-stone-900 bg-stone-50"
                              : "border-stone-200 hover:bg-stone-50"
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={paymentMethod === "COD"}
                            onChange={() => setPaymentMethod("COD")}
                            className="accent-stone-900"
                          />
                          <span className="text-sm font-medium text-stone-900">
                            {isAr
                              ? "الدفع عند الاستلام"
                              : "Cash on Delivery (COD)"}
                          </span>
                        </label>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-stone-900 text-white py-3.5 rounded-xl text-sm font-semibold hover:bg-stone-800 active:scale-[0.99] transition disabled:opacity-50 shadow-sm"
                    >
                      {submitting
                        ? isAr
                          ? "جاري التنفيذ..."
                          : "Processing..."
                        : `${isAr ? "إتمام الطلب" : "Place Order"} • ${finalTotal.toFixed(3)} KWD`}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
