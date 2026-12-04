import { useEffect, useState } from 'react';
import { Linkedin, ExternalLink } from 'lucide-react';
import { CONFIG } from '../config';
import { OPPORTUNITY } from '../data/opportunity';

export default function Contact({ setTitle }) {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem('recruiter-lang') === 'fr' ? 'fr' : 'en'; }
    catch { return 'en'; }
  });
  useEffect(() => { setTitle?.('Contact · LinkedIn'); }, [setTitle]);

  return (
    <div className="h-full flex flex-col items-center justify-center gap-5 bg-[#1f2129] text-[#dfe3ea] p-8 text-center">
      <div className="flex gap-2" aria-label="Language">
        {['fr', 'en'].map((value) => (
          <button key={value} onClick={() => setLang(value)} aria-pressed={lang === value} className="rounded border border-[#454b5c] px-3 py-1 text-sm">{value.toUpperCase()}</button>
        ))}
      </div>
      <Linkedin size={48} className="text-[#5aa2ff]" />
      <h1 className="text-xl font-semibold">{CONFIG.fullName}</h1>
      <p className="max-w-md leading-relaxed">{OPPORTUNITY[lang]}</p>
      <a href={CONFIG.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded bg-[#367bf0] hover:bg-[#4a8bff] px-5 py-3 text-white font-medium">
        <ExternalLink size={16} /> {lang === 'fr' ? 'Me contacter sur LinkedIn' : 'Contact me on LinkedIn'}
      </a>
    </div>
  );
}
