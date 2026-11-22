import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
const resend = new Resend(process.env.RESEND_API_KEY)

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await request.json()

    // Case A: Full Order & Customer Details Edit (from Edit Modal)
    if (body.isFullEdit) {
      const { customer_name, customer_email, customer_phone, shipping_address, items, discount_amount, total_amount } = body

      const { data: updatedOrder, error } = await supabase
        .from('orders')
        .update({
          customer_name,
          customer_email,
          customer_phone,
          shipping_address,
          items,
          discount_amount: Number(discount_amount || 0),
          total_amount,
        })
        .eq('id', id)
        .select('*, stores(name)')
        .single()

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }

      return NextResponse.json({ success: true, order: updatedOrder })
    }

    // Case B: Status Change Only (Sends Email Update to Customer)
    const { status } = body
    const { data: order, error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', id)
      .select('*, stores(name)')
      .single()

    if (error || !order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const storeName = order.stores?.name || 'Our Store'
    const shortId = order.id.slice(0, 8).toUpperCase()

    await resend.emails.send({
      from: `${storeName} <onboarding@resend.dev>`,
      to: order.customer_email,
      subject: `Order #${shortId} is now ${status}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Order Status Update from ${storeName}</h2>
          <p>Hi ${order.customer_name},</p>
          <p>Your order <strong>#${shortId}</strong> has been updated to: <strong>${status}</strong>.</p>
          <p>Delivery Address: ${order.shipping_address}</p>
        </div>
      `,
    })

    return NextResponse.json({ success: true, order })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
