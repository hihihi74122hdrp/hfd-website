import './globals.css'
import { getServerSession } from 'next-auth'
import { authOptions } from './api/auth/[...nextauth]/route'
import Navbar from './components/Navbar'
import Providers from './components/Providers'
import GateKeeper from './components/GateKeeper'
import { ReactNode } from 'react'
import { headers } from 'next/headers'

export const metadata = {
  title: 'Hamburg Fire Department | HDRP',
  icons: {
    icon: 'https://i.imgur.com/LAQ5zKd.png',
  },
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const headersList = await headers()
  const isGatePage = headersList.get('x-gate-page') === '1'

  // On the gate page: skip session fetching, Navbar, and Providers entirely
  // to keep it 100% free of external requests (GDPR-compliant).
  if (isGatePage) {
    return (
      <html lang="en">
        <body className="antialiased">
          {children}
        </body>
      </html>
    )
  }

  // Session wird JETZT schon auf dem Server geholt!
  const session = await getServerSession(authOptions)

  return (
    <html lang="en">
      <body className="antialiased">
        <GateKeeper />
        {/* Session wird direkt an den Provider übergeben */}
        <Providers session={session}>
          <Navbar />
          {children}
        </Providers>
      </body>
    </html>
  )
}
