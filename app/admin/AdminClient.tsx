'use client'
import { useState, useEffect, useRef, CSSProperties } from 'react'
import { createClient } from '@supabase/supabase-js'
import { Save, UserPlus, ShieldCheck, Pencil, LayoutGrid, Plus, Lock, Search, Type, FileText, Shield, Eye, CheckCircle, AlertTriangle, MessageSquare, Code, RefreshCw } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
const OWNER_ID = '927202159269928971'

const RANK_OPTIONS = [
  { id: '1054413844342120569', name: 'HFD | Oberbranddirektor' },
  { id: '1093641843255816283', name: 'HFD | Leitender Branddirektor' },
  { id: '1054413844233076824', name: 'HFD | Branddirektor' },
]

// Stateful Select-Menü-Renderer für die Discord Vorschau mit ausklappbaren Optionen
// Dropdown uses position:fixed anchored to the trigger so it always renders above sibling elements
function DiscordSelectMenu({ comp, index, rolesMap }: { comp: any, index: number, rolesMap: any }) {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState<CSSProperties>({});
  const triggerRef = useRef<HTMLDivElement>(null);

  let placeholder = comp.placeholder || "Select an option...";
  if (comp.type === 5) placeholder = comp.placeholder || "Select members...";
  if (comp.type === 6) placeholder = comp.placeholder || "Select roles...";
  if (comp.type === 7) placeholder = comp.placeholder || "Select members or roles...";
  if (comp.type === 8) placeholder = comp.placeholder || "Select channels...";

  let options = comp.options || [];

  if (comp.type === 6 && rolesMap) {
    options = Object.entries(rolesMap).map(([id, role]: any) => ({
      label: role.name,
      value: id,
      color: role.color
    }));
  } else if (comp.type === 5) {
    options = [
      { label: "Simulated User 1", value: "user1" },
      { label: "Simulated User 2", value: "user2" },
      { label: "Simulated User 3", value: "user3" }
    ];
  } else if (comp.type === 8) {
    options = [
      { label: "#general", value: "chan1" },
      { label: "#testing", value: "chan2" },
      { label: "#announcements", value: "chan3" }
    ];
  } else if (comp.type === 7 && rolesMap) {
    options = [
      { label: "Simulated User 1", value: "user1" },
      ...Object.entries(rolesMap).slice(0, 3).map(([id, role]: any) => ({
        label: role.name,
        value: id,
        color: role.color
      }))
    ];
  }

  const hasOptions = options && options.length > 0;

  function handleToggle() {
    if (!hasOptions) return;
    if (!isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setDropdownStyle({
        position: 'fixed',
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
        zIndex: 9999,
      });
    }
    setIsOpen(prev => !prev);
  }

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div key={index} className="w-full relative mt-2 text-sm font-sans select-none">
      <div 
        ref={triggerRef}
        onClick={handleToggle} 
        className={`w-full bg-[#1e1f22] border border-[#3f4147] rounded p-2.5 flex items-center justify-between text-gray-300 ${hasOptions ? 'cursor-pointer hover:border-[#4e5058]' : 'cursor-not-allowed'} transition-colors`}
      >
        <span className="text-gray-400">{placeholder}</span>
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16" className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
          <path fillRule="evenodd" d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708z"/>
        </svg>
      </div>
      
      {isOpen && hasOptions && (
        <div
          style={dropdownStyle}
          className="bg-[#18191c] border border-[#111214] rounded shadow-2xl max-h-48 overflow-y-auto p-1.5 space-y-0.5"
        >
          {options.map((opt: any, oIdx: number) => (
            <div 
              key={oIdx} 
              className="w-full text-left px-2 py-1.5 rounded hover:bg-[#4752c4]/20 hover:text-white transition-colors cursor-pointer text-gray-300"
            >
              <div className="font-semibold text-xs flex items-center gap-1.5">
                {opt.emoji && <span>{opt.emoji.name}</span>}
                <span style={opt.color ? { color: opt.color } : {}}>{opt.label}</span>
                {opt.default && <span className="text-[10px] text-[#5865f2] bg-[#5865f2]/10 px-1.5 py-0.5 rounded font-bold border border-[#5865f2]/20 ml-auto">Default</span>}
              </div>
              {opt.description && <div className="text-[10px] text-gray-500 font-medium leading-snug mt-0.5">{opt.description}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Mini-Renderer für die Discord Vorschau
function DiscordPreview({ jsonStr, rolesMap, emojisMap }: { jsonStr: string, rolesMap: any, emojisMap: any }) {
  let parsedData: any = null;

  try {
    parsedData = JSON.parse(jsonStr);
  } catch (e) {
    return <div className="text-red-500 text-sm p-4">Cannot render preview: Invalid JSON format.</div>;
  }

  if (!parsedData) {
    return <div className="text-gray-500 text-sm p-4">No content to preview.</div>;
  }

  const renderTextContent = (content: string) => {
    if (!content) return null;
    let html = content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/&lt;@&amp;(\d+)&gt;/g, (match, id) => {
        const role = rolesMap[id] || { name: 'Unknown Role', color: '#99aab5' };
        return `<span style="color:${role.color};background-color:${role.color}22;font-weight:500;" class="rounded px-1 py-0.5">@${role.name}</span>`;
      })
      .replace(/&lt;@(\d+)&gt;/g, (match, id) => `<span class="bg-blue-500/20 text-blue-400 font-medium rounded px-1 py-0.5">@User</span>`)
      .replace(/&lt;:(\w+):(\d+)&gt;/g, (match, name, id) => {
        return emojisMap[id] || `<img src="https://cdn.discordapp.com/emojis/${id}.png?size=24" alt="${name}" style="width:20px;height:20px;display:inline-block;vertical-align:middle;" onerror="this.style.display='none';this.insertAdjacentText('afterend', ':${name}:');" />`;
      })
      .replace(/## (.*)/g, '<h2 class="font-bold text-base text-white mt-1 mb-1">$1</h2>')
      .replace(/### (.*)/g, '<h3 class="font-bold text-sm text-white mt-1 mb-1">$1</h3>')
      .replace(/\n/g, '<br />');
    return <div dangerouslySetInnerHTML={{ __html: html }} />;
  };

  const renderButton = (comp: any, index: number) => {
    const label = comp.label || "";
    const style = comp.style || 1;
    const disabled = comp.disabled || false;

    let btnClass = "px-4 py-1.5 rounded text-sm font-medium transition-colors flex items-center justify-center gap-1.5 ";
    if (style === 1) btnClass += "bg-[#5865f2] hover:bg-[#4752c4] text-white";
    else if (style === 2) btnClass += "bg-[#4e5058] hover:bg-[#6d6f78] text-white";
    else if (style === 3) btnClass += "bg-[#248046] hover:bg-[#1a6535] text-white";
    else if (style === 4) btnClass += "bg-[#da373c] hover:bg-[#a92b2f] text-white";
    else btnClass += "bg-[#4e5058] hover:bg-[#6d6f78] text-white"; // default to secondary/grey

    if (disabled) btnClass += " opacity-50 cursor-not-allowed pointer-events-none";
    else btnClass += " cursor-pointer";

    return (
      <button key={index} className={btnClass} disabled={disabled}>
        {comp.emoji && <span className="mr-1">{comp.emoji.name}</span>}
        <span>{label}</span>
        {style === 5 && (
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="currentColor" viewBox="0 0 16 16" className="ml-1 opacity-70">
            <path fillRule="evenodd" d="M8.636 3.5a.5.5 0 0 0-.5-.5H1.5A1.5 1.5 0 0 0 0 4.5v10A1.5 1.5 0 0 0 1.5 16h10a1.5 1.5 0 0 0 1.5-1.5V7.864a.5.5 0 0 0-1 0V14.5a.5.5 0 0 1-.5.5h-10a.5.5 0 0 1-.5-.5v-10a.5.5 0 0 1 .5-.5h6.636a.5.5 0 0 0 .5-.5z"/>
            <path fillRule="evenodd" d="M16 .5a.5.5 0 0 0-.5-.5h-5a.5.5 0 0 0 0 1h3.793L6.146 9.146a.5.5 0 1 0 .708.708L15 1.707V5.5a.5.5 0 0 0 1 0v-5z"/>
          </svg>
        )}
      </button>
    );
  };

  const renderComponent = (comp: any, index: number): any => {
    if (!comp) return null;

    // Type 17: Container
    if (comp.type === 17) {
      const accentColorHex = comp.accent_color 
        ? '#' + comp.accent_color.toString(16).padStart(6, '0') 
        : '#5865f2';
      return (
        <div key={index} className="border-l-4 rounded-r-lg bg-[#2b2d31] p-4 flex flex-col gap-2 mt-2" style={{ borderLeftColor: accentColorHex }}>
          {comp.components?.map((subComp: any, subIdx: number) => renderComponent(subComp, subIdx))}
        </div>
      );
    }

    // Type 1: Action Row
    if (comp.type === 1) {
      return (
        <div key={index} className="flex flex-wrap gap-2 mt-2 w-full">
          {comp.components?.map((subComp: any, subIdx: number) => renderComponent(subComp, subIdx))}
        </div>
      );
    }

    // Type 2: Button
    if (comp.type === 2) {
      return renderButton(comp, index);
    }

    // Type 3, 5, 6, 7, 8: Select Menu
    if ([3, 5, 6, 7, 8].includes(comp.type)) {
      return <DiscordSelectMenu key={index} comp={comp} index={index} rolesMap={rolesMap} />;
    }

    // Type 10: Text
    if (comp.type === 10) {
      return <div key={index} className="leading-relaxed whitespace-pre-wrap">{renderTextContent(comp.content)}</div>;
    }

    // Type 12: Media
    if (comp.type === 12) {
      return (
        <div key={index} className="grid gap-2 mt-2" style={{ gridTemplateColumns: `repeat(${comp.items?.length > 1 ? 2 : 1}, minmax(0, 1fr))` }}>
          {comp.items?.map((item: any, idx: number) => (
            <img key={idx} src={item.media?.url} alt="Media" className="rounded-lg max-h-64 w-full object-cover" />
          ))}
        </div>
      );
    }

    // Type 14: Spacer/Divider
    if (comp.type === 14) {
      const isDivider = comp.divider !== false;
      const height = comp.spacing === 2 ? '16px' : '8px';
      return (
        <div 
          key={index} 
          style={{ 
            height: height, 
            width: '100%', 
            borderTopWidth: isDivider ? '1px' : '0px',
            borderTopStyle: 'solid',
            borderTopColor: '#3f4147',
            marginTop: '4px',
            marginBottom: '4px'
          }} 
        />
      );
    }

    return null;
  };

  return (
    <div className="bg-[#313338] p-4 rounded-lg space-y-2 font-sans text-[#dbdee1] text-sm">
      {parsedData.content && (
        <div className="mb-3 whitespace-pre-wrap text-white leading-relaxed">
          {renderTextContent(parsedData.content)}
        </div>
      )}
      {parsedData.components?.map((comp: any, i: number) => renderComponent(comp, i))}
    </div>
  );
}

export default function AdminClient({ profiles, siteTexts, isOwner, currentUserId, punishments, punishmentUsersMap, botMessages, discordRolesMap, discordEmojisMap }: any) {
  const [textVals, setTextVals] = useState<any>(siteTexts?.reduce((acc: any, t: any) => { acc[t.key] = t.value; return acc }, {}) || {})
  const [newMgmtId, setNewMgmtId] = useState('')
  const [newMgmtRank, setNewMgmtRank] = useState(RANK_OPTIONS[0].id)
  const [isAdding, setIsAdding] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [punishmentSearch, setPunishmentSearch] = useState('')
  const [activeTab, setActiveTab] = useState('content')
  const [successMessage, setSuccessMessage] = useState('')
  
  const [messageKeys, setMessageKeys] = useState<string[]>(botMessages?.map((m: any) => m.key) || [])
  const [selectedMessageKey, setSelectedMessageKey] = useState<string>(messageKeys[0] || '')
  const [jsonInput, setJsonInput] = useState<string>('')
  const [jsonError, setJsonError] = useState<string>('')
  const [localBotMessages, setLocalBotMessages] = useState<any>(botMessages || [])
  
  const [localRolesMap, setLocalRolesMap] = useState<any>(discordRolesMap || {})
  const [localEmojisMap, setLocalEmojisMap] = useState<any>(discordEmojisMap || {})
  const [isReloading, setIsReloading] = useState(false)
  const [isReloadingMessages, setIsReloadingMessages] = useState(false)

  const currentUserProfile = profiles?.find((p: any) => p.discord_id === currentUserId)
  const canEditContent = isOwner || currentUserProfile?.can_edit_titles || currentUserProfile?.can_edit_imprint || currentUserProfile?.can_edit_privacy
  const canAddMgmt = isOwner || currentUserProfile?.can_add_mgmt
  const canViewPunishments = isOwner || currentUserProfile?.can_view_punishments
  const canEditMessages = isOwner || currentUserProfile?.can_edit_messages
  
  const canEditTitles = isOwner || currentUserProfile?.can_edit_titles
  const canEditImprint = isOwner || currentUserProfile?.can_edit_imprint
  const canEditPrivacy = isOwner || currentUserProfile?.can_edit_privacy

  useEffect(() => {
    if (activeTab === 'messages' && selectedMessageKey) {
      const msg = localBotMessages?.find((m: any) => m.key === selectedMessageKey)
      if (msg) {
        setJsonInput(JSON.stringify(msg.payload, null, 2))
        setJsonError('')
      }
    }
  }, [activeTab, selectedMessageKey, localBotMessages])

  function showSuccess(msg: string) { setSuccessMessage(msg); setTimeout(() => setSuccessMessage(''), 3000) }

  async function togglePermission(discord_id: string, field: string, currentVal: boolean) {
    if (discord_id === OWNER_ID) return;
    await supabase.from('profiles').update({ [field]: !currentVal }).eq('discord_id', discord_id)
    window.location.reload()
  }

  async function saveTexts() {
    for (const [key, value] of Object.entries(textVals)) { await supabase.from('site_texts').update({ value }).eq('key', key) }
    showSuccess('Changes saved successfully!')
  }

  async function addManagement() {
    if (!newMgmtId) return alert('Discord ID required')
    setIsAdding(true)
    try {
      const res = await fetch(`/api/discord-user?userId=${newMgmtId}`)
      const discordData = await res.json()
      let customName = newMgmtId, customHandle = 'Unknown', customAvatar = `https://cdn.discordapp.com/embed/avatars/0.png`
      if (res.ok && discordData.id) { customName = discordData.global_name || discordData.username; customHandle = discordData.username; if (discordData.avatar) customAvatar = `https://cdn.discordapp.com/avatars/${discordData.id}/${discordData.avatar}.png` } else { alert("Could not fetch Discord profile.") }
      await supabase.from('management').insert({ discord_id: newMgmtId, custom_name: customName, custom_handle: customHandle, custom_avatar: customAvatar, rank_id: newMgmtRank })
      showSuccess('Management member added!'); setNewMgmtId('')
    } catch (error) { alert('Error adding management.') } finally { setIsAdding(false) }
  }

  async function saveMessage() {
    setJsonError('')
    try {
      const parsedJson = JSON.parse(jsonInput)
      const { error } = await supabase.from('bot_messages').update({ payload: parsedJson }).eq('key', selectedMessageKey)
      if (error) throw error
      setLocalBotMessages((prev: any[]) => prev.map(m => m.key === selectedMessageKey ? { ...m, payload: parsedJson } : m))
      showSuccess('Message JSON saved successfully!')
    } catch (err: any) {
      setJsonError(`Invalid JSON: ${err.message}`)
    }
  }

  async function reloadGuildData() {
    setIsReloading(true)
    try {
      const res = await fetch('/api/discord-guild-data')
      if (res.ok) {
        const data = await res.json()
        setLocalRolesMap(data.rolesMap)
        setLocalEmojisMap(data.emojisMap)
        showSuccess('Discord roles & emojis reloaded!')
      } else {
        alert('Failed to reload Discord data.')
      }
    } catch (e) {
      alert('Error reloading Discord data.')
    } finally {
      setIsReloading(false)
    }
  }

  async function reloadMessages() {
    setIsReloadingMessages(true)
    try {
      const { data, error } = await supabase.from('bot_messages').select('*')
      if (error) throw error
      if (data) {
        setLocalBotMessages(data)
        const keys = data.map((m: any) => m.key)
        setMessageKeys(keys)
        if (data.length > 0) {
          if (!data.some((m: any) => m.key === selectedMessageKey)) {
            setSelectedMessageKey(data[0].key)
          }
        } else {
          setSelectedMessageKey('')
        }
        showSuccess('Messages reloaded from database!')
      }
    } catch (e) {
      alert('Failed to reload messages.')
    } finally {
      setIsReloadingMessages(false)
    }
  }

  const filteredProfiles = profiles.filter((p: any) => p.discord_id.includes(searchTerm) || (p.username && p.username.toLowerCase().includes(searchTerm.toLowerCase())))
  const inputClass = "w-full bg-black/30 border border-white/10 p-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600 transition text-white text-sm"
  const textareaClass = "w-full bg-black/30 border border-white/10 p-2.5 rounded-lg h-28 focus:outline-none focus:ring-2 focus:ring-red-600 transition text-white text-sm"
  const disabledClass = "w-full bg-black/20 border border-white/5 p-2.5 rounded-lg text-gray-500 text-sm cursor-not-allowed opacity-60"

  const filteredPunishments = punishments.filter((p: any) => {
    if (!punishmentSearch) return true;
    const term = punishmentSearch.toLowerCase();
    const userName = punishmentUsersMap?.[p.user_id]?.toLowerCase() || '';
    return p.user_id.toLowerCase().includes(term) ||
           userName.includes(term) ||
           p.reason.toLowerCase().includes(term) ||
           p.punishment_text.toLowerCase().includes(term);
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 text-white relative">
      <AnimatePresence>{successMessage && (<motion.div initial={{ opacity: 0, x: 100 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 100 }} className="fixed top-6 right-6 z-[100] bg-green-600/90 border border-green-400 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3"><CheckCircle size={20}/> {successMessage}</motion.div>)}</AnimatePresence>

      <h1 className="text-4xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-500 to-white">Admin Dashboard</h1>
      <p className="text-gray-500 mb-6 border-b border-white/10 pb-4">Manage your department.</p>

      <div className="flex gap-2 mb-8 overflow-x-auto border-b border-white/10 pb-2">
        {canEditContent && <button onClick={() => setActiveTab('content')} className={`flex items-center gap-2 px-4 py-2 rounded-t-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === 'content' ? 'bg-white/10 text-red-500 border-b-2 border-red-600' : 'text-gray-500 hover:text-white'}`}><Type size={16}/> Content</button>}
        {canAddMgmt && <button onClick={() => setActiveTab('management')} className={`flex items-center gap-2 px-4 py-2 rounded-t-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === 'management' ? 'bg-white/10 text-red-500 border-b-2 border-red-600' : 'text-gray-500 hover:text-white'}`}><UserPlus size={16}/> Roster</button>}
        {canViewPunishments && <button onClick={() => setActiveTab('punishments')} className={`flex items-center gap-2 px-4 py-2 rounded-t-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === 'punishments' ? 'bg-white/10 text-red-500 border-b-2 border-red-600' : 'text-gray-500 hover:text-white'}`}><AlertTriangle size={16}/> Punishments</button>}
        {canEditMessages && <button onClick={() => setActiveTab('messages')} className={`flex items-center gap-2 px-4 py-2 rounded-t-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === 'messages' ? 'bg-white/10 text-red-500 border-b-2 border-red-600' : 'text-gray-500 hover:text-white'}`}><MessageSquare size={16}/> Messages</button>}
        <button onClick={() => setActiveTab('users')} className={`flex items-center gap-2 px-4 py-2 rounded-t-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === 'users' ? 'bg-white/10 text-red-500 border-b-2 border-red-600' : 'text-gray-500 hover:text-white'}`}><ShieldCheck size={16}/> Users</button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
        
          {activeTab === 'content' && canEditContent && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-6">
              <h3 className="text-lg font-bold text-white border-b border-white/10 pb-2">Website Titles</h3>
              <div className="space-y-4">
                <div><label className="text-sm font-medium text-gray-400 block mb-1">Navbar Title</label><input type="text" value={textVals.site_title || ''} onChange={(e) => canEditTitles ? setTextVals({...textVals, site_title: e.target.value}) : null} disabled={!canEditTitles} className={canEditTitles ? inputClass : disabledClass} /></div>
                <div><label className="text-sm font-medium text-gray-400 block mb-1">Hero Title</label><input type="text" value={textVals.hero_title || ''} onChange={(e) => canEditTitles ? setTextVals({...textVals, hero_title: e.target.value}) : null} disabled={!canEditTitles} className={canEditTitles ? inputClass : disabledClass} /></div>
                <div><label className="text-sm font-medium text-gray-400 block mb-1">Hero Subtitle</label><input type="text" value={textVals.hero_subtitle || ''} onChange={(e) => canEditTitles ? setTextVals({...textVals, hero_subtitle: e.target.value}) : null} disabled={!canEditTitles} className={canEditTitles ? inputClass : disabledClass} /></div>
              </div>

              <h3 className="text-lg font-bold text-white border-b border-white/10 pb-2 mt-8">Imprint Sections</h3>
              <div className="space-y-4">
                <div><label className="text-sm font-medium text-gray-400 block mb-1">Project Identification</label><textarea value={textVals.imprint_identification || ''} onChange={(e) => canEditImprint ? setTextVals({...textVals, imprint_identification: e.target.value}) : null} disabled={!canEditImprint} className={canEditImprint ? textareaClass : disabledClass} /></div>
                <div><label className="text-sm font-medium text-gray-400 block mb-1">Contact Information</label><textarea value={textVals.imprint_contact || ''} onChange={(e) => canEditImprint ? setTextVals({...textVals, imprint_contact: e.target.value}) : null} disabled={!canEditImprint} className={canEditImprint ? textareaClass : disabledClass} /></div>
                <div><label className="text-sm font-medium text-gray-400 block mb-1">Fictional Content Disclaimer</label><textarea value={textVals.imprint_disclaimer || ''} onChange={(e) => canEditImprint ? setTextVals({...textVals, imprint_disclaimer: e.target.value}) : null} disabled={!canEditImprint} className={canEditImprint ? textareaClass : disabledClass} /></div>
                <div><label className="text-sm font-medium text-gray-400 block mb-1">External Links</label><textarea value={textVals.imprint_links || ''} onChange={(e) => canEditImprint ? setTextVals({...textVals, imprint_links: e.target.value}) : null} disabled={!canEditImprint} className={canEditImprint ? textareaClass : disabledClass} /></div>
              </div>

              <h3 className="text-lg font-bold text-white border-b border-white/10 pb-2 mt-8">Privacy Policy Sections</h3>
              <div className="space-y-4">
                <div><label className="text-sm font-medium text-gray-400 block mb-1">Data Collection & Usage</label><textarea value={textVals.privacy_collection || ''} onChange={(e) => canEditPrivacy ? setTextVals({...textVals, privacy_collection: e.target.value}) : null} disabled={!canEditPrivacy} className={canEditPrivacy ? textareaClass : disabledClass} /></div>
                <div><label className="text-sm font-medium text-gray-400 block mb-1">Purpose of Processing</label><textarea value={textVals.privacy_purpose || ''} onChange={(e) => canEditPrivacy ? setTextVals({...textVals, privacy_purpose: e.target.value}) : null} disabled={!canEditPrivacy} className={canEditPrivacy ? textareaClass : disabledClass} /></div>
                <div><label className="text-sm font-medium text-gray-400 block mb-1">Data Security</label><textarea value={textVals.privacy_security || ''} onChange={(e) => canEditPrivacy ? setTextVals({...textVals, privacy_security: e.target.value}) : null} disabled={!canEditPrivacy} className={canEditPrivacy ? textareaClass : disabledClass} /></div>
              </div>

              <button onClick={saveTexts} className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-semibold flex items-center gap-2 transition shadow-lg shadow-red-600/20 mt-4"><Save size={18}/> Save All Content</button>
            </div>
          )}

          {activeTab === 'management' && canAddMgmt && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
               <div><label className="text-sm font-medium text-gray-400 block mb-1">Discord User ID</label><input type="text" value={newMgmtId} onChange={(e) => setNewMgmtId(e.target.value)} className={inputClass} placeholder="e.g. 123456789..." /></div>
               <div><label className="text-sm font-medium text-gray-400 block mb-1">Assign Rank Category</label><select value={newMgmtRank} onChange={(e) => setNewMgmtRank(e.target.value)} className="w-full bg-[#1a1a1a] border border-white/10 p-2.5 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600">{RANK_OPTIONS.map(r => <option key={r.id} value={r.id} className="bg-[#1a1a1a] text-white">{r.name}</option>)}</select></div>
               <p className="text-xs text-gray-500">Name and Avatar are fetched automatically from Discord.</p>
               <button onClick={addManagement} disabled={isAdding} className="w-full bg-white/10 hover:bg-white/20 py-2.5 rounded-lg font-semibold flex items-center justify-center gap-2 transition border border-white/10 disabled:opacity-50"><Plus size={18}/> {isAdding ? 'Adding...' : 'Add Management'}</button>
            </div>
          )}

          {activeTab === 'punishments' && canViewPunishments && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-white">All Punishments (Read-Only)</h3>
              </div>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16}/>
                <input type="text" placeholder="Search by User ID, Username, Reason or Type..." value={punishmentSearch} onChange={(e) => setPunishmentSearch(e.target.value)} className="w-full bg-black/30 border border-white/10 p-2.5 pl-9 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-600 transition" />
              </div>
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                {filteredPunishments.length === 0 ? (
                  <p className="text-gray-500 text-sm text-center py-4">{punishmentSearch ? 'No matching punishments found.' : 'No punishments found.'}</p>
                ) : (
                  filteredPunishments.map((p: any) => {
                    const userName = punishmentUsersMap?.[p.user_id] || p.user_id;
                    return (
                      <div key={p.id} className="bg-black/20 border border-white/5 p-4 rounded-xl">
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-white truncate">{p.punishment_text}</p>
                            <p className="text-gray-400 text-sm truncate">{userName} - {p.reason}</p>
                          </div>
                          <span className={`text-xs font-bold whitespace-nowrap ${p.status === 'pending' ? 'text-yellow-500' : p.status === 'approved' ? 'text-red-500' : 'text-gray-500'}`}>{p.status.toUpperCase()}</span>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )}

          {activeTab === 'messages' && canEditMessages && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2"><Code size={20} /> Discord Message Editor</h3>
                <div className="flex gap-2">
                  <button 
                    onClick={reloadMessages} 
                    disabled={isReloadingMessages}
                    className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg text-xs font-medium transition border border-white/10 disabled:opacity-50"
                  >
                    <RefreshCw size={14} className={isReloadingMessages ? 'animate-spin' : ''} /> 
                    Reload Messages
                  </button>
                  <button 
                    onClick={reloadGuildData} 
                    disabled={isReloading}
                    className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg text-xs font-medium transition border border-white/10 disabled:opacity-50"
                  >
                    <RefreshCw size={14} className={isReloading ? 'animate-spin' : ''} /> 
                    Reload Roles & Emojis
                  </button>
                </div>
              </div>
              
              {messageKeys.length === 0 ? (
                <p className="text-gray-500 text-sm">No messages found in database.</p>
              ) : (
                <>
                  <div className="mb-6">
                    <label className="text-sm font-medium text-gray-400 block mb-1">Select Message</label>
                    <select value={selectedMessageKey} onChange={(e) => setSelectedMessageKey(e.target.value)} className="w-full bg-[#1a1a1a] border border-white/10 p-2.5 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600">
                      {messageKeys.map(k => <option key={k} value={k} className="bg-[#1a1a1a] text-white">{k}</option>)}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <label className="text-sm font-medium text-gray-400 block mb-1">JSON Payload</label>
                      <textarea 
                        value={jsonInput} 
                        onChange={(e) => setJsonInput(e.target.value)} 
                        className="w-full bg-black/50 border border-white/10 p-3 rounded-lg text-green-400 font-mono text-xs h-[500px] focus:outline-none focus:ring-2 focus:ring-red-600 transition resize-none" 
                        spellCheck="false"
                      />
                      {jsonError && <p className="text-red-500 text-xs mt-2">{jsonError}</p>}
                      <button onClick={saveMessage} className="mt-4 bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-semibold flex items-center gap-2 transition shadow-lg shadow-red-600/20"><Save size={18}/> Save JSON</button>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-400 block mb-1">Live Preview</label>
                      <div className="bg-[#1e1f22] border border-black/20 p-3 rounded-lg h-[500px] overflow-y-auto">
                        <DiscordPreview jsonStr={jsonInput} rolesMap={localRolesMap} emojisMap={localEmojisMap} />
                      </div>
                      <p className="text-xs text-gray-500 mt-2">Note: Custom emojis and role mentions are parsed for the preview. Click "Reload" if you changed them on Discord.</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <div className="relative mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18}/>
                <input type="text" placeholder="Search by ID or Username..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full bg-black/30 border border-white/10 p-2.5 pl-10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-600 transition" />
              </div>
              <div className="space-y-4">
                {filteredProfiles.map((p: any) => {
                  const isThisOwner = p.discord_id === OWNER_ID;
                  // NEU: Manage Apps Permission hinzugefügt
                  const permsList = [
                    { key: 'can_access_dashboard', label: 'Dashboard', icon: LayoutGrid },
                    { key: 'can_edit_cards', label: 'Edit Cards', icon: Pencil },
                    { key: 'can_add_mgmt', label: 'Add Mgmt', icon: UserPlus },
                    { key: 'can_edit_titles', label: 'Titles', icon: Type },
                    { key: 'can_edit_imprint', label: 'Imprint', icon: FileText },
                    { key: 'can_edit_privacy', label: 'Privacy', icon: Shield },
                    { key: 'can_view_profiles', label: 'Profiles', icon: Eye },
                    { key: 'can_edit_profiles', label: 'Edit Profiles', icon: Pencil },
                    { key: 'can_view_punishments', label: 'View Puns.', icon: Eye },
                    { key: 'can_edit_messages', label: 'Edit Msgs', icon: MessageSquare },
                    { key: 'can_manage_applications', label: 'Manage Apps', icon: FileText }, // NEU
                  ];
                  return (
                    <div key={p.discord_id} className={`p-4 rounded-xl transition-colors duration-300 ${isThisOwner ? 'bg-red-900/10 border border-red-600/30' : 'bg-black/20 border border-white/5'}`}>
                      <div className="font-mono text-sm text-gray-400 flex items-center gap-2 mb-4 pb-2 border-b border-white/5">{isThisOwner ? '👑 You (Owner)' : (p.username || p.discord_id)} {isThisOwner && <Lock size={14} className="text-red-500 ml-auto"/>}</div>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                        {permsList.map(perm => {
                          const isActive = isThisOwner ? true : p[perm.key];
                          return (
                            <label key={perm.key} className={`flex items-center gap-2 text-xs p-2 rounded-lg bg-black/20 transition-colors duration-200 ${isThisOwner ? 'cursor-not-allowed' : 'cursor-pointer group hover:bg-white/5'}`}>
                              <div className={`w-8 h-4 flex items-center rounded-full p-0.5 transition-colors duration-300 shadow-inner shrink-0 ${isActive ? 'bg-red-600' : 'bg-gray-700'} ${isThisOwner ? 'opacity-70' : ''}`} onClick={() => !isThisOwner && togglePermission(p.discord_id, perm.key, p[perm.key])}>
                                <div className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-300 ${isActive ? 'translate-x-4' : 'translate-x-0'}`}></div>
                              </div>
                              <span className={`transition-colors duration-200 font-medium truncate ${isThisOwner ? 'text-gray-600' : 'text-gray-500 group-hover:text-white'}`}>{perm.label}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
          
        </motion.div>
      </AnimatePresence>

    </div>
  )
}