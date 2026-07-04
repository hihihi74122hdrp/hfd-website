'use client'

import { SessionProvider } from 'next-auth/react'
import { ReactNode } from 'react'

// Wir akzeptieren jetzt auch die "session" als Übergabe
export default function Providers({ children, session }: { children: ReactNode, session: any }) {
  return (
    <SessionProvider session={session} refetchInterval={5 * 60} refetchOnWindowFocus={false}>
      {children}
    </SessionProvider>
  )
}