'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import { Plus, Pencil, Trash2, X, Save, FileText, Lock, Unlock, Search, Send, CheckCircle, XCircle, ClipboardList, ClipboardCheck } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
const OWNER_ID = '927202159269928971'

const RANK_HIERARCHY = [
  { id: '1307332499869012050', name: 'Feuerwehrmann' },
  { id: '1307332450552250398', name: 'Oberfeuerwehrmann' },
  { id: '1307332400707014716', name: 'Brandmeister' },
  { id: '1307332334391132170', name: 'Oberbrandmeister' },
  { id: '1307332248713826385', name: 'Hauptbrandmeister' },
  { id: '1308396847479656478', name: 'Brandinspektor' },
  { id: '1308396902697402449', name: 'Brandoberinspektor' },
  { id: '1054413844233076824', name: 'Branddirektor' },
  { id: '1093641843255816283', name: 'Leitender Branddirektor' },
  { id: '1054413844342120569', name: 'Oberbranddirektor' },
]

function RoleSelector({ rolesMap, selectedRoles, onToggle, accentColor }: any) {
  const [search, setSearch] = useState('')
  const filteredRoles = Object.entries(rolesMap).filter(([id, role]: any) => 
    role.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="bg-black/20 p-3 rounded-lg border border-white/10">
      <div className="relative mb-2">
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500" size={14}/>
        <input type="text" placeholder="Search roles..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full bg-black/40 border border-white/10 p-1.5 pl-7 rounded text-white text-xs focus:outline-none focus:ring-1 focus:ring-red-600" />
      </div>
      <div className="grid grid-cols-1 gap-1 max-h-32 overflow-y-auto pr-1">
        {filteredRoles.map(([id, role]: any) => (
          <label key={id} className="flex items-center gap-2 text-xs cursor-pointer hover:bg-white/5 p-1 rounded">
            <input type="checkbox" checked={selectedRoles.includes(id)} onChange={() => onToggle(id)} className={`accent-${accentColor}-600`} />
            <span style={{color: role.color}}>{role.name}</span>
          </label>
        ))}
      </div>
    </div>
  )
}

export default function ApplicationsClient({ session, applications, submissions, userProfile, discordRolesMap, userDiscordRoles }: any) {
  const [activeView, setActiveView] = useState('available') // available, pending, reviewed
  const [showBuilder, setShowBuilder] = useState(false)
  const [editingApp, setEditingApp] = useState<any>(null)
  const [localApps, setLocalApps] = useState(applications)
  const [localSubs, setLocalSubs] = useState(submissions)
  
  const [showForm, setShowForm] = useState(false)
  const [currentAppForm, setCurrentAppForm] = useState<any>(null)
  const [formAnswers, setFormAnswers] = useState<any>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const [reviewingSub, setReviewingSub] = useState<any>(null)
  const [customReason, setCustomReason] = useState('')
  const [isReviewing, setIsReviewing] = useState(false)
  
  const isOwner = session?.user?.id === OWNER_ID
  const canManageApps = isOwner || userProfile?.can_manage_applications

  useEffect(() => {
    if (session?.user?.id) {
      fetchUserSubmissions()
    }
  }, [session])

  async function fetchUserSubmissions() {
    const { data } = await supabase.from('application_submissions').select('*').eq('user_id', session.user.id)
  }

  function openBuilder(app: any = null) {
    if (app) {
      setEditingApp(app)
    } else {
      setEditingApp({
        name: '', description: '', language: 'English', is_open: true, cooldown_days: 0,
        eligibility_type: 'everyone', eligibility_values: [],
        questions: [{ id: Date.now().toString(), text: '', type: 'short', required: false, limit: 500 }],
        accept_message: 'Congratulations! Your application has been accepted.',
        deny_message: 'Unfortunately, your application has been denied.',
        accept_roles: [], deny_roles: []
      })
    }
    setShowBuilder(true)
  }

  async function saveApplication() {
    if (!editingApp.name) return alert('Application name is required.')
    if (editingApp.id) {
      const { data, error } = await supabase.from('applications').update({
        name: editingApp.name, description: editingApp.description, language: editingApp.language, is_open: editingApp.is_open,
        cooldown_days: editingApp.cooldown_days, eligibility_type: editingApp.eligibility_type, eligibility_values: editingApp.eligibility_values,
        questions: editingApp.questions, accept_message: editingApp.accept_message, deny_message: editingApp.deny_message,
        accept_roles: editingApp.accept_roles, deny_roles: editingApp.deny_roles
      }).eq('id', editingApp.id).select().single()
      if (error) return alert(error.message)
      setLocalApps(localApps.map((a: any) => a.id === data.id ? data : a))
    } else {
      const { data, error } = await supabase.from('applications').insert({
        name: editingApp.name, description: editingApp.description, language: editingApp.language, is_open: editingApp.is_open,
        cooldown_days: editingApp.cooldown_days, eligibility_type: editingApp.eligibility_type, eligibility_values: editingApp.eligibility_values,
        questions: editingApp.questions, accept_message: editingApp.accept_message, deny_message: editingApp.deny_message,
        accept_roles: editingApp.accept_roles, deny_roles: editingApp.deny_roles
      }).select().single()
      if (error) return alert(error.message)
      setLocalApps([data, ...localApps])
    }
    setShowBuilder(false)
    setEditingApp(null)
  }

  async function deleteApplication(id: string) {
    if (!confirm('Are you sure you want to delete this application? This cannot be undone.')) return
    await supabase.from('applications').delete().eq('id', id)
    setLocalApps(localApps.filter((a: any) => a.id !== id))
  }

  function updateQuestion(idx: number, key: string, value: any) {
    const newQs = [...editingApp.questions]
    newQs[idx][key] = value
    setEditingApp({ ...editingApp, questions: newQs })
  }
  function addQuestion() { setEditingApp({ ...editingApp, questions: [...editingApp.questions, { id: Date.now().toString(), text: '', type: 'short', required: false, limit: 500 }] }) }
  function removeQuestion(idx: number) { setEditingApp({ ...editingApp, questions: editingApp.questions.filter((_: any, i: number) => i !== idx) }) }
  function toggleRoleInArray(arrName: string, roleId: string) {
    const currentArr = editingApp[arrName] || []
    const newArr = currentArr.includes(roleId) ? currentArr.filter((r: string) => r !== roleId) : [...currentArr, roleId]
    setEditingApp({ ...editingApp, [arrName]: newArr })
  }

  function checkRankEligibility(requiredRankId: string) {
    const requiredIdx = RANK_HIERARCHY.findIndex(r => r.id === requiredRankId)
    if (requiredIdx === -1) return false
    for (let i = requiredIdx; i < RANK_HIERARCHY.length; i++) {
      if (userDiscordRoles.includes(RANK_HIERARCHY[i].id)) return true
    }
    return false
  }

  function getApplicationStatus(app: any) {
    if (!app.is_open) return { text: 'Closed', disabled: true, color: 'bg-gray-500/10 text-gray-400' }
    if (app.eligibility_type === 'role' && !app.eligibility_values.some((r: string) => userDiscordRoles.includes(r))) return { text: 'Not Eligible', disabled: true, color: 'bg-gray-500/10 text-gray-400' }
    if (app.eligibility_type === 'rank' && !checkRankEligibility(app.eligibility_values[0])) return { text: 'Not Eligible', disabled: true, color: 'bg-gray-500/10 text-gray-400' }
    if (app.eligibility_type === 'user_ids' && !app.eligibility_values.includes(session.user.id)) return { text: 'Not Eligible', disabled: true, color: 'bg-gray-500/10 text-gray-400' }

    const sub = localSubs.find((s: any) => s.application_id === app.id && s.user_id === session.user.id)
    if (sub) {
      if (sub.status === 'pending') return { text: 'Already Applied', disabled: true, color: 'bg-yellow-500/10 text-yellow-400' }
      if (sub.status === 'accepted') {
        const hasAcceptedRoles = app.accept_roles && app.accept_roles.length > 0
          ? app.accept_roles.every((roleId: string) => userDiscordRoles.includes(roleId))
          : true
        if (hasAcceptedRoles) {
          return { text: 'Accepted', disabled: true, color: 'bg-green-500/10 text-green-400' }
        }
      }
      if (app.cooldown_days > 0) {
        const lastDate = new Date(sub.created_at)
        const cooldownEnd = new Date(lastDate.getTime() + app.cooldown_days * 24 * 60 * 60 * 1000)
        if (cooldownEnd > new Date()) return { text: `Cooldown (until ${cooldownEnd.toLocaleDateString()})`, disabled: true, color: 'bg-red-500/10 text-red-400' }
      }
    }
    return { text: 'Apply Now', disabled: false, color: 'bg-red-600 hover:bg-red-700 text-white' }
  }

  function openApplicationForm(app: any) {
    setCurrentAppForm(app)
    const initialAnswers: any = {}
    app.questions.forEach((q: any) => initialAnswers[q.id] = '')
    setFormAnswers(initialAnswers)
    setShowForm(true)
  }

  async function submitApplication() {
    for (const q of currentAppForm.questions) {
      if (q.required && !formAnswers[q.id]?.trim()) return alert(`Please answer the required question: ${q.text}`)
    }
    setIsSubmitting(true)
    const res = await fetch('/api/applications/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ applicationId: currentAppForm.id, userId: session.user.id, userUsername: session.user.name, answers: formAnswers })
    })
    if (res.ok) {
      setShowForm(false)
      const newSub = await res.json()
      if (newSub.submission) setLocalSubs([newSub.submission, ...localSubs])
      alert('Application submitted successfully!')
    } else {
      alert('Failed to submit application.')
    }
    setIsSubmitting(false)
  }

  async function handleReview(status: 'accepted' | 'denied') {
    if (!reviewingSub) return
    setIsReviewing(true)
    const res = await fetch('/api/applications/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId: reviewingSub.id,
        status: status,
        reviewerId: session.user.id,
        customReason: customReason
      })
    })
    if (res.ok) {
      const updatedSub = { ...reviewingSub, status, reviewer_id: session.user.id, reviewer_reason: customReason || null, reviewed_at: new Date().toISOString() }
      setLocalSubs(localSubs.map((s: any) => s.id === updatedSub.id ? updatedSub : s))
      setReviewingSub(null)
      setCustomReason('')
      alert(`Application ${status} successfully! DM sent and roles updated.`)
    } else {
      alert('Failed to review application.')
    }
    setIsReviewing(false)
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center text-center p-4">
        <div>
          <Lock size={48} className="mx-auto text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Login Required</h1>
          <p className="text-gray-400">You must be logged in with Discord and be a member of the HFD server to view applications.</p>
        </div>
      </div>
    )
  }

  const pendingSubs = localSubs.filter((s: any) => s.status === 'pending')
  const reviewedSubs = localSubs.filter((s: any) => s.status !== 'pending')

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 text-white">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-red-500 to-white">Applications</h1>
        {canManageApps && activeView === 'available' && (
          <button onClick={() => openBuilder()} className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg font-semibold flex items-center gap-2 transition">
            <Plus size={18} /> Add Application
          </button>
        )}
      </div>

      {/* VIEW TABS */}
      <div className="flex gap-2 mb-8 border-b border-white/10">
        <button onClick={() => setActiveView('available')} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition ${activeView === 'available' ? 'border-red-600 text-white' : 'border-transparent text-gray-500 hover:text-white'}`}>
          <FileText size={16}/> Available
        </button>
        {canManageApps && (
          <>
            <button onClick={() => setActiveView('pending')} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition ${activeView === 'pending' ? 'border-red-600 text-white' : 'border-transparent text-gray-500 hover:text-white'}`}>
              <ClipboardList size={16}/> Pending {pendingSubs.length > 0 && <span className="bg-red-600 text-white text-xs px-1.5 rounded-full">{pendingSubs.length}</span>}
            </button>
            <button onClick={() => setActiveView('reviewed')} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition ${activeView === 'reviewed' ? 'border-red-600 text-white' : 'border-transparent text-gray-500 hover:text-white'}`}>
              <ClipboardCheck size={16}/> Reviewed
            </button>
          </>
        )}
      </div>

      {/* AVAILABLE VIEW */}
      {activeView === 'available' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {localApps.map((app: any) => {
            const status = getApplicationStatus(app)
            return (
              <div key={app.id} className="bg-white/5 border border-white/10 rounded-2xl p-6 relative flex flex-col">
                {canManageApps && (
                  <div className="absolute top-4 right-4 flex gap-2">
                    <button onClick={() => openBuilder(app)} className="text-gray-500 hover:text-white p-2 hover:bg-white/10 rounded-lg transition"><Pencil size={16}/></button>
                    <button onClick={() => deleteApplication(app.id)} className="text-gray-500 hover:text-red-500 p-2 hover:bg-red-500/10 rounded-lg transition"><Trash2 size={16}/></button>
                  </div>
                )}
                <div className="flex items-center gap-3 mb-4">
                  <div className={`p-2 rounded-lg ${app.is_open ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                    {app.is_open ? <Unlock size={20}/> : <Lock size={20}/>}
                  </div>
                  <div className="pr-16">
                    <h3 className="text-xl font-bold text-white">{app.name}</h3>
                    <p className="text-gray-500 text-sm">{app.language} • {app.questions.length} Questions</p>
                  </div>
                </div>
                {app.description && <p className="text-gray-400 text-sm mb-4 line-clamp-4 whitespace-pre-wrap border-l-2 border-red-600/30 pl-3">{app.description}</p>}
                <div className="text-sm text-gray-400 space-y-1 mb-4 mt-auto">
                  <p><span className="font-medium text-gray-300">Eligibility:</span> {app.eligibility_type === 'everyone' ? 'All Members' : app.eligibility_type === 'rank' ? `Rank: ${RANK_HIERARCHY.find(r => app.eligibility_values.includes(r.id))?.name || 'Custom'}` : 'Restricted'}</p>
                  <p><span className="font-medium text-gray-300">Cooldown:</span> {app.cooldown_days} Days</p>
                </div>
                <button onClick={() => !status.disabled && openApplicationForm(app)} disabled={status.disabled} className={`w-full mt-4 py-2.5 rounded-lg font-semibold flex items-center justify-center gap-2 transition ${status.color}`}>
                  {status.disabled ? <Lock size={16}/> : <Send size={16}/>} {status.text}
                </button>
              </div>
            )
          })}
          {localApps.length === 0 && <div className="col-span-2 text-center py-16 bg-white/5 rounded-2xl border border-white/10"><FileText size={48} className="mx-auto text-gray-600 mb-4" /><h3 className="text-xl font-bold text-white mb-2">No Applications Found</h3></div>}
        </div>
      )}

      {/* PENDING VIEW */}
      {activeView === 'pending' && canManageApps && (
        <div className="space-y-3">
          {pendingSubs.map((sub: any) => {
            const app = localApps.find((a: any) => a.id === sub.application_id)
            return (
              <div key={sub.id} className="bg-white/5 border border-white/10 p-4 rounded-xl flex justify-between items-center">
                <div>
                  <p className="font-bold text-white">{app?.name || 'Unknown Application'}</p>
                  <p className="text-gray-400 text-sm">{sub.user_username} • Submitted: {new Date(sub.created_at).toLocaleDateString()}</p>
                </div>
                <button onClick={() => setReviewingSub(sub)} className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg font-semibold text-sm">Review</button>
              </div>
            )
          })}
          {pendingSubs.length === 0 && <p className="text-gray-500 text-center py-8">No pending applications.</p>}
        </div>
      )}

      {/* REVIEWED VIEW */}
      {activeView === 'reviewed' && canManageApps && (
        <div className="space-y-3">
          {reviewedSubs.map((sub: any) => {
            const app = localApps.find((a: any) => a.id === sub.application_id)
            return (
              <div key={sub.id} className="bg-white/5 border border-white/10 p-4 rounded-xl flex justify-between items-center">
                <div>
                  <p className="font-bold text-white">{app?.name || 'Unknown Application'}</p>
                  <p className="text-gray-400 text-sm">{sub.user_username} • Reviewed: {new Date(sub.reviewed_at).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-bold px-2 py-1 rounded ${sub.status === 'accepted' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {sub.status.toUpperCase()}
                  </span>
                  <button onClick={() => setReviewingSub(sub)} className="text-gray-500 hover:text-white p-2 hover:bg-white/10 rounded-lg"><Search size={16}/></button>
                </div>
              </div>
            )
          })}
          {reviewedSubs.length === 0 && <p className="text-gray-500 text-center py-8">No reviewed applications yet.</p>}
        </div>
      )}

      {/* APPLICATION BUILDER MODAL */}
      <AnimatePresence>
        {showBuilder && editingApp && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className="bg-[#111111] border border-white/10 rounded-2xl shadow-2xl w-full max-w-3xl my-8 relative">
              <button onClick={() => setShowBuilder(false)} className="absolute top-4 right-4 text-gray-500 hover:text-white z-10"><X size={24}/></button>
              <div className="p-6 max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold text-white mb-6">{editingApp.id ? 'Edit Application' : 'Create Application'}</h2>
                <div className="space-y-4 mb-8">
                  <div><label className="text-sm font-medium text-gray-400 block mb-1">Application Name *</label><input type="text" value={editingApp.name} onChange={(e) => setEditingApp({...editingApp, name: e.target.value})} className="w-full bg-black/30 border border-white/10 p-2.5 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-600" /></div>
                  <div><label className="text-sm font-medium text-gray-400 block mb-1">Description</label><textarea value={editingApp.description} onChange={(e) => setEditingApp({...editingApp, description: e.target.value})} className="w-full bg-black/30 border border-white/10 p-2.5 rounded-lg text-white text-sm h-24 focus:outline-none focus:ring-2 focus:ring-red-600" /></div>
                  <div className="grid grid-cols-2 gap-4">
                    <div><label className="text-sm font-medium text-gray-400 block mb-1">Language</label><select value={editingApp.language} onChange={(e) => setEditingApp({...editingApp, language: e.target.value})} className="w-full bg-[#1a1a1a] border border-white/10 p-2.5 rounded-lg text-white"><option>English</option><option>German</option></select></div>
                    <div><label className="text-sm font-medium text-gray-400 block mb-1">Cooldown (Days)</label><input type="number" min="0" value={editingApp.cooldown_days} onChange={(e) => setEditingApp({...editingApp, cooldown_days: parseInt(e.target.value) || 0})} className="w-full bg-black/30 border border-white/10 p-2.5 rounded-lg text-white" /></div>
                  </div>
                  <div className="flex items-center gap-3 bg-black/20 p-3 rounded-lg border border-white/10"><input type="checkbox" id="is_open" checked={editingApp.is_open} onChange={(e) => setEditingApp({...editingApp, is_open: e.target.checked})} className="w-5 h-5 accent-red-600" /><label htmlFor="is_open" className="text-sm text-gray-300 cursor-pointer">Application is Open</label></div>
                </div>
                <div className="mb-8">
                  <h3 className="text-lg font-bold text-white mb-3 border-b border-white/10 pb-2">Eligibility</h3>
                  <select value={editingApp.eligibility_type} onChange={(e) => setEditingApp({...editingApp, eligibility_type: e.target.value, eligibility_values: []})} className="w-full bg-[#1a1a1a] border border-white/10 p-2.5 rounded-lg text-white mb-3"><option value="everyone">Everyone in HFD</option><option value="role">Specific Role(s)</option><option value="rank">Specific Rank & above</option><option value="user_ids">Specific User IDs</option></select>
                  {editingApp.eligibility_type === 'role' && <RoleSelector rolesMap={discordRolesMap} selectedRoles={editingApp.eligibility_values} onToggle={(id: string) => toggleRoleInArray('eligibility_values', id)} accentColor="red" />}
                  {editingApp.eligibility_type === 'rank' && <select value={editingApp.eligibility_values[0] || ''} onChange={(e) => setEditingApp({...editingApp, eligibility_values: [e.target.value]})} className="w-full bg-[#1a1a1a] border border-white/10 p-2.5 rounded-lg text-white">{RANK_HIERARCHY.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select>}
                  {editingApp.eligibility_type === 'user_ids' && <textarea value={editingApp.eligibility_values.join(', ')} onChange={(e) => setEditingApp({...editingApp, eligibility_values: e.target.value.split(',').map((s: string) => s.trim())})} className="w-full bg-black/30 border border-white/10 p-2.5 rounded-lg text-white text-sm" placeholder="123456789" />}
                </div>
                <div className="mb-8">
                  <h3 className="text-lg font-bold text-white mb-3 border-b border-white/10 pb-2">Questions (Max 20)</h3>
                  <div className="space-y-4">
                    {editingApp.questions.map((q: any, idx: number) => (
                      <div key={q.id} className="bg-black/20 p-4 rounded-lg border border-white/10 relative">
                        <button onClick={() => removeQuestion(idx)} className="absolute top-2 right-2 text-gray-500 hover:text-red-500"><X size={16}/></button>
                        <input type="text" value={q.text} onChange={(e) => updateQuestion(idx, 'text', e.target.value)} placeholder={`Question ${idx + 1}`} className="w-full bg-transparent border-b border-white/10 text-white font-medium mb-3 focus:outline-none focus:border-red-600" />
                        <div className="flex gap-4 items-center text-xs">
                          <select value={q.type} onChange={(e) => updateQuestion(idx, 'type', e.target.value)} className="bg-[#1a1a1a] border border-white/10 p-1.5 rounded text-white"><option value="short">Short Answer</option><option value="long">Long Answer</option></select>
                          <div className="flex items-center gap-1"><span>Limit:</span><input type="number" value={q.limit} onChange={(e) => updateQuestion(idx, 'limit', parseInt(e.target.value) || 0)} className="w-20 bg-[#1a1a1a] border border-white/10 p-1.5 rounded text-white" /></div>
                          <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={q.required} onChange={(e) => updateQuestion(idx, 'required', e.target.checked)} className="accent-red-600" /> Required</label>
                        </div>
                      </div>
                    ))}
                    {editingApp.questions.length < 20 && <button onClick={addQuestion} className="w-full border-2 border-dashed border-white/10 text-gray-500 hover:text-red-500 hover:border-red-500/50 py-3 rounded-lg transition flex items-center justify-center gap-2"><Plus size={16}/> Add Question</button>}
                  </div>
                </div>
                <div className="mb-8">
                  <h3 className="text-lg font-bold text-white mb-3 border-b border-white/10 pb-2">Discord Actions & Messages</h3>
                  <div className="grid grid-cols-2 gap-6 mb-4">
                    <div><label className="text-sm font-medium text-gray-400 block mb-2">Roles on Accept</label><RoleSelector rolesMap={discordRolesMap} selectedRoles={editingApp.accept_roles} onToggle={(id: string) => toggleRoleInArray('accept_roles', id)} accentColor="green" /></div>
                    <div><label className="text-sm font-medium text-gray-400 block mb-2">Roles on Deny</label><RoleSelector rolesMap={discordRolesMap} selectedRoles={editingApp.deny_roles} onToggle={(id: string) => toggleRoleInArray('deny_roles', id)} accentColor="red" /></div>
                  </div>
                  <div className="space-y-3">
                    <div><label className="text-sm font-medium text-gray-400 block mb-1">Accept Message</label><textarea value={editingApp.accept_message} onChange={(e) => setEditingApp({...editingApp, accept_message: e.target.value})} className="w-full bg-black/30 border border-white/10 p-2.5 rounded-lg text-white text-sm h-20 focus:outline-none focus:ring-2 focus:ring-green-600" /></div>
                    <div><label className="text-sm font-medium text-gray-400 block mb-1">Deny Message</label><textarea value={editingApp.deny_message} onChange={(e) => setEditingApp({...editingApp, deny_message: e.target.value})} className="w-full bg-black/30 border border-white/10 p-2.5 rounded-lg text-white text-sm h-20 focus:outline-none focus:ring-2 focus:ring-red-600" /></div>
                  </div>
                </div>
                <button onClick={saveApplication} className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2"><Save size={18}/> Save Application</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* USER APPLICATION FORM MODAL */}
      <AnimatePresence>
        {showForm && currentAppForm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className="bg-[#111111] border border-white/10 rounded-2xl shadow-2xl w-full max-w-2xl my-8 relative">
              <button onClick={() => setShowForm(false)} className="absolute top-4 right-4 text-gray-500 hover:text-white z-10"><X size={24}/></button>
              <div className="p-6 max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold text-white mb-2">{currentAppForm.name}</h2>
                {currentAppForm.description && <p className="text-gray-400 text-sm mb-6 whitespace-pre-wrap border-l-2 border-red-600/30 pl-3">{currentAppForm.description}</p>}
                <div className="space-y-6">
                  {currentAppForm.questions.map((q: any, idx: number) => (
                    <div key={q.id}>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{idx + 1}. {q.text} {q.required && <span className="text-red-500">*</span>}</label>
                      {q.type === 'short' ? <input type="text" value={formAnswers[q.id] || ''} onChange={(e) => setFormAnswers({...formAnswers, [q.id]: e.target.value})} maxLength={q.limit} className="w-full bg-black/30 border border-white/10 p-2.5 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-600" /> : <textarea value={formAnswers[q.id] || ''} onChange={(e) => setFormAnswers({...formAnswers, [q.id]: e.target.value})} maxLength={q.limit} className="w-full bg-black/30 border border-white/10 p-2.5 rounded-lg text-white h-24 focus:outline-none focus:ring-2 focus:ring-red-600" />}
                      <p className="text-xs text-gray-600 mt-1 text-right">{(formAnswers[q.id] || '').length} / {q.limit}</p>
                    </div>
                  ))}
                </div>
                <button onClick={submitApplication} disabled={isSubmitting} className="w-full mt-8 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-50">{isSubmitting ? 'Submitting...' : <><Send size={18}/> Submit Application</>}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* REVIEW MODAL (FÜR MANAGER) */}
      <AnimatePresence>
        {reviewingSub && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className="bg-[#111111] border border-white/10 rounded-2xl shadow-2xl w-full max-w-2xl my-8 relative">
              <button onClick={() => { setReviewingSub(null); setCustomReason('') }} className="absolute top-4 right-4 text-gray-500 hover:text-white z-10"><X size={24}/></button>
              <div className="p-6 max-h-[90vh] overflow-y-auto">
                {(() => {
                  const app = localApps.find((a: any) => a.id === reviewingSub.application_id)
                  if (!app) return <p>Application data missing.</p>
                  return (
                    <>
                      <h2 className="text-2xl font-bold text-white mb-1">{app.name}</h2>
                      {/* FIX: String Interpolation statt <@...> JSX */}
                      <p className="text-gray-400 mb-6">Applicant: {reviewingSub.user_username} ({`<@${reviewingSub.user_id}>`})</p>
                      
                      <div className="space-y-4 mb-6">
                        {app.questions.map((q: any, idx: number) => (
                          <div key={q.id} className="bg-black/20 p-3 rounded-lg border border-white/10">
                            <p className="text-sm font-medium text-gray-400 mb-1">{idx + 1}. {q.text}</p>
                            <p className="text-white whitespace-pre-wrap">{reviewingSub.answers?.[q.id] || '<No answer>'}</p>
                          </div>
                        ))}
                      </div>

                      {reviewingSub.status === 'pending' ? (
                        <>
                          <div className="mb-6">
                            <label className="text-sm font-medium text-gray-400 block mb-1">Custom Reason (Optional)</label>
                            <textarea value={customReason} onChange={(e) => setCustomReason(e.target.value)} className="w-full bg-black/30 border border-white/10 p-2.5 rounded-lg text-white text-sm h-20 focus:outline-none focus:ring-2 focus:ring-red-600" placeholder="Add a personal note (sent in addition to the standard message)..." />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <button onClick={() => handleReview('accepted')} disabled={isReviewing} className="bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-50"><CheckCircle size={18}/> Accept</button>
                            <button onClick={() => handleReview('denied')} disabled={isReviewing} className="bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-50"><XCircle size={18}/> Deny</button>
                          </div>
                        </>
                      ) : (
                        <div className="bg-black/20 p-3 rounded-lg border border-white/10">
                          <h3 className="font-bold text-white mb-1">Review Result</h3>
                          <p className="text-sm text-gray-400">Status: <span className={reviewingSub.status === 'accepted' ? 'text-green-400' : 'text-red-400'}>{reviewingSub.status.toUpperCase()}</span></p>
                          {reviewingSub.reviewer_reason && <p className="text-sm text-gray-400 mt-2">Reason: {reviewingSub.reviewer_reason}</p>}
                        </div>
                      )}
                    </>
                  )
                })()}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  )
}