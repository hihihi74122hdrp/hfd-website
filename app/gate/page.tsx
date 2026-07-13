import GateClient from './GateClient'

/**
 * Password gate page — the first thing anyone sees when visiting the site.
 *
 * GDPR / Privacy requirements:
 * - Zero external resources (no CDN fonts, no external images, no analytics)
 * - All styling is inline or from the co-located CSS file
 * - Password verification happens server-side via /api/gate/verify
 * - Only a technically-necessary httpOnly cookie is set on success
 */
export default function GatePage() {
  return <GateClient />
}
