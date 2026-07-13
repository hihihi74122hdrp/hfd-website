import { cookies } from 'next/headers'

export async function POST() {
  const cookieStore = await cookies()
  cookieStore.delete('site_gate')
  return Response.json({ success: true })
}
