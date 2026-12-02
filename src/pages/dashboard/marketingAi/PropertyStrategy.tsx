// "Estratégia de divulgação" do imóvel (PR 1 da frente "Do imóvel à oportunidade", dono 02/12). Servidor:
// supabase/functions/property-strategy (get só lê; generate só chama a IA se o imóvel mudou; edit grava a correção).
// Sem otimismo: a tela espera o servidor. Nenhum preço aqui (preço vem só da loja/cotação).
import { useState } from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { useLang } from '../../../contexts/LanguageContext'
import { BORDER, D, MUTED, SUPABASE_URL } from './shared'

const ORANGE = '#FF6D29'
interface Fact { text: string; origin: string; label: string }
interface Strategy {
  id: string; version: number; angle: string | null; angle_label: string | null; audience: string[]; why: string | null; hook: string | null
  facts: Fact[]; missing: { field: string; label: string }[]; pieces: string[]; source: 'ia' | 'fatos'; edited_at: string | null; created_at: string
  effective: { angle: string | null; why: string | null; hook: string | null }
}
interface GetResp { strategy: Strategy | null; stale?: boolean; missing?: { field: string; label: string }[]; angles?: { key: string; label: string }[]; error?: string; code?: string }

const TX = {
  pt: {
    open: '🎯 Estratégia de divulgação', close: 'Ocultar estratégia', loading: 'Carregando…', none: 'Ainda sem estratégia para este imóvel.',
    generate: 'Montar estratégia', generating: 'Montando…', update: 'O imóvel mudou — atualizar estratégia', angle: 'Ângulo', audience: 'Pensado para',
    why: 'Por quê', hook: 'Abertura das peças', facts: 'Baseado em', missing: 'Para ficar melhor, preencha:', pieces: 'Peças sugeridas',
    fix: '✏️ Corrigir', save: 'Salvar correção', cancel: 'Cancelar', saving: 'Salvando…', edited: 'corrigida por você', factsOnly: 'feita só com os dados do cadastro',
    origin: { campo: 'cadastro', marca: 'ponto forte', sinal: 'fonte' } as Record<string, string>,
    piece: { creative: 'Criativo de oferta — já disponível', carousel: 'Carrossel — em breve', tour: 'Tour em vídeo — pago à parte', staging: 'Cômodo mobiliado — pago à parte' } as Record<string, string>,
    err: 'Não consegui carregar a estratégia. Tente de novo.',
  },
  en: {
    open: '🎯 Marketing strategy', close: 'Hide strategy', loading: 'Loading…', none: 'No strategy for this listing yet.',
    generate: 'Build strategy', generating: 'Building…', update: 'The listing changed — update strategy', angle: 'Angle', audience: 'Made for',
    why: 'Why', hook: 'Opening line', facts: 'Based on', missing: 'To make it better, fill in:', pieces: 'Suggested pieces',
    fix: '✏️ Correct', save: 'Save correction', cancel: 'Cancel', saving: 'Saving…', edited: 'corrected by you', factsOnly: 'built only from the listing data',
    origin: { campo: 'listing', marca: 'strength', sinal: 'source' } as Record<string, string>,
    piece: { creative: 'Offer creative — available now', carousel: 'Carousel — coming soon', tour: 'Video tour — paid separately', staging: 'Furnished room — paid separately' } as Record<string, string>,
    err: "Couldn't load the strategy. Please try again.",
  },
} as const

const btn: React.CSSProperties = { width: '100%', padding: '7px 10px', marginTop: '6px', background: 'transparent', border: `1px solid ${BORDER}`, borderRadius: '7px', color: 'white', fontWeight: 700, fontSize: '11px', cursor: 'pointer', fontFamily: D }
const h: React.CSSProperties = { fontSize: '9.5px', fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: '9px', marginBottom: '3px' }
const input: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: '6px', color: 'white', fontSize: '11px', padding: '6px 8px', fontFamily: 'inherit' }

export default function PropertyStrategy({ itemId }: { itemId: string }) {
  const { session } = useAuth()
  const { lang } = useLang()
  const tx = TX[lang]
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<GetResp | null>(null)
  const [busy, setBusy] = useState<'' | 'load' | 'gen' | 'save'>('')
  const [err, setErr] = useState('')
  const [edit, setEdit] = useState<{ angle: string; why: string; hook: string } | null>(null)

  const call = async (body: Record<string, unknown>): Promise<GetResp | null> => {
    if (!session) return null
    const r = await fetch(`${SUPABASE_URL}/functions/v1/property-strategy`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ item_id: itemId, ...body }) })
    const d = await r.json().catch(() => ({})) as GetResp
    if (!r.ok) { setErr(d.error || tx.err); return null }
    setErr(''); return d
  }
  const load = async () => { setBusy('load'); const d = await call({ action: 'get' }); if (d) setData(d); setBusy('') }
  const generate = async () => { setBusy('gen'); const d = await call({ action: 'generate' }); if (d) await load(); else setBusy('') }
  const save = async () => {
    if (!edit) return
    setBusy('save')
    const d = await call({ action: 'edit', ...edit })
    if (d) { setEdit(null); await load() } else setBusy('')
  }
  const toggle = () => { const n = !open; setOpen(n); if (n && !data) void load() }

  const s = data?.strategy ?? null
  const missing = data?.missing ?? s?.missing ?? []
  const angleLabel = (k: string | null) => data?.angles?.find(a => a.key === k)?.label ?? s?.angle_label ?? k

  return (
    <div>
      <button onClick={toggle} style={{ ...btn, borderColor: 'rgba(255,109,41,0.4)', color: ORANGE }}>{open ? tx.close : tx.open}</button>
      {open && (
        <div style={{ marginTop: '6px', padding: '10px', border: `1px solid ${BORDER}`, borderRadius: '8px', fontSize: '11px', color: 'white', lineHeight: 1.45 }}>
          {err && <div role="alert" style={{ color: '#f87171', marginBottom: '6px' }}>{err}</div>}
          {busy === 'load' && !data ? <div style={{ color: MUTED }}>{tx.loading}</div> : !s ? (
            <>
              <div style={{ color: MUTED }}>{tx.none}</div>
              <button onClick={generate} disabled={!!busy} style={{ ...btn, background: 'rgba(255,109,41,0.14)', borderColor: 'rgba(255,109,41,0.4)', color: ORANGE }}>{busy === 'gen' ? tx.generating : tx.generate}</button>
            </>
          ) : edit ? (
            <>
              {(data?.angles?.length ?? 0) > 0 && (<>
                <div style={h}>{tx.angle}</div>
                <select value={edit.angle} onChange={e => setEdit({ ...edit, angle: e.target.value })} style={input}>
                  {data!.angles!.map(a => <option key={a.key} value={a.key}>{a.label}</option>)}
                </select>
              </>)}
              <div style={h}>{tx.why}</div>
              <textarea value={edit.why} maxLength={500} rows={3} onChange={e => setEdit({ ...edit, why: e.target.value })} style={input} />
              <div style={h}>{tx.hook}</div>
              <input value={edit.hook} maxLength={200} onChange={e => setEdit({ ...edit, hook: e.target.value })} style={input} />
              <button onClick={save} disabled={!!busy} style={{ ...btn, background: 'rgba(255,109,41,0.14)', borderColor: 'rgba(255,109,41,0.4)', color: ORANGE }}>{busy === 'save' ? tx.saving : tx.save}</button>
              <button onClick={() => setEdit(null)} disabled={!!busy} style={btn}>{tx.cancel}</button>
            </>
          ) : (
            <>
              {data?.stale && <button onClick={generate} disabled={!!busy} style={{ ...btn, marginTop: 0, marginBottom: '4px', background: 'rgba(255,109,41,0.14)', borderColor: 'rgba(255,109,41,0.4)', color: ORANGE }}>{busy === 'gen' ? tx.generating : tx.update}</button>}
              {s.effective.angle && <><div style={h}>{tx.angle}</div><div style={{ fontWeight: 800 }}>{angleLabel(s.effective.angle)}</div></>}
              {s.audience.length > 0 && <><div style={h}>{tx.audience}</div><div>{s.audience.join(' · ')}</div></>}
              {s.effective.why && <><div style={h}>{tx.why}</div><div>{s.effective.why}</div></>}
              {s.effective.hook && <><div style={h}>{tx.hook}</div><div style={{ fontStyle: 'italic' }}>“{s.effective.hook}”</div></>}
              <div style={{ color: MUTED, fontSize: '10px', marginTop: '4px' }}>{s.edited_at ? tx.edited : s.source === 'fatos' ? tx.factsOnly : ''}</div>
              {s.pieces.length > 0 && <><div style={h}>{tx.pieces}</div>{s.pieces.map(p => <div key={p}>• {tx.piece[p] ?? p}</div>)}</>}
              {missing.length > 0 && <><div style={{ ...h, color: ORANGE }}>{tx.missing}</div>{missing.map(m => <div key={m.field}>• {m.label}</div>)}</>}
              {s.facts.length > 0 && (<>
                <div style={h}>{tx.facts}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {s.facts.map((f, i) => {
                    const kind = f.origin.split(':')[0]
                    const url = kind === 'sinal' ? f.origin.slice(6) : null
                    const label = kind === 'marca' ? f.text : `${f.label}: ${f.text}`
                    return <span key={i} title={tx.origin[kind] ?? kind} style={{ fontSize: '10px', padding: '2px 7px', borderRadius: '99px', border: `1px solid ${BORDER}`, color: kind === 'marca' ? ORANGE : MUTED }}>
                      {url ? <a href={url} target="_blank" rel="noreferrer" style={{ color: MUTED }}>{label} ↗</a> : label}
                    </span>
                  })}
                </div>
              </>)}
              <button onClick={() => setEdit({ angle: s.effective.angle ?? data?.angles?.[0]?.key ?? '', why: s.effective.why ?? '', hook: s.effective.hook ?? '' })} disabled={!!busy} style={btn}>{tx.fix}</button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
