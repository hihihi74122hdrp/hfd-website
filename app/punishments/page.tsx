import { getServerSession } from 'next-auth'
import { authOptions } from '../api/auth/[...nextauth]/route'
import { createClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import PunishmentsClient from './PunishmentsClient'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

export default async function PunishmentsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/')

  // 1. Lade die Punishments des aktuellen Users aus Supabase
  const { data: dbPunishments } = await supabase
    .from('punishments')
    .select('*')
    .eq('user_id', session.user?.id)
    .order('created_at', { ascending: false })

  // 2. Hole Discord Daten des Users für die hübsche Anzeige (Avatar, global_name)
  let discordData: any = null
  try {
    const res = await fetch(`https://discord.com/api/v10/users/${session.user?.id}`, {
      headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` },
      cache: 'no-store'
    })
    if (res.ok) discordData = await res.json()
  } catch (e) {
    console.error("Failed to fetch discord user data")
  }

  const avatarUrl = discordData?.avatar 
    ? `https://cdn.discordapp.com/avatars/${discordData.id}/${discordData.avatar}.png?size=256` 
    : `https://cdn.discordapp.com/embed/avatars/0.png`
  const displayName = discordData?.global_name || discordData?.username || session.user?.name
  const handle = discordData?.username || 'Unknown'

  return (
    <PunishmentsClient 
      punishments={dbPunishments || []} 
      avatarUrl={avatarUrl}
      displayName={displayName}
      handle={handle}
      userId={session.user?.id || ""}
    />
  )
}