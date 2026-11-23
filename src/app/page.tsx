'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Store, CreditCard, Smartphone, Truck, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react'

export default function HomePage() {
  const [lang, setLang] = useState<'en' | 'ar'>('en')
  const isAr = lang === 'ar'
  const myWhatsApp = '965YOUR_NUMBER' // change to my phone number  e.g. '96599999999'

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-white text-gray-900">
      {/* Top Navigation */}
      <header className="border-b border-gray-100 sticky top-0 bg-white/90 backdrop-blur-md z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#18352E] text-white rounded-lg flex items-center justify-center font-bold">
              K
            </div>
            <span className="font-bold text-lg tracking-tight text-gray-900">
              {isAr ? 'متجرك الكويت' : 'your store'}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={() => setLang(isAr ? 'en' : 'ar')}
              className="text-xs font-semibold border border-gray-200 px-3 py-1.5 rounded-full hover:bg-gray-50"
            >
              {isAr ? 'English' : 'عربي'}
            </button>
            <Link
              href="/admin/login"
              className="text-xs sm:text-sm font-medium text-gray-600 hover:text-black"
            >
              {isAr ? 'تسجيل الدخول' : 'Merchant Login'}
            </Link>
            <Link
              href="/admin/login"
              className="bg-[#18352E] text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl hover:opacity-95 transition"
            >
              {isAr ? 'أنشئ متجرك' : 'Start Free'}
            </Link>
          </div>
        </div>
      </header>
      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-20 text-center space-y-6">
        <span className="inline-block bg-emerald-50 text-[#18352E] border border-emerald-200 text-xs font-bold px-3.5 py-1 rounded-full">
          {isAr ? 'مصمم خصيصاً للتجارة الإلكترونية في الكويت 🇰🇼' : 'Built for Kuwaiti Businesses 🇰🇼'}
        </span>

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-gray-900 max-w-3xl mx-auto leading-tight">
          {isAr
            ? 'أطلق متجرك الإلكتروني في الكويت خلال دقيقتين'
            : 'Launch Your Kuwaiti Online Store in 2 Minutes'}
        </h1>

        <p className="text-base sm:text-lg text-gray-500 max-w-2xl mx-auto leading-relaxed">
          {isAr
            ? 'اقبل الدفع عبر كي نت (KNET) وآبل باي والدفع عند الاستلام، وأدر طلباتك ومخزونك بكل سهولة من هاتفك.'
            : 'Accept KNET, Apple Pay, Visa/Mastercard, and Cash on Delivery. Manage products, variants, delivery fees, and receipts right from your phone.'}
        </p>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">


                 <a
            href={`https://wa.me{myWhatsApp}?text=${encodeURIComponent(
              isAr
                ? 'مرحباً، أرغب بإنشاء متجري الإلكتروني على منصتكم.'
                : 'Hi! I want to launch my online store on your platform.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto bg-[#18352E] text-white px-7 py-3.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:opacity-95 shadow-sm transition"
          >
            <span>{isAr ? 'تواصل معنا لإنشاء متجرك' : 'Launch Your Store via WhatsApp'}</span>
            {isAr ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
          </a>

          <Link
            href="/s/my-shop"
            className="w-full sm:w-auto bg-gray-100 text-gray-900 px-7 py-3.5 rounded-xl text-sm font-bold hover:bg-gray-200 transition"
          >
            {isAr ? 'معاينة متجر تجريبي' : 'View Demo Store'}
          </Link>
        </div>
      </section>

      {/* Key Features Grid */}
      <section className="bg-gray-50 border-t border-gray-100 py-16 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-gray-200/80 space-y-2.5">
            <CreditCard className="w-6 h-6 text-[#18352E]" />
            <h3 className="font-bold text-base text-gray-900">
              {isAr ? 'كي نت وآبل باي' : 'KNET & Apple Pay'}
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              {isAr
                ? 'ربط مباشر مع ماي فاتورة لتحويل الأرباح لحسابك البنكي فوراً.'
                : 'Connect your own MyFatoorah API key for direct KNET, Apple Pay, and card payouts.'}
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-200/80 space-y-2.5">
            <Smartphone className="w-6 h-6 text-[#18352E]" />
            <h3 className="font-bold text-base text-gray-900">
              {isAr ? 'رابط جاهز للانستغرام' : 'Instagram & Bio Ready'}
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              {isAr
                ? 'واجهة سريعة باللغتين العربية والإنجليزية مصممة لمتصفح الهاتف.'
                : 'Fast bilingual Arabic/English mobile storefront built for Instagram and WhatsApp shoppers.'}
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-200/80 space-y-2.5">
            <Store className="w-6 h-6 text-[#18352E]" />
            <h3 className="font-bold text-base text-gray-900">
              {isAr ? 'ألوان ومقاسات مرنة' : 'Smart Variants & Sales'}
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              {isAr
                ? 'اربط كل لون بصورته ومقاساته المتوفرة، وأطلق عروضاً مؤقتة بضغطة زر.'
                : 'Link product colors to photos, manage size/weight stock, and run timed flash sales.'}
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-200/80 space-y-2.5">
            <Truck className="w-6 h-6 text-[#18352E]" />
            <h3 className="font-bold text-base text-gray-900">
              {isAr ? 'فواتير وتوصيل الكويت' : 'Kuwait Delivery & Receipts'}
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              {isAr
                ? 'رسوم توصيل مخصصة، تنبيهات بريدية تلقائية، وطباعة فواتير بضغطة واحدة.'
                : 'Custom KWD delivery fees, automated email updates, and one-click printable receipts.'}
            </p>
          </div>
        </div>
      </section>
      {/* Pricing Plans Section */}
      <section id="pricing" className="max-w-5xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
            {isAr ? 'باقات واضحة بدون عمولة على مبيعاتك' : 'Simple Plans, 0% Sales Commission'}
          </h2>
          <p className="text-sm text-gray-500 max-w-xl mx-auto">
            {isAr
              ? 'ابدأ تجربتك المجانية لمدة 14 يوماً. أرباحك من كي نت وآبل باي تصل لحسابك البنكي مباشرة.'
              : 'Start with a 14-day free trial. Keep 100% of your KNET and Apple Pay payouts.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Plan 1: 14-Day Free Trial */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                {isAr ? 'تجربة مجانية' : 'Free Trial'}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-gray-900">0 KWD</span>
                <span className="text-xs text-gray-500">{isAr ? '/ 14 يوم' : '/ 14 days'}</span>
              </div>
              <p className="text-xs text-gray-500">
                {isAr ? 'جرب جميع المميزات قبل الاشتراك.' : 'Test every feature and take your first orders.'}
              </p>

              <ul className="space-y-2.5 pt-3 border-t border-gray-100 text-xs text-gray-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isAr ? 'منتجات وطلبات غير محدودة' : 'Unlimited products & orders'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isAr ? 'كي نت وآبل باي + الدفع عند الاستلام' : 'KNET, Apple Pay & Cash on Delivery'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isAr ? 'رابط متجر خاص بك' : 'Custom store link (/s/your-brand)'}</span>
                </li>
              </ul>
            </div>

                     <a
              href={`https://wa.me{myWhatsApp}?text=${encodeURIComponent(
                isAr
                  ? 'مرحباً، أرغب ببدء التجربة المجانية (14 يوم) لإنشاء متجري الإلكتروني.'
                  : 'Hi! I would like to start a 14-day Free Trial for my online store.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 rounded-xl border border-gray-300 text-center text-xs font-bold text-gray-900 hover:bg-gray-50 transition"
            >
              {isAr ? 'اطلب التجربة المجانية عبر واتساب' : 'Request Free Trial on WhatsApp'}
            </a>

          </div>

          {/* Plan 2: Monthly Plan */}
          <div className="bg-white p-6 rounded-2xl border-2 border-[#18352E] shadow-md flex flex-col justify-between space-y-6 relative">
            <span className="absolute -top-3 right-4 bg-[#18352E] text-white text-[10px] font-bold px-3 py-0.5 rounded-full">
              {isAr ? 'الأكثر طلباً' : 'MOST POPULAR'}
            </span>

            <div className="space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#18352E]">
                {isAr ? 'الباقة الشهرية' : 'Monthly Plan'}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-gray-900">12 KWD</span>
                <span className="text-xs text-gray-500">{isAr ? '/ شهرياً' : '/ month'}</span>
              </div>
              <p className="text-xs text-gray-500">
                {isAr ? 'مثالية للمتاجر النشطة على انستغرام وتيك توك.' : 'Everything you need to run and scale your shop.'}
              </p>

              <ul className="space-y-2.5 pt-3 border-t border-gray-100 text-xs text-gray-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isAr ? '0% عمولة على المبيعات' : '0% commission on your sales'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isAr ? 'أكواد خصم وعروض مؤقتة' : 'Promo codes & timed flash sales'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isAr ? 'طباعة فواتير وتحديثات تلقائية' : 'Printable receipts & email alerts'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isAr ? 'دعم فني مباشر عبر واتساب' : 'Direct WhatsApp support'}</span>
                </li>
              </ul>
            </div>

                     <a
              href={`https://wa.me{myWhatsApp}?text=${encodeURIComponent(
                isAr
                  ? 'مرحباً، أرغب بالاشتراك في الباقة الشهرية (12 د.ك) لإنشاء متجري الإلكتروني.'
                  : 'Hi! I would like to subscribe to the Monthly Plan (12 KWD/mo) to launch my online store.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 rounded-xl bg-[#18352E] text-white text-center text-xs font-bold hover:opacity-95 transition"
            >
              {isAr ? 'تواصل معنا للاشتراك' : 'Get Started on WhatsApp'}
            </a>

          </div>

          {/* Plan 3: Annual Plan + Free Custom Domain Help */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                {isAr ? 'الباقة السنوية (وفر شهرين)' : 'Annual Plan (Save 2 Months)'}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-gray-900">120 KWD</span>
                <span className="text-xs text-gray-500">{isAr ? '/ سنوياً' : '/ year'}</span>
              </div>
              <p className="text-xs text-gray-500">
                {isAr ? 'للعلامات التجارية الجاهزة للتوسع بهوية خاصة.' : 'Best value + free custom domain setup help.'}
              </p>

              <ul className="space-y-2.5 pt-3 border-t border-gray-100 text-xs text-gray-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isAr ? 'جميع مميزات الباقة الشهرية' : 'Everything in the Monthly Plan'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-semibold text-gray-900">
                    {isAr ? 'ربط مجاني لدومين خاص (brand.com)' : 'Free custom domain setup (brand.com)'}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isAr ? 'مساعدة في رفع المنتجات عند البدء' : 'Priority onboarding & setup help'}</span>
                </li>
              </ul>
            </div>

                     <a
              href={`https://wa.me{myWhatsApp}?text=${encodeURIComponent(
                isAr
                  ? 'مرحباً، أرغب بالاشتراك في الباقة السنوية (120 د.ك) مع ربط الدومين الخاص.'
                  : 'Hi! I would like to subscribe to the Annual Plan (120 KWD/yr) with free custom domain setup.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 rounded-xl border border-gray-900 text-center text-xs font-bold text-gray-900 hover:bg-gray-900 hover:text-white transition"
            >
              {isAr ? 'تواصل للباقة السنوية' : 'Choose Annual on WhatsApp'}
            </a>

          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} {isAr ? 'متجرك الكويت' : 'your store'}. All rights reserved.
      </footer>
    </div>
  )
}
