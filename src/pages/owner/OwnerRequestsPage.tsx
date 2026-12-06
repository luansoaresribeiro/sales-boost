// Pedidos de apresentação (dono, 06/12): a fila que o dono aprova. Nada é produzido sozinho: o dono aprova, marca "em
// produção" quando o vídeo começa (fora da plataforma, com a aprovação de gasto dele) e entrega colando o link do vídeo.
// O cliente vê tudo em "Minha apresentação". Função: presentation-request (list / set_status / deliver).
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { ALL_FIELDS, type Answers, canTransition, type RequestStatus, REQUEST_STATUSES, STATUS_LABEL } from '../../lib/presentationForm'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string

interface Row {
  id: string; company_id: string; status: RequestStatus; answers: Answers; video_url: string | null; owner_note: string | null
  created_at: string; updated_at: string; companies: { business_name: string | null; contact_email: string | null } | null
}
const COLOR: Record<RequestStatus, string> = { submitted: '#FBBF24', approved: '#60A5FA', in_production: '#A78BFA', delivered: '#4ade80', declined: '#f87171' }
const fmt = (s: string) => new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const label = (f: (typeof ALL_FIELDS)[number], v: Answers[string]) => (v === true ? 'Sim' : f.options ? ([] as string[]).concat(v as string | string[]).map(x => f.options!.find(o => o.value === x)?.label.pt ?? x).join(' · ') : Array.isArray(v) ? v.join('\n') : String(v))

export default function OwnerRequestsPage() {
  const { session } = useAuth()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [filter, setFilter] = useState<RequestStatus | 'all'>('all')
  const [open, setOpen] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [video, setVideo] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const call = useCallback(async (body: Record<string, unknown>) => {
    if (!session) return null
    const r = await fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    const d = await r?.json().catch(() => ({})) as { error?: string; requests?: Row[] } | undefined
    if (!r?.ok) { setMsg(d?.error ?? 'Não consegui falar com o servidor.'); return null }
    setMsg(''); return d
  }, [session])
  const load = useCallback(async () => { const d = await call({ action: 'list' }); if (d) setRows(d.requests ?? []) }, [call])
  useEffect(() => { void load() }, [load])

  const act = async (r: Row, to: RequestStatus) => {
    setBusy(true)
    const d = to === 'delivered' ? await call({ action: 'deliver', id: r.id, video_url: video.trim(), note }) : await call({ action: 'set_status', id: r.id, status: to, note })
    setBusy(false)
    if (d) { setNote(''); setVideo(''); await load() }
  }

  const list = (rows ?? []).filter(r => filter === 'all' || r.status === filter)
  const count = (s: RequestStatus) => (rows ?? []).filter(r => r.status === s).length
  const btn = (txt: string, onClick: () => void, color = ORANGE, disabled = false) => (
    <button onClick={onClick} disabled={busy || disabled} style={{ padding: '9px 14px', borderRadius: 9, border: `1px solid ${color}`, background: 'transparent', color, fontWeight: 800, fontSize: 12.5, cursor: busy || disabled ? 'default' : 'pointer', opacity: disabled ? 0.4 : 1 }}>{txt}</button>
  )

  return (
    <div style={{ padding: '28px 24px', maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ fontFamily: D, fontSize: '1.7rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', marginBottom: 4 }}>Pedidos de apresentação</h1>
      <p style={{ color: MUTED, fontSize: 13.5, marginBottom: 18 }}>Cada pedido grátis espera a sua decisão. Produzir um vídeo gasta crédito (Higgsfield): aprove só o que vai produzir.</p>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
        {(['all', ...REQUEST_STATUSES] as const).map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{ padding: '6px 12px', borderRadius: 99, fontSize: 12, fontWeight: 700, cursor: 'pointer', border: `1px solid ${filter === s ? ORANGE : BORDER}`, background: filter === s ? 'rgba(255,109,41,0.1)' : 'transparent', color: filter === s ? ORANGE : MUTED }}>
            {s === 'all' ? `Todos (${rows?.length ?? 0})` : `${STATUS_LABEL[s].pt.split(' —')[0]} (${count(s)})`}
          </button>
        ))}
      </div>
      {msg && <div role="alert" style={{ color: '#f87171', fontSize: 13, marginBottom: 12 }}>{msg}</div>}
      {!rows ? <div style={{ color: MUTED, fontSize: 13 }}>Carregando…</div> : list.length === 0 ? <div style={{ color: MUTED, fontSize: 13 }}>Nenhum pedido aqui.</div> : list.map(r => {
        const isOpen = open === r.id
        return (
          <div key={r.id} style={{ background: CARD, border: `1px solid ${isOpen ? 'rgba(255,109,41,0.35)' : BORDER}`, borderRadius: 14, marginBottom: 10 }}>
            <button onClick={() => { setOpen(isOpen ? null : r.id); setNote(r.owner_note ?? ''); setVideo(r.video_url ?? '') }} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 18px', background: 'transparent', border: 'none', color: 'white', cursor: 'pointer', textAlign: 'left', flexWrap: 'wrap' }}>
              <span>
                <span style={{ fontWeight: 800 }}>{String(r.answers.business_name ?? r.companies?.business_name ?? '—')}</span>
                <span style={{ color: MUTED, fontSize: 12.5 }}> · {String(r.answers.segment ?? '')} · {r.companies?.contact_email ?? ''}</span>
              </span>
              <span style={{ fontSize: 12, color: MUTED }}>
                <span style={{ color: COLOR[r.status], fontWeight: 800 }}>● {STATUS_LABEL[r.status].pt.split(' —')[0]}</span> · {fmt(r.created_at)}
              </span>
            </button>
            {isOpen && (
              <div style={{ padding: '0 18px 18px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '4px 24px' }}>
                  {ALL_FIELDS.filter(f => r.answers[f.key] !== undefined).map(f => (
                    <div key={f.key} style={{ padding: '8px 0', borderTop: `1px solid ${BORDER}` }}>
                      <div style={{ fontSize: 11, color: MUTED }}>{f.label.pt}</div>
                      {f.type === 'image' || f.type === 'images'
                        ? <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>{([] as string[]).concat(r.answers[f.key] as string | string[]).map(u => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="" style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 7 }} /></a>)}</div>
                        : <div style={{ fontSize: 13, color: 'white', whiteSpace: 'pre-wrap' }}>{label(f, r.answers[f.key])}</div>}
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 14, display: 'grid', gap: 8 }}>
                  <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={600} rows={2} placeholder="Mensagem para o cliente (aparece no painel dele; opcional)" style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: 8, color: 'white', padding: 10, fontSize: 13 }} />
                  {canTransition(r.status, 'delivered') && <input value={video} onChange={e => setVideo(e.target.value)} placeholder="Link do vídeo pronto (https://…)" style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: 8, color: 'white', padding: 10, fontSize: 13 }} />}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {canTransition(r.status, 'approved') && btn('Aprovar', () => act(r, 'approved'), '#60A5FA')}
                    {canTransition(r.status, 'in_production') && btn('Marcar em produção', () => act(r, 'in_production'), '#A78BFA')}
                    {canTransition(r.status, 'delivered') && btn('Entregar vídeo', () => act(r, 'delivered'), '#4ade80', !/^https:\/\//.test(video.trim()))}
                    {canTransition(r.status, 'declined') && btn('Recusar', () => { if (confirm('Recusar este pedido? O cliente verá a sua mensagem.')) void act(r, 'declined') }, '#f87171')}
                  </div>
                  {r.video_url && <a href={r.video_url} target="_blank" rel="noreferrer" style={{ color: ORANGE, fontSize: 13 }}>Ver vídeo entregue</a>}
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
