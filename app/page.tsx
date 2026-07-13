import { getServerSession } from 'next-auth'
import { authOptions } from './api/auth/[...nextauth]/route'
import { createClient } from '@supabase/supabase-js'
import EmployeeCard from './components/EmployeeCard'
import LoginButton from './components/LoginButton'
import { Users, Activity } from 'lucide-react'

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
  { id: '1307332536783081552', name: 'HFD | Feuerwehrmannanwärter', color: '#570909', type: 'emp' },
]
const ON_DUTY_ROLE = '1306739674160824352'
const ROLE_GUILD_ID = '1054413844132409414'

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

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const session = await getServerSession(authOptions)
  const { error } = await searchParams

  const { data: siteTexts } = await supabase.from('site_texts').select('*')
  const texts = siteTexts?.reduce((acc: any, t: any) => { acc[t.key] = t.value; return acc }, {}) || {}

  // Not logged in (or not a member of the HFD Discord server, since NextAuth's
  // signIn callback already blocks non-members) -> show the Welcome/Login page.
  if (!session) {
    return (
      <main className="min-h-screen bg-[#050505] flex flex-col">
        <div className="relative flex-1 w-full flex items-center justify-center overflow-hidden bg-[#050505]">
          <div className="absolute inset-0 bg-cover bg-center opacity-10" style={{backgroundImage: "url('https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=2070&auto=format&fit=crop')"}}></div>
          <div className="absolute inset-0 bg-gradient-to-b from-[#050505] via-transparent to-[#050505]"></div>
          <div className="relative z-10 text-center px-4">
            <h1 className="text-6xl md:text-8xl font-black uppercase tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-r from-red-500 to-white drop-shadow-lg">{texts.hero_title || 'Hamburg Fire Department'}</h1>
            <p className="text-xl md:text-2xl text-gray-400 font-semibold tracking-widest uppercase mb-10">{texts.hero_subtitle || 'Hamburg Driving Roleplay'}</p>

            {error === 'not_in_server' && (
              <p className="text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 mb-8 max-w-md mx-auto text-sm font-medium">
                You need to be a member of the HFD Discord server to access this site.
              </p>
            )}

            <LoginButton size="lg" />
          </div>
        </div>

        <footer className="bg-[#050505] border-t border-white/10 py-8 text-center text-gray-600 text-sm">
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

  // Logged in and confirmed HFD member -> show the full employee roster.
  const members: any[] = await getDiscordMembers()
  const { data: dbManagement } = await supabase.from('management').select('*')
  const { data: dbProfiles } = await supabase.from('profiles').select('*')

  const profilesMap = dbProfiles?.reduce((acc: any, p: any) => { acc[p.discord_id] = p; return acc }, {}) || {}

  const isTopManagement = !!session?.user?.isTopManagement
  const userProfile = (session?.user?.id) ? profilesMap[session.user.id] : null
  const canEdit = isTopManagement || userProfile?.can_edit_cards
  const canViewProfiles = isTopManagement || userProfile?.can_view_profiles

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

  const allEmployees: any[] = Object.values(groupedMembers).flat()
  const totalEmployees = allEmployees.length
  const onDutyCount = allEmployees.filter((emp: any) => emp.isOnDuty).length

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
        <h2 className="text-4xl font-bold text-center mb-10 text-white">Employee Roster</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-16 max-w-3xl mx-auto">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex items-center gap-4 hover:border-red-600/30 hover:bg-white/10 transition duration-200">
            <div className="p-3 rounded-xl bg-red-600/10 text-red-500">
              <Users size={28} />
            </div>
            <div>
              <p className="text-3xl font-black text-white leading-none">{totalEmployees}</p>
              <p className="text-sm text-gray-400 font-semibold uppercase tracking-wide mt-1">Total Employees</p>
            </div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex items-center gap-4 hover:border-green-500/30 hover:bg-white/10 transition duration-200">
            <div className="p-3 rounded-xl bg-green-500/10 text-green-400">
              <Activity size={28} />
            </div>
            <div>
              <p className="text-3xl font-black text-white leading-none">{onDutyCount}</p>
              <p className="text-sm text-gray-400 font-semibold uppercase tracking-wide mt-1">On-Duty Employees</p>
            </div>
          </div>
        </div>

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
  )}