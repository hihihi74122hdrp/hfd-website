'use client'
import { useState } from 'react'
import { AlertTriangle, Search } from 'lucide-react'
import { motion } from 'framer-motion'

export default function PunishmentsClient({ punishments, avatarUrl, displayName, handle, userId }: any) {
  const [searchTerm, setSearchTerm] = useState('')

  const statusColors: any = { pending: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30', approved: 'text-red-500 bg-red-500/10 border-red-500/30', denied: 'text-gray-500 bg-gray-500/10 border-gray-500/30' }
  const statusLabels: any = { pending: 'Pending', approved: 'Approved', denied: 'Denied' }

  // Suchlogik: Reason oder Punishment Type
  const filteredPunishments = punishments.filter((p: any) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return p.reason.toLowerCase().includes(term) || p.punishment_text.toLowerCase().includes(term);
  });

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4 relative">
      <div className="w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden bg-white/5 border border-white/10">
        
        <div className="h-24 relative bg-gradient-to-r from-red-700 to-red-900 flex items-center px-8">
          <div className="absolute -bottom-10 left-8 z-10">
            <img src={avatarUrl} className="w-20 h-20 rounded-full border-4 border-[#050505] object-cover shadow-2xl" alt="Profile" />
          </div>
        </div>

        <div className="pt-14 px-8 pb-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white">{displayName}</h1>
            <p className="text-gray-400 text-sm">@{handle} <span className="text-gray-600 ml-2 text-xs">ID: {userId}</span></p>
          </div>

          <div className="border-t border-white/10 pt-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <AlertTriangle size={20} className="text-red-500"/> My Punishments ({filteredPunishments.length})
              </h2>
            </div>

            {/* NEUE SUCHLEISTE */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16}/>
              <input 
                type="text" 
                placeholder="Search by Reason or Type..." 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.target.value)} 
                className="w-full bg-black/30 border border-white/10 p-2.5 pl-9 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-600 transition" 
              />
            </div>

            {filteredPunishments.length === 0 ? (
              <div className="text-center py-12 bg-black/20 rounded-xl border border-white/5">
                <p className="text-gray-500 font-medium">{searchTerm ? 'No matching punishments found.' : 'You have a clean record! No punishments found.'}</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[45vh] overflow-y-auto pr-2">
                {filteredPunishments.map((p: any) => (
                  <motion.div 
                    key={p.id} 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-black/30 border border-white/5 rounded-xl p-4"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-white text-md">{p.punishment_text}</h3>
                      <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded-full border ${statusColors[p.status] || 'text-gray-500'}`}>
                        {statusLabels[p.status] || p.status}
                      </span>
                    </div>
                    <p className="text-gray-400 text-sm mb-2 leading-relaxed"><span className="text-gray-500 font-medium">Reason:</span> {p.reason}</p>
                    <p className="text-gray-600 text-xs">{new Date(p.created_at).toLocaleDateString()}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}