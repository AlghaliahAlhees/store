import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

export async function POST(req: Request) {
  let createdUserId: string | null = null

  try {
    const { storeName, slug, ownerEmail, ownerPassword, storeType, days, isSubscribed } = await req.json()

    if (!storeName || !slug || !ownerEmail || !ownerPassword) {
      return NextResponse.json({ error: 'All fields are required.' }, { status: 400 })
    }

    const cleanSlug = slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')

    // 1. Validate slug BEFORE creating any user account
    const { data: existingSlug } = await supabaseAdmin
      .from('stores')
      .select('id')
      .eq('slug', cleanSlug)
      .maybeSingle()

    if (existingSlug) {
      return NextResponse.json({ error: 'This Store URL slug is already taken.' }, { status: 400 })
    }

    // 2. Create the store owner's Supabase Auth account
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: ownerEmail.trim(),
      password: ownerPassword,
      email_confirm: true,
    })

    if (authError || !authData.user) {
      return NextResponse.json({ error: authError?.message || 'Failed to create user.' }, { status: 400 })
    }

    createdUserId = authData.user.id

    // 3. Calculate trial / subscription expiry date
    const expiry = new Date()
    expiry.setDate(expiry.getDate() + (Number(days) || 14))

    // 4. Insert the store row
    const { data: store, error: storeError } = await supabaseAdmin
      .from('stores')
      .insert([
        {
          owner_id: createdUserId,
          name: storeName.trim(),
          slug: cleanSlug,
          admin_email: ownerEmail.trim(),
          store_type: storeType === 'booking' ? 'booking' : 'retail',
          trial_ends_at: expiry.toISOString(),
          is_subscribed: Boolean(isSubscribed),
          is_suspended: false,
        },
      ])
      .select()
      .single()

    if (storeError) {
      throw new Error(storeError.message)
    }

    return NextResponse.json({ success: true, store })
  } catch (err: any) {
    // Rollback: delete the newly created Auth user if any step after user creation failed
    if (createdUserId) {
      await supabaseAdmin.auth.admin.deleteUser(createdUserId)
    }
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 400 })
  }
}
