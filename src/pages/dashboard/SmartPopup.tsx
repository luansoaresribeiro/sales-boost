// Pop-up inteligente (dono, 30/11 (7): "pop ups inteligentes deve estar funcionando de forma certa").
// Uma regra só: no máximo 1 pop-up por sessão do navegador, e só de evento REAL e novo desde a última visita:
//  1) subiu de nível (novo desconto);  2) vídeo ficou pronto para baixar;  3) pauta nova da semana.
// Nunca fala de post, aprovação, cupom ou Instagram (desligados). Substitui o ProgressPopup diário (contava posts e leads).
// O "já vi" fica no navegador (localStorage); sem acesso a ele, não abre (melhor não mostrar que mostrar repetido).
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCompany } from '../../contexts/CompanyContext'
import { useLang } from '../../contexts/LanguageContext'
import { discountPct, levelOf, videoXp } from '../../lib/videoXp'
import { useStudioData } from './StudioHome'
import { CARD, MUTED, ORANGE, D } from './marketingAi/shared'

type Seen = { level?: string; lastVideoAt?: string; lastOppId?: string }
type Pop = { kind: 'level' | 'video' | 'pauta'; title: string; body: string; cta: string; to: string; url?: string | null }

const TX = {
  pt: {
    level: (l: string) => `Você subiu para ${l}! 🏆`, levelB: (p: number) => `Agora você tem ${p}% de desconto em todas as gerações.`,
    video: 'Seu vídeo ficou pronto 🎬', videoB: (l: string) => `${l} está pronto para baixar.`,
    pauta: 'Pauta nova da semana 📅', pautaB: (t: string) => `Oportunidade no seu mercado: ${t}`,
    see: 'Ver', download: 'Baixar', later: 'Depois',
  },
  en: {
    level: (l: string) => `You reached ${l}! 🏆`, levelB: (p: number) => `You now get ${p}% off every generation.`,
    video: 'Your video is ready 🎬', videoB: (l: string) => `${l} is ready to download.`,
    pauta: 'New weekly agenda 📅', pautaB: (t: string) => `Opportunity in your market: ${t}`,
    see: 'See', download: 'Download', later: 'Later',
  },
} as const

const SESSION_KEY = 'sb_smart_popup_shown'
const seenKey = (id: string) => `sb_smart_popup_seen_${id}`

export default function SmartPopup() {
  const { company } = useCompany()
  const { lang } = useLang()
  const t = TX[lang]
  const navigate = useNavigate()
  const st = useStudioData(company?.id)
  const [pop, setPop] = useState<Pop | null>(null)

  useEffect(() => {
    if (!st || !company?.id) return
    let seen: Seen
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') return
      seen = JSON.parse(localStorage.getItem(seenKey(company.id)) ?? '{}') as Seen
    } catch { return }
    const xp = videoXp(st.done, st.downloads, st.subscriber)
    const lv = levelOf(xp).level
    const lastReady = st.vids.find(v => v.status === 'completed')
    const firstVisit = !seen.level
    const next: Seen = { level: lv.key, lastVideoAt: lastReady?.created_at ?? seen.lastVideoAt, lastOppId: st.opps[0]?.id ?? seen.lastOppId }
    let p: Pop | null = null
    if (!firstVisit && seen.level !== lv.key && lv.extraPct > 0) {
      p = { kind: 'level', title: t.level(lv.label[lang]), body: t.levelB(discountPct(st.subscriber, xp)), cta: t.see, to: '/dashboard/progresso' }
    } else if (!firstVisit && lastReady && lastReady.created_at !== seen.lastVideoAt) {
      p = { kind: 'video', title: t.video, body: t.videoB(lastReady.label), cta: t.download, to: '/dashboard/marketing-ai', url: lastReady.url }
    } else if (!firstVisit && st.opps[0] && st.opps[0].id !== seen.lastOppId) {
      p = { kind: 'pauta', title: t.pauta, body: t.pautaB(st.opps[0].title), cta: t.see, to: '/dashboard/marketing-ai' }
    }
    try { localStorage.setItem(seenKey(company.id), JSON.stringify(next)) } catch { /* sem armazenamento: não marca */ }
    if (p) { try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* idem */ } setPop(p) }
  }, [st, company?.id, lang, t])

  if (!pop) return null
  const close = () => setPop(null)
  return (
    <div role="dialog" aria-modal="true" aria-label={pop.title} onClick={close}
      style={{ position: 'fixed', inset: 0, zIndex: 110, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: '400px', background: CARD, border: '1px solid rgba(255,109,41,0.4)', borderRadius: '18px', padding: '22px', fontFamily: D, textAlign: 'center' }}>
        <div style={{ fontSize: '19px', fontWeight: 900, color: 'white', marginBottom: '8px' }}>{pop.title}</div>
        <div style={{ fontSize: '13px', color: MUTED, lineHeight: 1.6, marginBottom: '16px' }}>{pop.body}</div>
        {pop.url
          ? <a href={pop.url} download target="_blank" rel="noreferrer" onClick={close} style={{ display: 'block', padding: '12px', background: ORANGE, color: '#000', fontWeight: 900, fontSize: '14px', borderRadius: '12px', textDecoration: 'none' }}>{pop.cta}</a>
          : <button onClick={() => { close(); navigate(pop.to) }} style={{ width: '100%', padding: '12px', background: ORANGE, color: '#000', fontWeight: 900, fontSize: '14px', border: 'none', borderRadius: '12px', cursor: 'pointer', fontFamily: D }}>{pop.cta}</button>}
        <button onClick={close} style={{ display: 'block', width: '100%', marginTop: '8px', padding: '9px', background: 'transparent', border: 'none', color: MUTED, fontSize: '12.5px', cursor: 'pointer', fontFamily: D }}>{t.later}</button>
      </div>
    </div>
  )
}
