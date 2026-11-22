import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function proxy(req: NextRequest) {
  const url = req.nextUrl.clone()
const hostname = req.headers.get('host')?.split(':')[0].toLowerCase() || ''

  // Replace 'yourdomain.com' with your own main platform domain once deployed
const mainDomains = ['localhost', '127.0.0.1', 'yourdomain.com', '://yourdomain.com']
  const isVercelPreview = hostname.endsWith('.vercel.app')

  // If visitor is on your main platform domain or localhost, proceed normally
  if (mainDomains.includes(hostname) || isVercelPreview) {
    return NextResponse.next()
  }

  // Skip API routes and static files
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/_next')) {
    return NextResponse.next()
  }

  // Look up which store owns this custom domain
  const cleanDomain = hostname.replace(/^www\./, '')
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const { data: store } = await supabase
    .from('stores')
    .select('slug')
    .or(`custom_domain.eq.${cleanDomain},custom_domain.eq.www.${cleanDomain}`)
    .maybeSingle()

  if (store?.slug) {
    // Rewrite theirbrand.com -> /s/store-slug and ://theirbrand.com -> /s/store-slug/p/123
    url.pathname = `/s/${store.slug}${url.pathname === '/' ? '' : url.pathname}`
    return NextResponse.rewrite(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
