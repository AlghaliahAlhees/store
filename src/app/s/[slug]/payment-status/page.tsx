'use client'

import { Suspense, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'

function PaymentStatusContent() {
  const params = useParams()
  const searchParams = useSearchParams()
  const slug = params.slug as string
  const orderId = searchParams.get('orderId')
  const paymentId = searchParams.get('paymentId')

  const [status, setStatus] = useState<'verifying' | 'paid' | 'failed'>('verifying')

  useEffect(() => {
    if (!orderId || !paymentId) {
      setStatus('failed')
      return
    }

    const verifyPayment = async () => {
      try {
        const res = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId, paymentId }),
        })
        const data = await res.json()
        if (data.success && data.status === 'Paid') {
          setStatus('paid')
        } else {
          setStatus('failed')
        }
      } catch {
        setStatus('failed')
      }
    }

    verifyPayment()
  }, [orderId, paymentId])

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-gray-200 shadow-sm text-center space-y-4">
        {status === 'verifying' && (
          <>
            <Loader2 className="w-12 h-12 text-gray-800 animate-spin mx-auto" />
            <h1 className="text-xl font-bold text-gray-900">Verifying Payment...</h1>
            <p className="text-sm text-gray-500">Please wait while we confirm your transaction with MyFatoorah.</p>
          </>
        )}

        {status === 'paid' && (
          <>
            <CheckCircle2 className="w-14 h-14 text-green-600 mx-auto" />
            <h1 className="text-2xl font-bold text-gray-900">Payment Successful!</h1>
            <p className="text-sm text-gray-600">
              Your order <strong>#{orderId?.slice(0, 8).toUpperCase()}</strong> is confirmed. We have sent a receipt to your email.
            </p>
            <div className="pt-4">
              <Link
                href={`/s/${slug}`}
                className="inline-block bg-black text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-800"
              >
                Back to Store
              </Link>
            </div>
          </>
        )}

        {status === 'failed' && (
          <>
            <XCircle className="w-14 h-14 text-red-600 mx-auto" />
            <h1 className="text-2xl font-bold text-gray-900">Payment Not Completed</h1>
            <p className="text-sm text-gray-600">
              Your payment was canceled or declined. No money was charged.
            </p>
            <div className="pt-4">
              <Link
                href={`/s/${slug}`}
                className="inline-block bg-black text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-800"
              >
                Return to Store & Try Again
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function PaymentStatusPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading payment status...</div>}>
      <PaymentStatusContent />
    </Suspense>
  )
}
