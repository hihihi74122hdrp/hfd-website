import { cookies } from 'next/headers'

/**
 * Sign a payload with HMAC-SHA256 using the NEXTAUTH_SECRET.
 * Returns "payload.signature" string.
 */
async function signPayload(payload: string, secret: string): Promise<string> {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(payload))
  const signature = Array.from(new Uint8Array(signatureBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
  return `${payload}.${signature}`
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { password } = body

    const correctPassword = process.env.SITE_PASSWORD
    if (!correctPassword) {
      console.error('Password Verification Error: SITE_PASSWORD environment variable is not defined.')
      return Response.json({ error: 'Server configuration error' }, { status: 500 })
    }

    console.log('Password Verification Debug:', {
      receivedLength: password?.length,
      expectedLength: correctPassword.length,
      receivedMasked: password ? `${password.slice(0, 3)}...${password.slice(-3)}` : 'none',
      expectedMasked: `${correctPassword.slice(0, 3)}...${correctPassword.slice(-3)}`,
    })

    // Compare directly, or handle cases where the backslash might be preserved literally
    const match = password === correctPassword || password === correctPassword.replace('\\$', '$')

    if (!password || !match) {
      return Response.json({ error: 'Incorrect password' }, { status: 401 })
    }

    // Password is correct — create a signed cookie
    const secret = process.env.NEXTAUTH_SECRET
    if (!secret) {
      return Response.json({ error: 'Server configuration error' }, { status: 500 })
    }

    const payload = `gate_${Date.now()}`
    const signedValue = await signPayload(payload, secret)

    const cookieStore = await cookies()
    const isProduction = process.env.NODE_ENV === 'production'

    cookieStore.set('site_gate', signedValue, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      path: '/',
    })

    return Response.json({ success: true })
  } catch {
    return Response.json({ error: 'Invalid request' }, { status: 400 })
  }
}
