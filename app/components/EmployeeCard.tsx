'use client'
import { Pencil, Check, X, Trash2, EyeOff } from 'lucide-react'
import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

interface EmployeeData {
  id: string; name: string; handle: string; avatar: string; isOnDuty: boolean;
}

export default function EmployeeCard({ emp, canEdit, canViewProfiles }: { emp: EmployeeData, canEdit: boolean, canViewProfiles: boolean }) {
  const [showModal, setShowModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showNoProfileModal, setShowNoProfileModal] = useState(false)
  const [name, setName] = useState(emp.name)
  const [handle, setHandle] = useState(emp.handle)
  const [avatar, setAvatar] = useState(emp.avatar)

  useEffect(() => {
    if (showModal || showDeleteModal || showNoProfileModal) { document.body.style.overflow = 'hidden'; } 
    else { document.body.style.overflow = ''; }
    return () => { document.body.style.overflow = ''; };
  }, [showModal, showDeleteModal, showNoProfileModal]);

  async function saveChanges() {
    await supabase.from('management').upsert({ discord_id: emp.id, custom_name: name, custom_handle: handle, custom_avatar: avatar }, { onConflict: 'discord_id' })
    setShowModal(false)
    window.location.reload()
  }

  async function deleteCard() {
    await supabase.from('management').delete().eq('discord_id', emp.id)
    setShowDeleteModal(false); setShowModal(false)
    window.location.reload()
  }

  // Wenn jemand keine Rechte hat, wird das Popup geöffnet und der Link gestoppt
  function handleRestrictedClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!canViewProfiles) {
      e.preventDefault();
      setShowNoProfileModal(true);
    }
  }

  // FIX: Stoppt das Weiterleiten zum Profil UND öffnet das Edit-Popup
  function handleEditClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault(); 
    e.stopPropagation(); 
    setShowModal(true);
  }

  return (
    <>
      {/* Der Link ist jetzt das Hauptelement der Karte */}
      <Link 
        href={canViewProfiles ? `/profile/${emp.id}` : '#'} 
        onClick={handleRestrictedClick}
        className="group relative block bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center justify-between hover:bg-white/10 hover:border-red-600/30 transition duration-200 hover:shadow-lg hover:shadow-red-600/5"
      >
        <div className="flex items-center gap-4 overflow-hidden">
          <img src={emp.avatar} className="w-12 h-12 rounded-full ring-2 ring-black/50 object-cover" alt={emp.name} />
          <div className="min-w-0">
            <h4 className="text-white font-semibold truncate">{name}</h4>
            <p className="text-gray-400 text-sm truncate">@{handle}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 pl-4">
          <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold transition-colors duration-300 ${emp.isOnDuty ? 'bg-green-500/10 text-green-400' : 'bg-gray-500/10 text-gray-500'}`}>
            <span className={`w-2 h-2 rounded-full transition-colors duration-300 ${emp.isOnDuty ? 'bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.5)]' : 'bg-gray-600'}`}></span>
            {emp.isOnDuty ? 'On Duty' : 'Off Duty'}
          </div>
          
          {/* Der Stift nutzt jetzt die handleEditClick Funktion */}
          {canEdit && (
            <button onClick={handleEditClick} className="text-gray-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-200 relative z-10">
              <Pencil size={16} />
            </button>
          )}
        </div>
      </Link>

      <AnimatePresence>
        {showNoProfileModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} transition={{ type: "spring", stiffness: 300, damping: 25 }} className="bg-[#111111] border border-white/10 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
              <EyeOff size={40} className="text-red-500 mx-auto mb-4"/>
              <h3 className="text-lg font-bold text-white mb-2">Profile Unavailable</h3>
              <p className="text-gray-400 text-sm mb-6">This person does not have a public profile, or you lack the permission to view it.</p>
              <button onClick={() => setShowNoProfileModal(false)} className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-lg font-semibold transition border border-white/10">Okay</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} transition={{ type: "spring", stiffness: 300, damping: 25 }} className="bg-[#111111] border border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6 relative">
              <button onClick={() => setShowModal(false)} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"><X size={20}/></button>
              <h3 className="text-xl font-bold text-white mb-6">Edit Employee Card</h3>
              <div className="space-y-4">
                <div><label className="text-sm font-medium text-gray-400 block mb-1">Display Name</label><input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-black/30 border border-white/10 p-2.5 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-600 transition" /></div>
                <div><label className="text-sm font-medium text-gray-400 block mb-1">Handle (without @)</label><input type="text" value={handle} onChange={(e) => setHandle(e.target.value)} className="w-full bg-black/30 border border-white/10 p-2.5 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-600 transition" /></div>
                <div><label className="text-sm font-medium text-gray-400 block mb-1">Profile Picture URL</label><input type="text" value={avatar} onChange={(e) => setAvatar(e.target.value)} className="w-full bg-black/30 border border-white/10 p-2.5 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-600 transition" /></div>
              </div>
              <div className="mt-8 flex justify-between items-center">
                <button onClick={() => setShowDeleteModal(true)} className="flex items-center gap-2 text-red-500 hover:text-red-400 font-semibold text-sm transition"><Trash2 size={16}/> Delete Card</button>
                <button onClick={saveChanges} className="bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition shadow-lg shadow-red-600/20"><Check size={18}/> Save Changes</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} transition={{ type: "spring", stiffness: 300, damping: 25 }} className="bg-[#111111] border border-red-600/50 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
              <h3 className="text-lg font-bold text-white mb-2">Are you sure?</h3>
              <p className="text-gray-400 text-sm mb-6">Are you sure that you want to delete this card? This action cannot be undone.</p>
              <div className="flex gap-4 justify-center">
                <button onClick={() => setShowDeleteModal(false)} className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-lg font-semibold transition border border-white/10">Cancel</button>
                <button onClick={deleteCard} className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-semibold transition shadow-lg shadow-red-600/20">Yes, Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}