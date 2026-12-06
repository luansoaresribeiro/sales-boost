// Biblioteca do motion (dono, 07/12): estilos, storyboards e elementos visuais — pagos uma vez, reaproveitados em todo
// vídeo. O dono aprova storyboards aqui e cadastra elementos (link https do Higgsfield ou de outro lugar). Nada é apagado:
// "Arquivar" tira de uso. Dados: função motion-library.
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { canMove, KIND_LABEL, type LibKind, type LibStatus, SCENE_MODE, STATUS_LABEL, type Storyboard, storyboardCredits, storyboardIssues, STYLES, type StyleKey } from '../../../lib/motionLibrary'
import { videoType } from '../../../lib/videoTypes'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.08)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const ST_COLOR: Record<LibStatus, string> = { draft: MUTED, proposed: ORANGE, approved: '#4ade80', archived: '#6b6b6b' }
const STYLE_FIELDS: [string, string][] = [['tecnica', 'Técnica'], ['ritmo', 'Ritmo'], ['transicoes', 'Transições'], ['paleta', 'Paleta'], ['tipografia', 'Tipografia'], ['para_quem', 'Para quem'], ['evitar', 'Evitar'], ['modelo_higgsedit', 'Modelo no Higgsedit'], ['referencia', 'Referência']]
const field: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: 8, color: 'white', padding: 9, fontSize: 13, fontFamily: 'inherit', minWidth: 0 }

interface Item { id: string; kind: LibKind; name: string; style_key: StyleKey | null; video_type: string | null; status: LibStatus; data: Record<string, unknown>; media_url: string | null; preview_url: string | null; tags: string[]; credits: number; updated_at: string }

export default function OwnerLibraryPage() {
  const { session } = useAuth()
  const [items, setItems] = useState<Item[] | null>(null)
  const [tab, setTab] = useState<LibKind>('storyboard')
  const [open, setOpen] = useState<string | null>(null)
  const [showArchived, setShowArchived] = useState(false)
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
  const move = async (id: string, to: LibStatus) => { setBusy(true); if (await call({ action: 'status', id, to })) await reload(); setBusy(false) }

  const all = items ?? []
  const list = all.filter(i => i.kind === tab && (showArchived || i.status !== 'archived'))
  const count = (k: LibKind) => all.filter(i => i.kind === k && i.status !== 'archived').length
  const waiting = all.filter(i => i.status === 'proposed').length

  return (
    <div className="ow-page" style={{ maxWidth: 1100, margin: '0 auto' }}>
      <h1 className="ow-h1" style={{ fontFamily: D, fontSize: '1.7rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', marginBottom: 4 }}>Biblioteca</h1>
      <p style={{ color: MUTED, fontSize: 13.5, marginBottom: 14 }}>Estilos, storyboards e elementos visuais: feitos uma vez, reaproveitados em todo vídeo. O Diretor Criativo consulta aqui antes de pedir algo novo ao Higgsfield.</p>
      {waiting > 0 && <div role="status" style={{ padding: '10px 14px', borderRadius: 10, border: `1px solid ${ORANGE}`, color: ORANGE, fontSize: 13, fontWeight: 700, marginBottom: 12 }}>⏳ {waiting} {waiting === 1 ? 'item esperando a sua aprovação' : 'itens esperando a sua aprovação'}</div>}
      {error && <div role="alert" style={{ color: '#f87171', fontSize: 13, marginBottom: 10 }}>{error}</div>}
      <div role="tablist" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
        {(['storyboard', 'style', 'element'] as LibKind[]).map(k => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setOpen(null) }} style={{ padding: '7px 13px', borderRadius: 99, fontSize: 12.5, fontWeight: 800, cursor: 'pointer', border: `1px solid ${tab === k ? ORANGE : BORDER}`, background: tab === k ? 'rgba(255,109,41,0.1)' : 'transparent', color: tab === k ? ORANGE : MUTED }}>{KIND_LABEL[k]} · {count(k)}</button>))}
        <label style={{ fontSize: 12, color: MUTED, display: 'flex', gap: 6, alignItems: 'center', marginLeft: 'auto' }}><input type="checkbox" checked={showArchived} onChange={e => setShowArchived(e.target.checked)} />Arquivados</label>
      </div>
      {tab === 'element' && <NewElement onSave={async item => { setBusy(true); const ok = !!(await call({ action: 'save', item })); if (ok) await reload(); setBusy(false); return ok }} busy={busy} />}
      {!items ? <div style={{ color: MUTED, fontSize: 13 }}>Carregando…</div> : list.length === 0 ? <div style={{ color: MUTED, fontSize: 13 }}>Nada aqui ainda.</div> : list.map(i => (
        <div key={i.id} style={{ background: CARD, border: `1px solid ${i.status === 'proposed' ? ORANGE : BORDER}`, borderRadius: 12, marginBottom: 8 }}>
          <button onClick={() => setOpen(open === i.id ? null : i.id)} aria-expanded={open === i.id} style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', color: 'white', padding: '12px 14px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: '4px 10px', flexWrap: 'wrap', alignItems: 'baseline' }}>
            <span style={{ fontWeight: 800, fontSize: 14 }}>{i.name}</span>
            <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', fontSize: 11.5 }}>
              {i.style_key && <span style={{ color: MUTED }}>{STYLES[i.style_key]}</span>}
              {i.video_type && <span style={{ color: MUTED }}>· {videoType(i.video_type)?.name.pt}</span>}
              <span style={{ padding: '2px 8px', borderRadius: 99, fontWeight: 800, color: '#000', background: ST_COLOR[i.status] }}>{STATUS_LABEL[i.status]}</span>
            </span>
          </button>
          {open === i.id && (
            <div style={{ padding: '0 14px 14px', borderTop: `1px solid ${BORDER}` }}>
              {i.kind === 'storyboard' ? <StoryboardView sb={i.data as unknown as Storyboard} /> : i.kind === 'style' ? (
                <dl style={{ margin: '12px 0', display: 'grid', gap: 8 }}>
                  {STYLE_FIELDS.filter(([k]) => i.data[k]).map(([k, l]) => <div key={k}><dt style={{ fontSize: 11, color: MUTED }}>{l}</dt><dd style={{ margin: 0, fontSize: 13, color: 'white' }}>{String(i.data[k])}</dd></div>)}
                </dl>) : (
                <div style={{ margin: '12px 0', fontSize: 13, color: 'white' }}>
                  {i.preview_url && /\.(png|jpe?g|webp|gif)(\?|$)/i.test(i.preview_url) && <img src={i.preview_url} alt="" style={{ maxWidth: 220, borderRadius: 8, display: 'block', marginBottom: 8 }} />}
                  {i.data.note ? <div style={{ marginBottom: 6 }}>{String(i.data.note)}</div> : null}
                  {i.media_url && <a href={i.media_url} target="_blank" rel="noreferrer" style={{ color: ORANGE, fontWeight: 700 }}>abrir arquivo →</a>}
                  <div style={{ color: MUTED, fontSize: 12, marginTop: 6 }}>{i.credits} créditos{i.tags.length ? ` · ${i.tags.join(', ')}` : ''}</div>
                </div>)}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {canMove(i.status, 'approved') && i.status === 'proposed' && <button disabled={busy} onClick={() => void move(i.id, 'approved')} style={btn('#4ade80', true)}>✓ Aprovar</button>}
                {canMove(i.status, 'draft') && i.status === 'proposed' && <button disabled={busy} onClick={() => void move(i.id, 'draft')} style={btn(MUTED)}>Pedir ajuste</button>}
                {i.status === 'draft' && canMove(i.status, 'approved') && i.kind !== 'storyboard' && <button disabled={busy} onClick={() => void move(i.id, 'approved')} style={btn('#4ade80')}>Marcar como pronto</button>}
                {canMove(i.status, 'archived') && <button disabled={busy} onClick={() => { if (confirm('Arquivar? Sai de uso, mas não é apagado.')) void move(i.id, 'archived') }} style={btn('#f87171')}>Arquivar</button>}
                {i.status === 'archived' && <button disabled={busy} onClick={() => void move(i.id, 'draft')} style={btn(MUTED)}>Desarquivar</button>}
              </div>
            </div>)}
        </div>))}
    </div>
  )
}

const btn = (c: string, solid = false): React.CSSProperties => ({ padding: '8px 13px', borderRadius: 9, border: `1px solid ${c}`, background: solid ? c : 'transparent', color: solid ? '#000' : c, fontWeight: 800, fontSize: 12.5, cursor: 'pointer' })

function StoryboardView({ sb }: { sb: Storyboard }) {
  const issues = storyboardIssues(sb)
  return (
    <div style={{ margin: '12px 0', fontSize: 13, color: 'white' }}>
      <div style={{ color: MUTED, fontSize: 12.5, marginBottom: 8 }}>{sb.client} · {sb.seconds} s · {sb.format} · estilo <b style={{ color: 'white' }}>{STYLES[sb.style]}</b>{sb.alt_style ? ` (alternativa: ${STYLES[sb.alt_style]})` : ''} · ~{storyboardCredits(sb)} créditos + render</div>
      <div style={{ marginBottom: 10 }}><b>Por que este estilo:</b> {sb.style_why}</div>
      {issues.length > 0 && <div role="alert" style={{ color: '#FBBF24', marginBottom: 10 }}>⚠ {issues.join(' · ')}</div>}
      <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        {sb.scenes.map((s, n) => (
          <li key={n} style={{ padding: 10, borderRadius: 9, border: `1px solid ${BORDER}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <b>{n + 1}. {s.title}</b><span style={{ color: MUTED, fontSize: 12 }}>{s.from}–{s.to} s · {SCENE_MODE[s.mode]}</span>
            </div>
            {s.text && <div style={{ color: ORANGE, fontWeight: 700, margin: '4px 0' }}>“{s.text}”</div>}
            <div style={{ fontSize: 12.5, color: MUTED, lineHeight: 1.5 }}><b style={{ color: 'white' }}>Visual:</b> {s.visual} · <b style={{ color: 'white' }}>Movimento:</b> {s.motion} · <b style={{ color: 'white' }}>Transição:</b> {s.transition} · <b style={{ color: 'white' }}>Som:</b> {s.sound}</div>
          </li>))}
      </ol>
      <div style={{ marginTop: 10, fontSize: 12.5, color: MUTED }}><b style={{ color: 'white' }}>Música:</b> {sb.music}{sb.notes ? <><br /><b style={{ color: 'white' }}>Notas:</b> {sb.notes}</> : null}</div>
    </div>
  )
}

function NewElement({ onSave, busy }: { onSave: (item: Record<string, unknown>) => Promise<boolean>; busy: boolean }) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ name: '', style_key: '', media_url: '', preview_url: '', tags: '', credits: '', note: '' })
  if (!open) return <button onClick={() => setOpen(true)} style={{ ...btn(ORANGE), borderStyle: 'dashed', marginBottom: 12 }}>+ Novo elemento visual</button>
  const save = async () => {
    const ok = await onSave({ kind: 'element', name: f.name, style_key: f.style_key || null, media_url: f.media_url.trim() || null, preview_url: f.preview_url.trim() || null, tags: f.tags.split(',').map(t => t.trim()).filter(Boolean), credits: f.credits.replace(',', '.') || 0, data: f.note ? { note: f.note } : {} })
    if (ok) { setF({ name: '', style_key: '', media_url: '', preview_url: '', tags: '', credits: '', note: '' }); setOpen(false) }
  }
  return (
    <div style={{ display: 'grid', gap: 8, padding: 12, borderRadius: 12, border: `1px solid ${BORDER}`, marginBottom: 12 }}>
      <div className="ow-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} maxLength={120} placeholder="Nome (ex.: Ícone xícara — traço)" style={field} />
        <select aria-label="Estilo" value={f.style_key} onChange={e => setF({ ...f, style_key: e.target.value })} style={field}><option value="">Qualquer estilo</option>{(Object.keys(STYLES) as StyleKey[]).map(k => <option key={k} value={k}>{STYLES[k]}</option>)}</select>
        <input value={f.media_url} onChange={e => setF({ ...f, media_url: e.target.value })} placeholder="Link do arquivo (https://…)" style={field} />
        <input value={f.preview_url} onChange={e => setF({ ...f, preview_url: e.target.value })} placeholder="Link da prévia (imagem, opcional)" style={field} />
        <input value={f.tags} onChange={e => setF({ ...f, tags: e.target.value })} placeholder="Etiquetas (vírgula): ícone, café" style={field} />
        <input value={f.credits} onChange={e => setF({ ...f, credits: e.target.value })} inputMode="decimal" placeholder="Créditos gastos" style={field} />
      </div>
      <input value={f.note} onChange={e => setF({ ...f, note: e.target.value })} maxLength={300} placeholder="Nota (como foi feito, quando usar)" style={field} />
      <div style={{ display: 'flex', gap: 8 }}>
        <button disabled={busy || f.name.trim().length < 2} onClick={() => void save()} style={btn(ORANGE, true)}>Salvar elemento</button>
        <button onClick={() => setOpen(false)} style={btn(MUTED)}>Cancelar</button>
      </div>
    </div>
  )
}
