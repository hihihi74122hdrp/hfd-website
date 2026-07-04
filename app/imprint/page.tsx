import { createClient } from '@supabase/supabase-js'
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

export default async function ImprintPage() {
  const { data: siteTexts } = await supabase.from('site_texts').select('*')
  const texts = siteTexts?.reduce((acc: any, t: any) => { acc[t.key] = t.value; return acc }, {}) || {}
  
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 text-gray-300">
      <div className="bg-white/5 border border-white/10 rounded-2xl p-8 shadow-sm backdrop-blur-md space-y-8">
        
        <div>
          <h1 className="text-3xl font-bold text-red-500 mb-2">Imprint & Legal Disclosure</h1>
          <div className="h-[2px] w-24 bg-red-600"></div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-white mb-3">Project Identification</h2>
          <p className="whitespace-pre-wrap leading-relaxed">{texts.imprint_identification || 'Not set'}</p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-white mb-3">Contact Information</h2>
          <p className="whitespace-pre-wrap leading-relaxed">{texts.imprint_contact || 'Not set'}</p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-white mb-3">Fictional Content Disclaimer</h2>
          <p className="whitespace-pre-wrap leading-relaxed">{texts.imprint_disclaimer || 'Not set'}</p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-white mb-3">External Links</h2>
          <p className="whitespace-pre-wrap leading-relaxed">{texts.imprint_links || 'Not set'}</p>
        </div>

      </div>
    </div>
  )
}