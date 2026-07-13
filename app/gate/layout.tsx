import { ReactNode } from 'react'

/**
 * Minimal layout for the /gate route.
 * No Navbar, no SessionProvider, no external resources.
 * This ensures the gate page is 100% data-neutral and GDPR-compliant.
 */
export const metadata = {
  title: 'Access | Hamburg Fire Department',
}

export default function GateLayout({ children }: { children: ReactNode }) {
  return children
}
