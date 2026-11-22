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
    const body = await request.json()
    const { store_id, customer_name, customer_email, customer_phone, shipping_address, items, total_amount } = body

    // 1. Look up the store's name and notification email
    const { data: store, error: storeError } = await supabase
      .from('stores')
      .select('name, admin_email')
      .eq('id', store_id)
      .single()

    if (storeError || !store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 })
    }

    // 2. Insert order linked to this store_id
    const { data: order, error } = await supabase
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
          status: 'Pending',
        },
      ])
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    const orderShortId = order.id.slice(0, 8).toUpperCase()
    const itemsListHtml = items
      .map((item: any) => `<li>${item.quantity}x ${item.name} - ${Number(item.price).toFixed(3)} KWD</li>`)
      .join('')

    // 3. Email the Specific Store Owner
    if (store.admin_email) {
      await resend.emails.send({
        from: `${store.name} Orders <onboarding@resend.dev>`,
        to: store.admin_email,
        subject: `[${store.name}] New Order #${orderShortId} (${Number(total_amount).toFixed(3)} KWD)`,
        html: `
          <h2>New Order for ${store.name}!</h2>
          <p><strong>Order ID:</strong> #${orderShortId}</p>
          <p><strong>Customer:</strong> ${customer_name} (${customer_phone})</p>
          <p><strong>Address:</strong> ${shipping_address}</p>
          <h3>Items:</h3>
          <ul>${itemsListHtml}</ul>
          <p><strong>Total:</strong> ${Number(total_amount).toFixed(3)} KWD</p>
        `,
      })
    }

    // 4. Email the Customer
    await resend.emails.send({
      from: `${store.name} <onboarding@resend.dev>`,
      to: customer_email,
      subject: `Order Confirmation #${orderShortId} - ${store.name}`,
      html: `
        <h2>Thank you for ordering from ${store.name}, ${customer_name}!</h2>
        <p>We received your order <strong>#${orderShortId}</strong> (Status: <strong>Pending</strong>).</p>
        <h3>Order Summary:</h3>
        <ul>${itemsListHtml}</ul>
        <p><strong>Total:</strong> ${Number(total_amount).toFixed(3)} KWD</p>
        <p>We will email you as soon as your order status updates!</p>
      `,
    })

    return NextResponse.json({ success: true, order })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
