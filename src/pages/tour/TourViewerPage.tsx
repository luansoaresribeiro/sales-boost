// Tour interativo público (dono, 09/12): /t/:token. Fotos REAIS em tela cheia; setas só para ambientes com ligação física
// informada pelo cliente; ambiente com foto 360 ganha o giro completo. Funciona sem login, no celular, no computador e
// dentro de um <iframe> no site do cliente. PT/EN: o idioma escolhido no site (troca no cabeçalho).
import { lazy, Suspense, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CONNECTION_LABEL, type ITour } from '../../lib/tourIntake'
import { useLang } from '../../contexts/LanguageContext'

const PanoramaView = lazy(() => import('./PanoramaView'))
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string
const ORANGE = '#FF6D29'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const TXS = {
  en: { loading: 'Opening the tour…', missing: 'This tour is not available.', rooms: 'Rooms', go: 'Go to', drag: '360° · drag to look around', made: 'Virtual tour by Sales Boost', kind: { porta: 'door', aberta: 'open passage', corredor: 'hallway', escada: 'stairs', elevador: 'elevator', outro: 'passage' } as Record<string, string> | null },
  pt: { loading: 'Abrindo o tour…', missing: 'Este tour não está disponível.', rooms: 'Ambientes', go: 'Ir para', drag: '360° · arraste para olhar em volta', made: 'Tour virtual feito na Sales Boost', kind: null as Record<string, string> | null },
}

export default function TourViewerPage() {
  const { token = '' } = useParams()
  const { lang, setLang, setPageLang } = useLang()
  useEffect(() => () => setPageLang(null), [setPageLang])
  const TX = TXS[lang]
  const [tour, setTour] = useState<ITour | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading')
  const [cur, setCur] = useState('')
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    void fetch(`${SUPABASE_URL}/functions/v1/tour-intake`, { method: 'POST', headers: { Authorization: `Bearer ${ANON}`, apikey: ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'public_get', token }) })
      .then(r => r.json()).then((d: { ok?: boolean; tour?: ITour; lang?: 'pt' | 'en' }) => {
        if (d.ok && d.tour) { if (d.lang) setPageLang(d.lang); setTour(d.tour); setCur(d.tour.start); setState('ok') } else setState('missing')
      }).catch(() => setState('missing'))
  }, [token, setPageLang])
  useEffect(() => { if (tour) document.title = tour.name || 'Tour' }, [tour])

  const shell: React.CSSProperties = { position: 'fixed', inset: 0, background: '#000', color: 'white', fontFamily: "system-ui, sans-serif", overflow: 'hidden' }
  if (state !== 'ok' || !tour) return <div style={{ ...shell, display: 'grid', placeItems: 'center', fontSize: 15 }}>{state === 'loading' ? TX.loading : TX.missing}</div>
  const room = tour.rooms.find(r => r.id === cur) ?? tour.rooms[0]
  const name = (id: string) => tour.rooms.find(r => r.id === id)?.name ?? '?'
  const kind = (k: string) => (TX.kind ? TX.kind[k] : CONNECTION_LABEL[k as keyof typeof CONNECTION_LABEL]?.toLowerCase()) ?? k
  const idx = tour.rooms.findIndex(r => r.id === room.id)

  return (
    <div style={shell}>
      {room.panorama
        ? <Suspense fallback={<img src={room.photo} alt={room.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}><PanoramaView key={room.panorama} src={room.panorama} /></Suspense>
        : <img key={room.photo} src={room.photo} alt={room.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', background: '#000', animation: 'sbKen 14s ease-in-out infinite alternate' }} />}
      <style>{'@keyframes sbKen{from{transform:scale(1)}to{transform:scale(1.06)}}'}</style>
      {/* topo: espaço, ambiente e menu */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: '14px 16px 30px', background: 'linear-gradient(rgba(0,0,0,.65), transparent)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, pointerEvents: 'none' }}>
        <div>
          <div style={{ fontSize: 12, opacity: 0.8 }}>{tour.name}</div>
          <div style={{ fontFamily: D, fontSize: 22, fontWeight: 900 }}>{room.name}</div>
          {room.panorama && <div style={{ fontSize: 12, color: ORANGE, fontWeight: 700 }}>{TX.drag}</div>}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', pointerEvents: 'auto' }}>
        <div role="group" aria-label={lang === 'pt' ? 'Idioma' : 'Language'} style={{ display: 'flex', borderRadius: 99, border: '1px solid rgba(255,255,255,.4)', background: 'rgba(0,0,0,.45)', overflow: 'hidden' }}>
          {(['pt', 'en'] as const).map(l => <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} style={{ padding: '7px 9px', border: 'none', background: lang === l ? ORANGE : 'transparent', color: lang === l ? '#000' : 'white', fontWeight: 800, fontSize: 11, cursor: 'pointer', textTransform: 'uppercase' }}>{l}</button>)}
        </div>
        <button onClick={() => setMenu(m => !m)} aria-expanded={menu} style={{ pointerEvents: 'auto', padding: '8px 12px', borderRadius: 99, border: '1px solid rgba(255,255,255,.4)', background: 'rgba(0,0,0,.45)', color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>☰ {TX.rooms} ({idx + 1}/{tour.rooms.length})</button>
        </div>
      </div>
      {menu && (
        <div style={{ position: 'absolute', top: 64, right: 16, maxHeight: '60vh', overflowY: 'auto', background: 'rgba(15,10,6,.92)', borderRadius: 12, padding: 6, minWidth: 200 }}>
          {tour.rooms.map((r, i) => <button key={r.id} onClick={() => { setCur(r.id); setMenu(false) }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '9px 12px', border: 'none', borderRadius: 8, background: r.id === room.id ? 'rgba(255,109,41,.2)' : 'transparent', color: r.id === room.id ? ORANGE : 'white', fontSize: 14, cursor: 'pointer' }}>{i + 1}. {r.name}{r.panorama ? ' · 360°' : ''}</button>)}
        </div>
      )}
      {/* base: só os ambientes ligados de verdade */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '30px 16px 16px', background: 'linear-gradient(transparent, rgba(0,0,0,.7))', display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
        {room.links.map(l => (
          <button key={l.to} onClick={() => setCur(l.to)} style={{ padding: '11px 16px', borderRadius: 99, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, fontSize: 14, cursor: 'pointer', fontFamily: D }}>
            {TX.go} {name(l.to)} → <span style={{ fontWeight: 600, fontSize: 12, opacity: 0.75 }}>({kind(l.kind)})</span>
          </button>
        ))}
        <div style={{ width: '100%', textAlign: 'center', fontSize: 11, opacity: 0.6, marginTop: 6 }}>{TX.made}</div>
      </div>
    </div>
  )
}
