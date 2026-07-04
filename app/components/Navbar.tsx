'use client'
import { useSession, signIn, signOut } from 'next-auth/react'
import { LogOut, LayoutGrid, User, AlertTriangle } from 'lucide-react'
import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import Link from 'next/link'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
const OWNER_ID = '927202159269928971'

export default function Navbar() {
  const { data: session } = useSession()
  const [siteTitle, setSiteTitle] = useState('Hamburg Fire Department')
  const [userProfile, setUserProfile] = useState<any>(null)

  useEffect(() => {
    const fetchTitle = async () => {
      const { data } = await supabase.from('site_texts').select('value').eq('key', 'site_title').single()
      if (data) setSiteTitle(data.value)
    }
    fetchTitle()
  }, [])

  useEffect(() => {
    const userId = session?.user?.id;
    if (userId) {
      const fetchProfile = async () => {
        const { data } = await supabase.from('profiles').select('can_access_dashboard').eq('discord_id', userId).single()
        setUserProfile(data)
      }
      fetchProfile()
    }
  }, [session])

  const isOwner = session?.user?.id === OWNER_ID
  const canAccessDashboard = isOwner || userProfile?.can_access_dashboard

  return (
    <nav className="sticky top-0 z-50 bg-black/90 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-3 group">
              <img src="https://i.imgur.com/LAQ5zKd.png" className="w-10 h-10 rounded-full object-cover border-2 border-red-600 group-hover:border-red-400 transition" alt="HFD Logo" />
              <span className="font-bold text-lg tracking-wider text-white group-hover:text-red-400 transition hidden sm:block">{siteTitle}</span>
            </Link>
            
            {/* NEU: ml-4 fügt einen leichten Abstand zum HFD Text hinzu */}
            <Link href="/applications" className="ml-4 text-sm font-medium text-gray-400 hover:text-white transition">
              Applications
            </Link>
          </div>

          <div>
            {session ? (
              <div className="relative group">
                <button className="flex items-center gap-3 bg-white/5 hover:bg-white/10 pl-3 pr-4 py-2 rounded-full transition border border-white/10">
                  <img src={session.user?.image || ""} className="w-8 h-8 rounded-full border-2 border-red-600 object-cover" alt="Avatar" />
                  <span className="text-sm font-semibold text-gray-200 hidden sm:block">{session.user?.name}</span>
                </button>

                <div className="absolute right-0 top-full pt-2 z-50 transition-all duration-200 origin-top-right scale-95 opacity-0 pointer-events-none group-hover:scale-100 group-hover:opacity-100 group-hover:pointer-events-auto">
                  <div className="w-48 bg-[#111111] border border-white/10 rounded-lg shadow-xl py-2">
                    <Link href={`/profile/${session.user?.id}`} className="flex items-center gap-2 px-4 py-2 text-gray-300 hover:bg-red-600/20 hover:text-red-400 transition">
                      <User size={16}/> Profile
                    </Link>
                    <Link href="/punishments" className="flex items-center gap-2 px-4 py-2 text-gray-300 hover:bg-red-600/20 hover:text-red-400 transition">
                      <AlertTriangle size={16}/> Punishments
                    </Link>
                    {canAccessDashboard && (
                      <Link href="/admin" className="flex items-center gap-2 px-4 py-2 text-gray-300 hover:bg-red-600/20 hover:text-red-400 transition">
                        <LayoutGrid size={16}/> Admin Dashboard
                      </Link>
                    )}
                    <button onClick={() => signOut()} className="w-full text-left flex items-center gap-2 px-4 py-2 text-gray-300 hover:bg-red-600/20 hover:text-red-400 transition">
                      <LogOut size={16}/> Logout
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button onClick={() => signIn('discord')} className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-lg font-bold text-sm transition shadow-lg shadow-red-600/20">
                Login with Discord
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}