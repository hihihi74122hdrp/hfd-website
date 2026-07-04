import { getServerSession } from 'next-auth'
import { authOptions } from '../api/auth/[...nextauth]/route'
import { createClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import AdminClient from './AdminClient'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
const OWNER_ID = '927202159269928971'
const GUILD_ID = '1054413844132409414'

export default async function AdminPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/')

  const { data: profiles } = await supabase.from('profiles').select('*')
  const { data: siteTexts } = await supabase.from('site_texts').select('*')
  const { data: dbPunishments } = await supabase.from('punishments').select('*').order('created_at', { ascending: false });
  const { data: dbBotMessages } = await supabase.from('bot_messages').select('*')
  
  const isOwner = session.user?.id === OWNER_ID
  const userProfile = profiles?.find((p: any) => p.discord_id === session.user?.id)
  
  const hasAccess = isOwner || userProfile?.can_access_dashboard
  if (!hasAccess) redirect('/')

  const punishmentUsersMap: any = {};
  if (dbPunishments && dbPunishments.length > 0) {
    const uniqueUserIds = [...new Set(dbPunishments.map((p: any) => p.user_id))];
    for (const userId of uniqueUserIds) {
      try {
        const res = await fetch(`https://discord.com/api/v10/users/${userId}`, { headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` }, cache: 'no-store' });
        if (res.ok) { const data = await res.json(); punishmentUsersMap[userId] = data.global_name || data.username; } 
        else { punishmentUsersMap[userId] = `Unknown (${userId})`; }
      } catch { punishmentUsersMap[userId] = `Unknown (${userId})`; }
    }
  }

  const discordRolesMap: any = {};
  const discordEmojisMap: any = {};
  try {
    const rolesRes = await fetch(`https://discord.com/api/v10/guilds/${GUILD_ID}/roles`, { headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` }, cache: 'no-store' });
    if (rolesRes.ok) {
      (await rolesRes.json()).forEach((r: any) => {
        const hexColor = r.color !== 0 ? '#' + r.color.toString(16).padStart(6, '0') : '#99aab5';
        discordRolesMap[r.id] = { name: r.name, color: hexColor };
      });
    }

    const emojisRes = await fetch(`https://discord.com/api/v10/guilds/${GUILD_ID}/emojis`, { headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` }, cache: 'no-store' });
    if (emojisRes.ok) {
      (await emojisRes.json()).forEach((e: any) => {
        const ext = e.animated ? 'gif' : 'png';
        discordEmojisMap[e.id] = `<img src="https://cdn.discordapp.com/emojis/${e.id}.${ext}?size=24" alt="${e.name}" style="width:20px;height:20px;display:inline-block;vertical-align:middle;" />`;
      });
    }
  } catch (e) { console.error("Failed to fetch guild roles/emojis") }

  return (
    <AdminClient 
      profiles={profiles || []} 
      siteTexts={siteTexts || []} 
      isOwner={isOwner} 
      currentUserId={session.user?.id || ""} 
      punishments={dbPunishments || []}
      punishmentUsersMap={punishmentUsersMap}
      botMessages={dbBotMessages || []}
      discordRolesMap={discordRolesMap}
      discordEmojisMap={discordEmojisMap}
    />
  )
}