// Biblioteca do motion (dono, 07/12): ESTILOS e MOTIONS — animações prontas por estilo, montadas no Higgsedit (sem IA de
// vídeo), pagas uma vez e reaproveitadas em todo vídeo (por cliente só troca texto, logo e cores). O storyboard é de cada
// pedido e fica na Produção. Desde 09/12 (6) aparece dentro do Fluxo (embedded), na família apresentação. Nada é apagado: "Arquivar" tira de uso. Dados: função motion-library.
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { canMove, type LibKind, type LibStatus, MOTION_GROUPS, type MotionGroup, MOTION_TYPES, STATUS_LABEL, STYLES, type StyleKey } from '../../../lib/motionLibrary'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.08)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const ST_COLOR: Record<LibStatus, string> = { draft: '#FBBF24', proposed: ORANGE, approved: '#4ade80', archived: '#6b6b6b' }
const STYLE_KEYS = Object.keys(STYLES) as StyleKey[]
const STYLE_FIELDS: [string, string][] = [['tecnica', 'Técnica'], ['ritmo', 'Ritmo'], ['transicoes', 'Transições'], ['paleta', 'Paleta'], ['tipografia', 'Tipografia'], ['para_quem', 'Para quem'], ['evitar', 'Evitar'], ['modelo_higgsedit', 'Modelo no Higgsedit'], ['referencia', 'Referência']]
const field: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: 8, color: 'white', padding: 9, fontSize: 13, fontFamily: 'inherit', minWidth: 0 }
const btn = (c: string, solid = false): React.CSSProperties => ({ padding: '8px 13px', borderRadius: 9, border: `1px solid ${c}`, background: solid ? c : 'transparent', color: solid ? '#000' : c, fontWeight: 800, fontSize: 12.5, cursor: 'pointer' })

interface Item { id: string; kind: LibKind; name: string; style_key: StyleKey | null; status: LibStatus; data: Record<string, unknown>; media_url: string | null; preview_url: string | null; tags: string[]; credits: number; updated_at: string }

export default function OwnerLibraryPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { session } = useAuth()
  const [items, setItems] = useState<Item[] | null>(null)
  const [tab, setTab] = useState<'motion' | 'style'>('motion')
  const [cell, setCell] = useState<{ type: string; style: StyleKey } | null>(null)
  const [openStyle, setOpenStyle] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const call = useCallback(async (body: Record<string, unknown>) => {
    if (!session) return null
    const r = await fetch(`${SUPABASE_URL}/functions/v1/motion-library`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    const d = await r?.json().catch(() => ({})) as Record<string, unknown> | undefined
    if (!r?.ok) { setError(String(d?.error ?? 'Não consegui falar com o servidor.') + (d?.fields ? ` (${Object.values(d.fields as Record<string, string>).join('; ')})` : '')); return null }
    setError(''); return d ?? {}
  }, [session])
  const reload = useCallback(async () => { const d = await call({ action: 'list' }); if (d) setItems(d.items as Item[]) }, [call])
  useEffect(() => { void reload() }, [reload])
  const run = async (body: Record<string, unknown>) => { setBusy(true); const ok = !!(await call(body)); if (ok) await reload(); setBusy(false); return ok }

  const all = items ?? []
  const motions = all.filter(i => i.kind === 'motion' && i.status !== 'archived')
  const styles = all.filter(i => i.kind === 'style' && i.status !== 'archived')
  const motionAt = (type: string, style: StyleKey) => motions.find(m => m.data.motion_type === type && m.style_key === style) ?? null
  const ready = motions.filter(m => m.status === 'approved').length
  const coreReady = motions.filter(m => m.status === 'approved' && MOTION_TYPES.find(t => t.key === m.data.motion_type)?.core).length
  const coreTotal = MOTION_TYPES.filter(t => t.core).length * STYLE_KEYS.length
  const total = MOTION_TYPES.length * STYLE_KEYS.length

  return (
    <div className={embedded ? undefined : 'ow-page'} style={{ maxWidth: 1100, margin: '0 auto' }}>
      {!embedded && <><h1 className="ow-h1" style={{ fontFamily: D, fontSize: '1.7rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', marginBottom: 4 }}>Biblioteca</h1>
      <p style={{ color: MUTED, fontSize: 13.5, marginBottom: 14 }}>Os motions que a Sales Boost tem prontos, em cada estilo: feitos uma vez no Higgsedit, reaproveitados em todo vídeo (por cliente só troca texto, logo e cores).</p></>}
      {error && <div role="alert" style={{ color: '#f87171', fontSize: 13, marginBottom: 10 }}>{error}</div>}
      <div role="tablist" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        {([['motion', `Motions · ${ready} de ${total} prontos`], ['style', `Estilos · ${styles.length}`]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={{ padding: '7px 13px', borderRadius: 99, fontSize: 12.5, fontWeight: 800, cursor: 'pointer', border: `1px solid ${tab === k ? ORANGE : BORDER}`, background: tab === k ? 'rgba(255,109,41,0.1)' : 'transparent', color: tab === k ? ORANGE : MUTED }}>{l}</button>))}
      </div>
      {!items ? <div style={{ color: MUTED, fontSize: 13 }}>Carregando…</div> : tab === 'motion' ? (
        <>
          <div style={{ padding: '10px 14px', borderRadius: 10, border: `1px solid ${ORANGE}`, color: 'white', fontSize: 13, marginBottom: 12 }}>⭐ <b>Essenciais primeiro:</b> {coreReady} de {coreTotal} prontos (os 10 mais usados × 3 estilos). Os outros só quando um storyboard pedir.</div>
          <div style={{ fontSize: 12, color: MUTED, marginBottom: 10 }}>Toque num estilo para registrar o motion gerado (link da prévia) ou ver o que já existe. <span style={{ color: '#4ade80' }}>● pronto</span> · <span style={{ color: '#FBBF24' }}>● em teste</span> · <span>○ a fazer</span></div>
          {(Object.keys(MOTION_GROUPS) as MotionGroup[]).map(g => (
            <section key={g} style={{ marginBottom: 14 }}>
              <h2 style={{ fontSize: 13, fontWeight: 800, color: 'white', margin: '0 0 6px' }}>{MOTION_GROUPS[g]}</h2>
              {MOTION_TYPES.filter(m => m.group === g).sort((a, b) => Number(!!b.core) - Number(!!a.core)).map(m => (
                <div key={m.key} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 11, padding: '10px 12px', marginBottom: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px 12px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span>{m.core && <span title="Essencial" style={{ color: ORANGE }}>⭐ </span>}<b style={{ color: 'white', fontSize: 13.5 }}>{m.name}</b> <span style={{ color: MUTED, fontSize: 12 }}>— {m.desc}</span></span>
                    <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {STYLE_KEYS.map(st => { const it = motionAt(m.key, st); const on = cell?.type === m.key && cell.style === st; const c = it ? ST_COLOR[it.status] : MUTED; return (
                        <button key={st} onClick={() => setCell(on ? null : { type: m.key, style: st })} aria-pressed={on} style={{ padding: '4px 10px', borderRadius: 99, fontSize: 11.5, fontWeight: 800, cursor: 'pointer', border: `1px solid ${c}`, background: on ? 'rgba(255,255,255,0.08)' : 'transparent', color: c }}>{it ? '●' : '○'} {STYLES[st]}</button>) })}
                    </span>
                  </div>
                  {cell?.type === m.key && <MotionCell key={cell.style} type={m.key} name={m.name} style={cell.style} item={motionAt(m.key, cell.style)} busy={busy} run={run} />}
                </div>))}
            </section>))}
        </>
      ) : styles.map(i => (
        <div key={i.id} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, marginBottom: 8 }}>
          <button onClick={() => setOpenStyle(openStyle === i.id ? null : i.id)} aria-expanded={openStyle === i.id} style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', color: 'white', padding: '12px 14px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <b style={{ fontSize: 14 }}>{i.name}</b>
            <span style={{ fontSize: 12, color: MUTED }}>{motions.filter(m => m.style_key === i.style_key && m.status === 'approved').length} de {MOTION_TYPES.length} motions prontos</span>
          </button>
          {openStyle === i.id && (
            <dl style={{ margin: 0, padding: '0 14px 14px', display: 'grid', gap: 8, borderTop: `1px solid ${BORDER}` }}>
              {STYLE_FIELDS.filter(([k]) => i.data[k]).map(([k, l]) => <div key={k} style={{ marginTop: 8 }}><dt style={{ fontSize: 11, color: MUTED }}>{l}</dt><dd style={{ margin: 0, fontSize: 13, color: 'white' }}>{String(i.data[k])}</dd></div>)}
            </dl>)}
        </div>))}
    </div>
  )
}

/** Um motion num estilo: mostra o que existe (prévia, créditos, situação) ou o formulário para registrar o que foi gerado. */
function MotionCell({ type, name, style, item, busy, run }: { type: string; name: string; style: StyleKey; item: Item | null; busy: boolean; run: (b: Record<string, unknown>) => Promise<boolean> }) {
  const [f, setF] = useState({ preview_url: item?.preview_url ?? '', media_url: item?.media_url ?? '', credits: item ? String(item.credits) : '', note: String(item?.data.note ?? '') })
  const save = () => run({ action: 'save', ...(item ? { id: item.id } : {}), item: { kind: 'motion', name: `${name} — ${STYLES[style]}`, style_key: style, data: { motion_type: type, note: f.note }, preview_url: f.preview_url.trim() || null, media_url: f.media_url.trim() || null, credits: f.credits.replace(',', '.') || 0, tags: [] } })
  const isVideo = (u: string | null) => !!u && /\.(mp4|webm|mov)(\?|$)/i.test(u)
  return (
    <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${BORDER}`, display: 'grid', gap: 8 }}>
      {item && <div style={{ fontSize: 12.5, color: MUTED }}>Situação: <b style={{ color: ST_COLOR[item.status] }}>{STATUS_LABEL[item.status]}</b> · {item.credits} créditos</div>}
      {item?.preview_url && (isVideo(item.preview_url) ? <video src={item.preview_url} controls muted playsInline loop style={{ width: '100%', maxWidth: 360, borderRadius: 8, background: '#000' }} /> : <a href={item.preview_url} target="_blank" rel="noreferrer" style={{ color: ORANGE, fontSize: 12.5 }}>ver prévia →</a>)}
      <div className="ow-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <input value={f.preview_url} onChange={e => setF({ ...f, preview_url: e.target.value })} placeholder="Link da prévia (https://…mp4)" style={field} />
        <input value={f.media_url} onChange={e => setF({ ...f, media_url: e.target.value })} placeholder="Link do projeto no Higgsedit (opcional)" style={field} />
        <input value={f.credits} onChange={e => setF({ ...f, credits: e.target.value })} inputMode="decimal" placeholder="Créditos gastos" style={field} />
        <input value={f.note} onChange={e => setF({ ...f, note: e.target.value })} maxLength={300} placeholder="Nota (como usar)" style={field} />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button disabled={busy} onClick={() => void save()} style={btn(ORANGE, true)}>{item ? 'Salvar' : 'Registrar motion'}</button>
        {item && item.status !== 'approved' && canMove(item.status, 'approved') && <button disabled={busy} onClick={() => void run({ action: 'status', id: item.id, to: 'approved' })} style={btn('#4ade80')}>✓ Pronto</button>}
        {item && canMove(item.status, 'archived') && <button disabled={busy} onClick={() => { if (confirm('Arquivar este motion? Sai de uso, mas não é apagado.')) void run({ action: 'status', id: item.id, to: 'archived' }) }} style={btn('#f87171')}>Arquivar</button>}
      </div>
    </div>
  )
}
