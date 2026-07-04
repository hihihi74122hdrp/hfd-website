import { getServerSession } from 'next-auth'
import { authOptions } from './api/auth/[...nextauth]/route'
import { createClient } from '@supabase/supabase-js'
import EmployeeCard from './components/EmployeeCard'
import { Plus } from 'lucide-react'
import Link from 'next/link'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

const RANK_CONFIG = [
  { id: '1054413844342120569', name: 'HFD | Oberbranddirektor', color: '#f1c40f', type: 'mgmt' },
  { id: '1093641843255816283', name: 'HFD | Leitender Branddirektor', color: '#f1c40f', type: 'mgmt' },
  { id: '1054413844233076824', name: 'HFD | Branddirektor', color: '#f1c40f', type: 'mgmt' },
  { id: '1308396902697402449', name: 'HFD | Brandoberinspektor', color: '#e45e5e', type: 'emp' },
  { id: '1308396847479656478', name: 'HFD | Brandinspektor', color: '#c54762', type: 'emp' },
  { id: '1307332248713826385', name: 'HFD | Hauptbrandmeister', color: '#ad1457', type: 'emp' },
  { id: '1307332334391132170', name: 'HFD | Oberbrandmeister', color: '#ad1457', type: 'emp' },
  { id: '1307332400707014716', name: 'HFD | Brandmeister', color: '#e91e63', type: 'emp' },
  { id: '1307332450552250398', name: 'HFD | Oberfeuerwehrmann', color: '#7c1010', type: 'emp' },
  { id: '1307332499869012050', name: 'HFD | Feuerwehrmann', color: '#8b1212', type: 'emp' },
]
const ON_DUTY_ROLE = '1306739674160824352'
const ROLE_GUILD_ID = '1054413844132409414'
const OWNER_ID = '927202159269928971'

async function getDiscordMembers() {
  try {
    const res = await fetch(`https://discord.com/api/v10/guilds/${ROLE_GUILD_ID}/members?limit=1000`, {
      headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` },
      next: { revalidate: 60 }
    })
    if (!res.ok) return []
    return await res.json()
  } catch { return [] }
}

export default async function Home() {
  const session = await getServerSession(authOptions)
  const members: any[] = await getDiscordMembers()
  
  const { data: siteTexts } = await supabase.from('site_texts').select('*')
  const { data: dbManagement } = await supabase.from('management').select('*')
  const { data: dbProfiles } = await supabase.from('profiles').select('*')
  
  const texts = siteTexts?.reduce((acc: any, t: any) => { acc[t.key] = t.value; return acc }, {}) || {}
  const profilesMap = dbProfiles?.reduce((acc: any, p: any) => { acc[p.discord_id] = p; return acc }, {}) || {}
  
  const isOwner = session?.user?.id === OWNER_ID
  const userProfile = (session?.user?.id) ? profilesMap[session.user.id] : null
  const canEdit = isOwner || userProfile?.can_edit_cards
  const canAddMgmt = isOwner || userProfile?.can_add_mgmt
  const canViewProfiles = isOwner || userProfile?.can_view_profiles

  const groupedMembers: any = {}
  RANK_CONFIG.forEach(rank => { groupedMembers[rank.id] = [] })

  members.forEach((m: any) => {
    RANK_CONFIG.forEach(rank => {
      if (m.roles.includes(rank.id)) {
        const dbMgmt = dbManagement?.find((db: any) => db.discord_id === m.user.id)
        groupedMembers[rank.id].push({
          id: m.user.id,
          name: dbMgmt?.custom_name || m.nick || m.user.global_name || m.user.username,
          handle: dbMgmt?.custom_handle || m.user.username,
          avatar: dbMgmt?.custom_avatar || (m.user.avatar ? `https://cdn.discordapp.com/avatars/${m.user.id}/${m.user.avatar}.png` : `https://cdn.discordapp.com/embed/avatars/0.png`),
          isOnDuty: m.roles.includes(ON_DUTY_ROLE)
        })
      }
    })
  })

  dbManagement?.forEach((mgmt: any) => {
    const exists = RANK_CONFIG.some(rank => groupedMembers[rank.id]?.some((emp: any) => emp.id === mgmt.discord_id))
    if (!exists && mgmt.rank_id) {
      groupedMembers[mgmt.rank_id]?.push({
        id: mgmt.discord_id,
        name: mgmt.custom_name || 'Unknown',
        handle: mgmt.custom_handle || 'Manual Entry',
        avatar: mgmt.custom_avatar || `https://cdn.discordapp.com/embed/avatars/1.png`,
        isOnDuty: false
      })
    }
  })

  return (
    <main className="min-h-screen bg-[#050505]">
      <div className="relative w-full h-[70vh] flex items-center justify-center overflow-hidden bg-[#050505]">
        <div className="absolute inset-0 bg-cover bg-center opacity-10" style={{backgroundImage: "url('https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=2070&auto=format&fit=crop')"}}></div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#050505] via-transparent to-[#050505]"></div>
        <div className="relative z-10 text-center px-4">
          <h1 className="text-6xl md:text-8xl font-black uppercase tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-r from-red-500 to-white drop-shadow-lg">{texts.hero_title || 'Hamburg Fire Department'}</h1>
          <p className="text-xl md:text-2xl text-gray-400 font-semibold tracking-widest uppercase">{texts.hero_subtitle || 'Hamburg Driving Roleplay'}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-4xl font-bold text-center mb-16 text-white">Employee Roster</h2>
        <div className="space-y-12">
          {RANK_CONFIG.map(rank => (
            <div key={rank.id}>
              <div className="flex items-center gap-4 mb-6">
                <h3 className="text-2xl font-bold whitespace-nowrap" style={{color: rank.color}}>{rank.name}</h3>
                <div className="h-[2px] w-full bg-gradient-to-r from-red-600/30 to-transparent"></div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {groupedMembers[rank.id]?.map((emp: any) => (
                  <EmployeeCard key={emp.id} emp={emp} canEdit={canEdit} canViewProfiles={canViewProfiles} />
                ))}
                {rank.type === 'mgmt' && canAddMgmt && session && (
                  <Link href="/admin" className="border-2 border-dashed border-white/10 rounded-2xl p-4 flex items-center justify-center text-gray-600 hover:text-red-400 hover:border-red-400/50 transition-all duration-300 h-[80px] group">
                    <Plus size={20} className="mr-2 group-hover:scale-110 transition-transform" /> Add Management
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <footer className="bg-[#050505] border-t border-white/10 mt-20 py-8 text-center text-gray-600 text-sm">
        <div className="flex justify-center gap-6 mb-2">
          <a href="/imprint" className="hover:text-red-500 transition font-medium">Imprint & Legal Disclosure</a>
          <span className="text-gray-800">|</span>
          <a href="/privacy" className="hover:text-red-500 transition font-medium">Privacy Policy</a>
        </div>
        <p className="mt-2">© {new Date().getFullYear()} Hamburg Fire Department - HDRP</p>
      </footer>
    </main>
  )
}