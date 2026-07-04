'use client'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Pencil, Check, X, AlertTriangle, Search } from 'lucide-react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

export default function ProfileClient({ profileId, isOwnProfile, canEditProfiles, canViewPunishments, initialData }: any) {
  const [showEditModal, setShowEditModal] = useState(false)
  const [showPunishmentsModal, setShowPunishmentsModal] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  
  const [rank, setRank] = useState(initialData?.displayRank || 'Guest')

  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = ''; document.body.style.overflow = ''; };
  }, []);

  async function saveProfileChanges() {
    await supabase.from('profiles').update({ custom_rank: rank }).eq('discord_id', profileId)
    setShowEditModal(false)
    window.location.reload()
  }

  const bannerStyle = initialData?.bannerUrl 
    ? { backgroundImage: `url(${initialData.bannerUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } 
    : {};

  const statusColors: any = { pending: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30', approved: 'text-red-500 bg-red-500/10 border-red-500/30', denied: 'text-gray-500 bg-gray-500/10 border-gray-500/30' };
  const statusLabels: any = { pending: 'Pending', approved: 'Approved', denied: 'Denied' };

  const filteredPunishments = initialData?.punishments?.filter((p: any) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return p.reason.toLowerCase().includes(term) || p.punishment_text.toLowerCase().includes(term);
  }) || [];

  return (
    <div className="h-[calc(100vh-4rem)] overflow-hidden bg-[#050505] flex items-center justify-center p-4 relative">
      <div className={`w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden relative ${initialData?.bannerUrl ? 'bg-gradient-to-b from-red-900/20 to-[#111111] border border-red-800/30' : 'bg-white/5 border border-white/10'}`}>
        
        <div className={`h-32 relative ${!initialData?.bannerUrl ? 'bg-gradient-to-r from-red-700 to-red-900' : ''}`} style={initialData?.bannerUrl ? bannerStyle : {}}>
          <div className="absolute -bottom-16 left-8 z-10">
            <img src={initialData?.avatarUrl || `https://cdn.discordapp.com/embed/avatars/0.png`} className="w-32 h-32 rounded-full border-4 border-[#050505] object-cover shadow-2xl" alt="Profile" />
          </div>
        </div>

        <div className="pt-20 px-8 pb-4">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-white">{initialData?.displayName || 'Loading...'}</h1>
              <p className="text-gray-400 text-lg">@{initialData?.handle || '...'}</p>
            </div>
            <div className="flex items-center gap-2">
              {isOwnProfile && <span className="bg-red-600/20 text-red-400 px-3 py-1 rounded-full text-xs font-bold border border-red-600/30">Your Profile</span>}
              {canViewPunishments && (
                <button onClick={() => setShowPunishmentsModal(true)} className="text-gray-500 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-white/5" title="View Punishments">
                  <AlertTriangle size={18}/>
                </button>
              )}
              {canEditProfiles && (
                <button onClick={() => setShowEditModal(true)} className="text-gray-500 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-white/5">
                  <Pencil size={18}/>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
            <div className="bg-black/20 border border-white/5 rounded-xl p-4">
              <p className="text-gray-500 text-sm mb-1">Discord Account Age</p>
              <p className="text-white font-bold text-xl">{initialData?.accountAgeYears || '0'} <span className="text-sm font-normal text-gray-400">Years</span></p>
              <p className="text-gray-600 text-xs mt-1">Created: {initialData?.creationDate || '...'}</p>
            </div>
            <div className="bg-black/20 border border-white/5 rounded-xl p-4 flex flex-col justify-center">
              <p className="text-gray-500 text-sm mb-1">Current Rank</p>
              <p className="font-bold text-lg leading-tight break-words" style={{ color: initialData?.rankColor || '#ffffff' }}>{rank}</p>
              <p className="text-gray-600 text-xs mt-1">{initialData?.isManualRank ? 'Manual Override' : 'Synced via Discord'}</p>
            </div>
          </div>

          <div className="mt-4 text-center text-gray-600 text-xs">
            Discord ID: {profileId}
          </div>
        </div>
      </div>

      {/* PUNISHMENTS MODAL */}
      <AnimatePresence>
        {showPunishmentsModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} transition={{ type: "spring", stiffness: 300, damping: 25 }} className="bg-[#111111] border border-white/10 rounded-2xl shadow-2xl w-full max-w-2xl p-6 relative max-h-[80vh] flex flex-col">
              <button onClick={() => {setShowPunishmentsModal(false); setSearchTerm('')}} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"><X size={20}/></button>
              <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><AlertTriangle size={20} className="text-red-500"/> Punishments for {initialData?.displayName}</h3>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16}/>
                <input type="text" placeholder="Search by Reason or Type..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full bg-black/30 border border-white/10 p-2.5 pl-9 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-600 transition" />
              </div>
              <div className="space-y-3 overflow-y-auto flex-1 pr-1">
                {filteredPunishments.length === 0 ? (
                  <p className="text-gray-500 text-sm text-center py-8">{searchTerm ? 'No matching punishments found.' : 'This user has a clean record!'}</p>
                ) : (
                  filteredPunishments.map((p: any) => (
                    <div key={p.id} className="bg-black/20 rounded-lg p-3 border border-white/5">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-semibold text-sm text-white">{p.punishment_text}</span>
                        <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded-full border ${statusColors[p.status]}`}>{statusLabels[p.status]}</span>
                      </div>
                      <p className="text-gray-400 text-xs line-clamp-2">{p.reason}</p>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EDIT MODAL (OHNE DUTY TIME) */}
      <AnimatePresence>
        {showEditModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} transition={{ type: "spring", stiffness: 300, damping: 25 }} className="bg-[#111111] border border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6 relative">
              <button onClick={() => setShowEditModal(false)} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"><X size={20}/></button>
              <h3 className="text-xl font-bold text-white mb-6">Edit Profile Override</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-400 block mb-1">Current Rank</label>
                  <select value={rank} onChange={(e) => setRank(e.target.value)} className="w-full bg-[#1a1a1a] border border-white/10 p-2.5 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-600 transition appearance-none">
                    {initialData?.rankOptions?.map((r: string) => (<option key={r} value={r} className="bg-[#1a1a1a] text-white">{r}</option>))}
                  </select>
                </div>
              </div>
              <button onClick={saveProfileChanges} className="mt-6 w-full bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-lg font-semibold flex items-center justify-center gap-2 transition shadow-lg shadow-red-600/20"><Check size={18}/> Save Changes</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}