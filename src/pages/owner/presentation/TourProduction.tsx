// Produção dos tours virtuais no painel do dono (dono, 08/12 (3)). Mostra cada tour com o roteiro travado, as partes
// (passou de 1 min → partes de até ~50 s), cada cena com a situação no Higgsfield, o gasto contra o teto e o vídeo de cada
// parte quando o estúdio termina. "Produzir" só cria as partes; o motor (rotina de 5 em 5 min que já existe) envia e monta.
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../../contexts/AuthContext'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string

interface ClipView { scene: number; status: string; attempts: number; error: string | null; seconds: number }
interface PartView { part: number; label: string; state: 'fila' | 'gerando' | 'montando' | 'pronta' | 'falhou'; error: string | null; video_url: string | null; clips: ClipView[]; spent: number }
interface SceneView { position: number; part: number; kind: string; room_id: string; to_room_id: string | null; seconds: number }
interface TourView {
  id: string; company: string; status: string; state: string; is_test: boolean; budget_usd: number | null; overview: { name?: string }
  scenes: SceneView[]; rooms: { id: string; name: string }[]; parts: PartView[]; seconds: number; estimate_usd: number; spent_usd: number
}
const STATE: Record<string, [string, string]> = {
  ready: ['Roteiro pronto · sem pagamento', MUTED], paid: ['Pago · pronto para produzir', ORANGE], producing: ['Produzindo', '#A78BFA'],
  attention: ['Cena falhou — decida', '#f87171'], review: ['Pronto para revisar', '#4ade80'], delivered: ['Entregue', MUTED],
}
const PART: Record<PartView['state'], [string, string]> = { fila: ['na fila', MUTED], gerando: ['gerando', '#A78BFA'], montando: ['montando o vídeo', '#A78BFA'], pronta: ['pronta', '#4ade80'], falhou: ['parou', '#f87171'] }
const CLIP: Record<string, [string, string]> = { completed: ['✓', '#4ade80'], processing: ['…', '#A78BFA'], failed: ['✕', '#f87171'] }

export default function TourProduction() {
  const { session } = useAuth()
  const [list, setList] = useState<TourView[] | null>(null)
  const [engine, setEngine] = useState(true)
  const [msg, setMsg] = useState<string | null>(null)
  const [budget, setBudget] = useState<Record<string, string>>({})
  const call = useCallback(async (body: Record<string, unknown>) => {
    const r = await fetch(`${SUPABASE_URL}/functions/v1/tour-produce`, { method: 'POST', headers: { Authorization: `Bearer ${session?.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return r.json().catch(() => ({ ok: false, error: 'Sem resposta.' })) as Promise<Record<string, unknown> & { ok: boolean; error?: string }>
  }, [session?.access_token])
  const load = useCallback(async () => {
    const d = await call({ action: 'list' })
    if (d.ok) { setList(d.projects as TourView[]); setEngine(d.engine_ready !== false) } else setMsg(d.error ?? 'Não consegui carregar os tours.')
  }, [call])
  useEffect(() => { if (!session) return; void load(); const t = window.setInterval(() => { void load() }, 60_000); return () => window.clearInterval(t) }, [session, load])

  const produce = async (t: TourView) => {
    const b = Number((budget[t.id] ?? '').replace(',', '.')) || Math.ceil(t.estimate_usd * 1.5)
    const test = t.status === 'ready'
    if (!window.confirm(`${test ? 'PRODUÇÃO DE TESTE (sem pagamento). ' : ''}Gerar ${t.parts.length || Math.max(1, ...t.scenes.map(s => s.part))} parte(s), ${t.scenes.length} cenas, ~${t.seconds} s.\nEstimativa: US$ ${t.estimate_usd.toFixed(2)} · teto: US$ ${b.toFixed(2)}.\nO gasto no Higgsfield começa em até 5 minutos. Seguir?`)) return
    setMsg(null)
    const d = await call({ action: 'produce', project_id: t.id, budget_usd: b, test })
    setMsg(d.ok ? 'Enviado para produção. As cenas começam em até 5 minutos.' : d.error ?? 'Falhou.')
    await load()
  }
  const redo = async (t: TourView, part: number, scene: number) => {
    if (!window.confirm(`Refazer só a cena ${scene}? As outras continuam como estão.`)) return
    const d = await call({ action: 'redo', project_id: t.id, part, scene })
    setMsg(d.ok ? `Cena ${scene} reaberta. Volta a gerar em até 5 minutos.` : d.error ?? 'Falhou.')
    await load()
  }
  const roomName = (t: TourView, id: string | null) => t.rooms.find(r => r.id === id)?.name ?? '?'

  if (!list) return null
  return (
    <section style={{ marginTop: 22 }}>
      <h2 style={{ fontSize: 13, fontWeight: 800, color: 'white', margin: '0 0 8px' }}>🏠 Tours virtuais</h2>
      {!engine && <div style={{ color: '#f87171', fontSize: 13, marginBottom: 8 }}>O motor de vídeo está sem a chave do Higgsfield.</div>}
      {msg && <div role="status" style={{ color: '#FBBF24', fontSize: 13, marginBottom: 8 }}>{msg}</div>}
      {list.length === 0 ? <div style={{ color: MUTED, fontSize: 13 }}>Nenhum tour com roteiro pronto.</div> : list.map(t => {
        const st = STATE[t.state] ?? STATE[t.status] ?? [t.status, MUTED]
        const scenesOf = (part: number) => t.scenes.filter(s => s.part === part)
        const nParts = Math.max(1, ...t.scenes.map(s => s.part))
        return (
          <div key={t.id} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, padding: '13px 15px', marginBottom: 10, color: 'white' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '4px 12px', flexWrap: 'wrap', alignItems: 'baseline' }}>
              <span style={{ fontWeight: 800, fontSize: 14.5 }}>{t.company} · {t.overview?.name ?? 'Tour'}{t.is_test ? <span style={{ color: '#FBBF24', fontSize: 12 }}> · teste</span> : null}</span>
              <span style={{ fontSize: 12.5, fontWeight: 800, color: st[1] }}>{st[0]}</span>
            </div>
            <div style={{ fontSize: 12.5, color: MUTED, marginTop: 6 }}>
              {t.scenes.length} cenas · ~{t.seconds} s · {nParts} parte{nParts > 1 ? 's' : ''} · estimativa US$ {t.estimate_usd.toFixed(2)}
              {t.budget_usd ? ` · gasto US$ ${t.spent_usd.toFixed(2)} de US$ ${Number(t.budget_usd).toFixed(2)}` : ''}
            </div>
            {(t.status === 'ready' || t.status === 'paid') && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }}>
                <label style={{ fontSize: 12.5, color: MUTED }}>Teto US$ <input inputMode="decimal" aria-label="Teto em dólares" value={budget[t.id] ?? String(Math.ceil(t.estimate_usd * 1.5))} onChange={e => setBudget(b => ({ ...b, [t.id]: e.target.value }))} style={{ width: 70, padding: '6px 8px', borderRadius: 7, border: `1px solid ${BORDER}`, background: '#0B0704', color: 'white' }} /></label>
                <button onClick={() => produce(t)} disabled={!engine} style={{ padding: '8px 14px', borderRadius: 9, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, cursor: 'pointer' }}>{t.status === 'ready' ? '🎬 Produzir (teste)' : '🎬 Produzir'}</button>
              </div>
            )}
            {(t.parts.length ? t.parts : Array.from({ length: nParts }, () => null as PartView | null)).map((p, i) => {
              const part = p?.part ?? i + 1
              return (
                <div key={part} style={{ borderTop: `1px solid ${BORDER}`, marginTop: 10, paddingTop: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12.5, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700 }}>{p?.label ?? (nParts > 1 ? `Parte ${part}` : 'Tour')}</span>
                    {p && <span style={{ color: PART[p.state][1], fontWeight: 800 }}>{PART[p.state][0]}{p.spent ? ` · US$ ${p.spent.toFixed(2)}` : ''}</span>}
                  </div>
                  {p?.error && <div style={{ color: '#f87171', fontSize: 12, marginTop: 4 }}>{p.error}</div>}
                  <ol style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12, color: MUTED, lineHeight: 1.7 }}>
                    {scenesOf(part).map(s => {
                      const c = p?.clips.find(x => x.scene === s.position)
                      const mark = c ? CLIP[c.status] ?? [c.status, MUTED] : null
                      return (
                        <li key={s.position} value={s.position}>
                          {s.kind === 'ambiente' ? roomName(t, s.room_id) : `caminha ${roomName(t, s.room_id)} → ${roomName(t, s.to_room_id)}`} · {s.seconds} s
                          {mark && <span style={{ color: mark[1], fontWeight: 800 }}> {mark[0]}</span>}
                          {c?.error && <span style={{ color: '#f87171' }}> ({c.error.slice(0, 80)})</span>}
                          {c?.status === 'failed' && <button onClick={() => redo(t, part, s.position)} style={{ marginLeft: 8, background: 'none', border: `1px solid ${ORANGE}`, color: ORANGE, borderRadius: 6, fontSize: 11.5, padding: '1px 7px', cursor: 'pointer' }}>Refazer cena</button>}
                        </li>
                      )
                    })}
                  </ol>
                  {p?.video_url && <video src={p.video_url} controls playsInline preload="metadata" style={{ width: '100%', maxWidth: 260, borderRadius: 8, marginTop: 8, display: 'block' }} />}
                </div>
              )
            })}
          </div>
        )
      })}
    </section>
  )
}
