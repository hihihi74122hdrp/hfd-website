import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Validate the gate cookie by recomputing the HMAC and comparing.
 * Uses the Web Crypto API (available in Edge runtime / middleware).
 */
async function isGateCookieValid(cookieValue: string, secret: string): Promise<boolean> {
  try {
    // Cookie format: "timestamp.signature"
    const dotIndex = cookieValue.indexOf('.')
    if (dotIndex === -1) return false

    const payload = cookieValue.substring(0, dotIndex)
    const signature = cookieValue.substring(dotIndex + 1)

    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )
    const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(payload))
    const expectedSignature = Array.from(new Uint8Array(signatureBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')

    return signature === expectedSignature
  } catch {
    return false
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Skip the gate page itself and its verify API
  if (pathname === '/gate' || pathname.startsWith('/api/gate/')) {
    // Set a custom header so the root layout knows to skip
    // Navbar / Providers / session-fetching on the gate page.
    const response = NextResponse.next()
    if (pathname === '/gate') {
      response.headers.set('x-gate-page', '1')
    }
    return response
  }

  // Skip NextAuth routes so the OAuth flow works after gate entry
  if (pathname.startsWith('/api/auth/')) {
    return NextResponse.next()
  }

  // Check for the gate cookie
  const gateCookie = request.cookies.get('site_gate')?.value
  const secret = process.env.NEXTAUTH_SECRET

  if (!gateCookie || !secret) {
    const gateUrl = request.nextUrl.clone()
    gateUrl.pathname = '/gate'
    gateUrl.search = ''
    return NextResponse.redirect(gateUrl)
  }

  const valid = await isGateCookieValid(gateCookie, secret)
  if (!valid) {
    const gateUrl = request.nextUrl.clone()
    gateUrl.pathname = '/gate'
    gateUrl.search = ''
    return NextResponse.redirect(gateUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico, sitemap.xml, robots.txt
     * - Files with extensions (public folder assets like .svg, .png, etc.)
     */
    '/((?!_next/static|_next/image|favicon\\.ico|sitemap\\.xml|robots\\.txt|.*\\..*).*)',
  ],
}
