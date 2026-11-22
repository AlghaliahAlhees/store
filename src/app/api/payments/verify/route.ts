import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(request: Request) {
  try {
    const { orderId, paymentId } = await request.json()

    // 1. Fetch order + store credentials
    const { data: order } = await supabase
      .from('orders')
      .select('*, stores(name, admin_email, myfatoorah_token, myfatoorah_is_live)')
      .eq('id', orderId)
      .single()

    if (!order || !order.stores) {
      return NextResponse.json({ error: 'Order or store not found' }, { status: 404 })
    }

    // If already verified, return success immediately
    if (order.payment_status === 'Paid') {
      return NextResponse.json({ success: true, status: 'Paid', order })
    }

    const store = order.stores

  const mfBaseUrl = store.myfatoorah_is_live
? 'https://myfatoorah.com'
  : 'https://myfatoorah.com'

    // const mfBaseUrl = store.myfatoorah_is_live
    //   ? 'https://api.myfatoorah.com'
    //   : 'https://apitest.myfatoorah.com'
    const cleanToken = store.myfatoorah_token.replace(/\s+/g, '')

    // 2. Ask MyFatoorah to verify this paymentId
    const mfRes = await fetch(`${mfBaseUrl}/v2/GetPaymentStatus`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        Key: paymentId,
        KeyType: 'PaymentId',
      }),
    })

    const rawText = await mfRes.text()
    let mfData: any
    try {
      mfData = JSON.parse(rawText)
    } catch {
      return NextResponse.json({ error: 'Invalid response from MyFatoorah' }, { status: 400 })
    }

    const invoiceStatus = mfData?.Data?.InvoiceStatus

    if (mfData.IsSuccess && invoiceStatus === 'Paid') {
      // 3. Mark order as Paid & Pending fulfillment
      await supabase
        .from('orders')
        .update({
          payment_status: 'Paid',
          status: 'Pending',
        })
        .eq('id', orderId)

      const orderShortId = order.id.slice(0, 8).toUpperCase()
      const itemsListHtml = order.items
        .map((item: any) => `<li>${item.quantity}x ${item.name} - ${Number(item.price).toFixed(3)} KWD</li>`)
        .join('')

      // 4. Send Resend Emails to Store Admin & Customer
      if (store.admin_email) {
        await resend.emails.send({
          from: `${store.name} Orders <onboarding@resend.dev>`,
          to: store.admin_email,
          subject: `[PAID] New Order #${orderShortId} (${Number(order.total_amount).toFixed(3)} KWD)`,
          html: `
            <h2>New Paid Order for ${store.name}!</h2>
            <p><strong>Payment Method:</strong> MyFatoorah (PAID)</p>
            <p><strong>Order ID:</strong> #${orderShortId}</p>
            <p><strong>Customer:</strong> ${order.customer_name} (${order.customer_phone})</p>
            <p><strong>Address:</strong> ${order.shipping_address}</p>
            <ul>${itemsListHtml}</ul>
            <p><strong>Total Paid:</strong> ${Number(order.total_amount).toFixed(3)} KWD</p>
          `,
        })
      }

      await resend.emails.send({
        from: `${store.name} <onboarding@resend.dev>`,
        to: order.customer_email,
        subject: `Payment Receipt & Order #${orderShortId} - ${store.name}`,
        html: `
          <h2>Payment Confirmed! Thank you, ${order.customer_name}.</h2>
          <p>We received your payment of <strong>${Number(order.total_amount).toFixed(3)} KWD</strong> for order <strong>#${orderShortId}</strong>.</p>
          <ul>${itemsListHtml}</ul>
          <p>We will notify you by email as soon as your order ships!</p>
        `,
      })

      return NextResponse.json({ success: true, status: 'Paid' })
    }

    // 5. If payment failed, expired, or was canceled, mark it in Supabase
    await supabase
      .from('orders')
      .update({
        payment_status: 'Failed',
        status: 'Payment Failed',
      })
      .eq('id', orderId)

    return NextResponse.json({ success: false, status: invoiceStatus || 'Failed' })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
