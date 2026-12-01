import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const PLATFORM_HOSTS = [
  'localhost:3000',
  '127.0.0.1:3000',
  // Replace with your main Vercel domain once deployed, e.g.:
  // 'your-platform.vercel.app',
]

export async function middleware(req: NextRequest) {
  const url = req.nextUrl.clone()
  const host = (req.headers.get('host') || '')
    .toLowerCase()
    .replace(/^www\./, '')

  // Skip platform domains, Vercel preview URLs, API routes, Next internals, and admin pages
  if (
    !host ||
    PLATFORM_HOSTS.includes(host) ||
    host.endsWith('.vercel.app') ||
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/_next') ||
    url.pathname.startsWith('/admin') ||
    url.pathname.startsWith('/super-admin') ||
    url.pathname.startsWith('/s/')
  ) {
    return NextResponse.next()
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const { data: store } = await supabase
    .from('stores')
    .select('slug')
    .eq('custom_domain', host)
    .maybeSingle()

  if (store?.slug) {
    // Rewrite theirbrand.com -> /s/their-slug (and ://theirbrand.com -> /s/their-slug/p/123)
    url.pathname = `/s/${store.slug}${url.pathname === '/' ? '' : url.pathname}`
    return NextResponse.rewrite(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
