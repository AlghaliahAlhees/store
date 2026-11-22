import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { store_id, customer_name, customer_email, customer_phone, shipping_address, items, total_amount } = body

    // 1. Fetch store's MyFatoorah credentials
    const { data: store, error: storeError } = await supabase
      .from('stores')
      .select('slug, myfatoorah_token, myfatoorah_is_live')
      .eq('id', store_id)
      .single()

    if (storeError || !store || !store.myfatoorah_token) {
      return NextResponse.json({ error: 'Online payment is not configured for this store.' }, { status: 400 })
    }

    // 2. Create order in Supabase as 'Awaiting Payment'
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert([
        {
          store_id,
          customer_name,
          customer_email,
          customer_phone,
          shipping_address,
          items,
          total_amount,
          status: 'Awaiting Payment',
          payment_method: 'MyFatoorah',
          payment_status: 'Unpaid',
        },
      ])
      .select()
      .single()

    if (orderError || !order) {
      return NextResponse.json({ error: orderError?.message || 'Failed to create order' }, { status: 400 })
    }

    // 3. Call MyFatoorah SendPayment API (must use api. or apitest. subdomain)

      const mfBaseUrl = store.myfatoorah_is_live
      ? 'https://myfatoorah.com'
      : 'https://myfatoorah.com'

    const origin = request.headers.get('origin') || ''
    const baseDomain = origin.includes('localhost') ? 'https://example.com' : origin
    const callbackUrl = `${baseDomain}/s/${store.slug}/payment-status?orderId=${order.id}`
    const cleanToken = store.myfatoorah_token.replace(/\s+/g, '')

    const mfResponse = await fetch(`${mfBaseUrl}/v2/SendPayment`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        NotificationOption: 'LNK',
        InvoiceValue: Number(Number(total_amount).toFixed(3)),
        CustomerName: customer_name,
        CustomerEmail: customer_email,
        CustomerMobile: customer_phone.replace(/\D/g, '').slice(-8) || '99999999',
        CallBackUrl: callbackUrl,
        ErrorUrl: callbackUrl,
        Language: 'EN',
        DisplayCurrencyIso: 'KWD',
        CustomerReference: order.id,
      }),
    })

    const rawText = await mfResponse.text()
    console.log('MyFatoorah URL:', `${mfBaseUrl}/v2/SendPayment`, 'Status:', mfResponse.status)

    let mfData: any
    try {
      mfData = JSON.parse(rawText)
    } catch {
      return NextResponse.json(
        { error: `MyFatoorah HTTP ${mfResponse.status}: Check that your API token is valid and matches Live/Test mode.` },
        { status: 400 }
      )
    }

    if (!mfResponse.ok || !mfData.IsSuccess) {
      return NextResponse.json(
        { error: mfData.Message || mfData.ValidationErrors?.[0]?.Error || 'MyFatoorah rejected the payment request' },
        { status: 400 }
      )
    }

    // 4. Save MyFatoorah InvoiceId on the order
    await supabase
      .from('orders')
      .update({ myfatoorah_invoice_id: String(mfData.Data.InvoiceId) })
      .eq('id', order.id)

    return NextResponse.json({
      success: true,
      paymentUrl: mfData.Data.InvoiceURL,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
