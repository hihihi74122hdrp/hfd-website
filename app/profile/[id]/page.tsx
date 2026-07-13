import { getServerSession } from 'next-auth'
import { authOptions } from '../../api/auth/[...nextauth]/route'
import { createClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import ProfileClient from './ProfileClient'
import FadeIn from '../../components/FadeIn'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
const ROLE_GUILD_ID = '1054413844132409414'

const RANK_CONFIG = [
  { id: '1054413844342120569', name: 'HFD | Oberbranddirektor', color: '#f1c40f' },
  { id: '1093641843255816283', name: 'HFD | Leitender Branddirektor', color: '#f1c40f' },
  { id: '1054413844233076824', name: 'HFD | Branddirektor', color: '#f1c40f' },
  { id: '1308396902697402449', name: 'HFD | Brandoberinspektor', color: '#e45e5e' },
  { id: '1308396847479656478', name: 'HFD | Brandinspektor', color: '#c54762' },
  { id: '1307332248713826385', name: 'HFD | Hauptbrandmeister', color: '#ad1457' },
  { id: '1307332334391132170', name: 'HFD | Oberbrandmeister', color: '#ad1457' },
  { id: '1307332400707014716', name: 'HFD | Brandmeister', color: '#e91e63' },
  { id: '1307332450552250398', name: 'HFD | Oberfeuerwehrmann', color: '#7c1010' },
  { id: '1307332499869012050', name: 'HFD | Feuerwehrmann', color: '#8b1212' },
  { id: '1307332536783081552', name: 'HFD | Feuerwehrmannanwärter', color: '#570909' },
]

function getDiscordCreationDate(id: string) {
  const discordEpoch = BigInt(1420070400000)
  const timestamp = (BigInt(id) >> BigInt(22)) + discordEpoch
  return new Date(Number(timestamp))
}

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: profileId } = await params
  const session = await getServerSession(authOptions)
  if (!session) redirect('/')

  const isOwnProfile = session.user?.id === profileId

  const { data: dbProfiles } = await supabase.from('profiles').select('*')
  const userProfile = dbProfiles?.find((p: any) => p.discord_id === session.user?.id)
  const targetProfile = dbProfiles?.find((p: any) => p.discord_id === profileId)
  const isTopManagement = !!session.user?.isTopManagement
  const canView = isOwnProfile || isTopManagement || userProfile?.can_view_profiles
  const canEditProfiles = isTopManagement || userProfile?.can_edit_profiles
  const canViewPunishments = isOwnProfile || isTopManagement || userProfile?.can_view_punishments

  if (!canView) return <div className="text-red-500 text-center py-20 text-3xl font-bold">Access Denied</div>

  const res = await fetch(`https://discord.com/api/v10/users/${profileId}`, { headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` }, cache: 'no-store' })
  const discordData = await res.json()
  if (!discordData || !discordData.id) return <div className="text-red-500 text-center py-20 text-3xl font-bold">User not found</div>

  const { data: dbManagement } = await supabase.from('management').select('*').eq('discord_id', profileId).single()
  const avatarUrl = dbManagement?.custom_avatar || (discordData.avatar ? `https://cdn.discordapp.com/avatars/${discordData.id}/${discordData.avatar}.png?size=256` : `https://cdn.discordapp.com/embed/avatars/0.png`)
  const displayName = dbManagement?.custom_name || discordData.global_name || discordData.username
  const handle = dbManagement?.custom_handle || discordData.username
  const bannerUrl = discordData.banner ? `https://cdn.discordapp.com/banners/${discordData.id}/${discordData.banner}.png?size=1024` : null;

  let displayRank = "Guest";
  let rankColor = "#9ca3af";

  if (targetProfile?.custom_rank) {
    displayRank = targetProfile.custom_rank;
    const foundRank = RANK_CONFIG.find(r => r.name === targetProfile.custom_rank);
    if (foundRank) rankColor = foundRank.color;
  } else {
    try {
      const memberRes = await fetch(`https://discord.com/api/v10/guilds/${ROLE_GUILD_ID}/members/${profileId}`, { headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` }, cache: 'no-store' })
      if (memberRes.ok) {
        const memberData = await memberRes.json()
        for (const rank of RANK_CONFIG) {
          if (memberData.roles.includes(rank.id)) {
            displayRank = rank.name;
            rankColor = rank.color;
            break;
          }
        }
      }
    } catch (e) {
      console.error(`Failed to fetch guild member data for rank lookup (user ${profileId}):`, e)
    }
  }

  const creationDate = getDiscordCreationDate(profileId)
  const accountAgeDays = Math.floor((Date.now() - creationDate.getTime()) / (1000 * 60 * 60 * 24))
  const accountAgeYears = (accountAgeDays / 365).toFixed(1)

  const { data: dbPunishments } = await supabase.from('punishments').select('*').eq('user_id', profileId).order('created_at', { ascending: false });
  const profileDataForClient = {
    avatarUrl, displayName, handle, displayRank, rankColor, bannerUrl,
    isManualRank: !!targetProfile?.custom_rank,
    accountAgeYears,
    creationDate: creationDate.toLocaleDateString(),
    rankOptions: RANK_CONFIG.map(r => r.name),
    punishments: dbPunishments || [],
  }

  return (
    <FadeIn>
      <ProfileClient 
        profileId={profileId} 
        isOwnProfile={isOwnProfile} 
        canEditProfiles={canEditProfiles} 
        canViewPunishments={canViewPunishments}
        initialData={profileDataForClient} 
      />
    </FadeIn>
  )
}