import './globals.css'
import { getServerSession } from 'next-auth'
import { authOptions } from './api/auth/[...nextauth]/route'
import Navbar from './components/Navbar'
import Providers from './components/Providers'
import { ReactNode } from 'react'

export const metadata = {
  title: 'Hamburg Fire Department | HDRP',
  icons: {
    icon: 'https://i.imgur.com/LAQ5zKd.png',
  },
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Session wird JETZT schon auf dem Server geholt!
  const session = await getServerSession(authOptions)

  return (
    <html lang="en">
      <body className="antialiased">
        {/* Session wird direkt an den Provider übergeben */}
        <Providers session={session}>
          <Navbar />
          {children}
        </Providers>
      </body>
    </html>
  )
}