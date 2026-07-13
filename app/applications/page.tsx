import { getServerSession } from 'next-auth'
import { authOptions } from '../api/auth/[...nextauth]/route'
import { redirect } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import ApplicationsClient from './ApplicationsClient'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
const GUILD_ID = '1054413844132409414'

export default async function ApplicationsPage() {
  const session = await getServerSession(authOptions)

  // Not logged in (and therefore not a confirmed HFD Discord member) -> send
  // them to the Welcome/Login page instead of rendering anything here.
  if (!session) {
    redirect('/')
  }

  const { data: applications } = await supabase.from('applications').select('*').order('created_at', { ascending: false })
  // NEU: Lade alle Submissions
  const { data: submissions } = await supabase.from('application_submissions').select('*').order('created_at', { ascending: false })
  
  let userProfile: any = null
  let discordRolesMap: any = {}
  let userDiscordRoles: string[] = []

  if (session?.user?.id) {
    const { data: profile } = await supabase.from('profiles').select('*').eq('discord_id', session.user.id).single()
    userProfile = profile

    try {
      const rolesRes = await fetch(`https://discord.com/api/v10/guilds/${GUILD_ID}/roles`, {
        headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` },
        cache: 'no-store'
      })
      if (rolesRes.ok) {
        (await rolesRes.json()).forEach((r: any) => {
          const hexColor = r.color !== 0 ? '#' + r.color.toString(16).padStart(6, '0') : '#99aab5'
          discordRolesMap[r.id] = { name: r.name, color: hexColor }
        })
      }
    } catch (e) {}

    try {
      const memberRes = await fetch(`https://discord.com/api/v10/guilds/${GUILD_ID}/members/${session.user.id}`, {
        headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` },
        cache: 'no-store'
      })
      if (memberRes.ok) {
        const memberData = await memberRes.json()
        userDiscordRoles = memberData.roles || []
      }
    } catch (e) {}
  }

  return (
    <ApplicationsClient 
      session={session} 
      applications={applications || []} 
      submissions={submissions || []} // NEU
      userProfile={userProfile} 
      discordRolesMap={discordRolesMap}
      userDiscordRoles={userDiscordRoles}
    />
  )
}