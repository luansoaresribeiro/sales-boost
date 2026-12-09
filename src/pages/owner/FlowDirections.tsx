// Direções visuais no Fluxo (dono, 09/12 (7)): as direções que servem a esta família, com a linguagem de cada uma e as 5
// vagas de referência (clima, composição, câmera, cor e luz, motion). O agente propõe os links; o dono aprova ou descarta.
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { DIRECTIONS, type DirectionRef, type FamilyKey, REF_LABEL, REF_TYPES, type RefStatus } from '../../lib/visualDirections'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const small = (c: string): React.CSSProperties => ({ padding: '3px 8px', borderRadius: 7, border: `1px solid ${c}`, background: 'transparent', color: c, fontWeight: 800, fontSize: 11, cursor: 'pointer' })
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }

export default function FlowDirections({ family }: { family: FamilyKey }) {
  const { session } = useAuth()
  const [refs, setRefs] = useState<DirectionRef[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const call = useCallback(async (body: Record<string, unknown>) => {
    if (!session) return null
    const r = await fetch(`${SUPABASE_URL}/functions/v1/direction-refs`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    const d = await r?.json().catch(() => ({})) as Record<string, unknown> | undefined
    if (!r?.ok) { setError(String(d?.error ?? 'Não consegui carregar as referências.')); return null }
    setError(''); return d ?? {}
  }, [session])
  const reload = useCallback(async () => { const d = await call({ action: 'list' }); if (d) setRefs((d.refs ?? []) as DirectionRef[]) }, [call])
  useEffect(() => { void reload() }, [reload])
  const decide = async (id: string, to: RefStatus) => { setBusy(true); if (await call({ action: 'decide', id, to })) await reload(); setBusy(false) }

  const list = DIRECTIONS.filter(x => x.families.includes(family))
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ color: MUTED, fontSize: 12.5 }}>O sistema escolhe a direção de cada vídeo e justifica; o cliente não vê. As referências são inspiração (nunca cópia): o agente propõe, você aprova.</div>
      {error && <div role="alert" style={{ color: '#f87171', fontSize: 13 }}>{error}</div>}
      {list.map(x => {
        const mine = (refs ?? []).filter(r => r.direction === x.key && r.status !== 'descartado')
        const approved = mine.filter(r => r.status === 'aprovado').length
        const pending = mine.filter(r => r.status === 'proposto').length
        const isOpen = open === x.key
        return (
          <div key={x.key} style={{ background: CARD, border: `1px solid ${pending ? 'rgba(255,109,41,0.35)' : BORDER}`, borderRadius: 12 }}>
            <button onClick={() => setOpen(isOpen ? null : x.key)} aria-expanded={isOpen} style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 0, color: 'white', padding: '11px 14px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <span><b style={{ fontSize: 14 }}>{x.name}</b> <span style={{ color: MUTED, fontSize: 12.5 }}>· {x.feel}</span></span>
              <span style={{ fontSize: 12, color: pending ? ORANGE : MUTED, fontWeight: 800 }}>{approved}/{REF_TYPES.length} referências{pending ? ` · ${pending} esperando você` : ''}</span>
            </button>
            {isOpen && (
              <div style={{ padding: '0 14px 12px', display: 'grid', gap: 10 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: '4px 14px', fontSize: 12.5, lineHeight: 1.5 }}>
                  {([['Câmera', x.camera], ['Luz', x.light], ['Cor', x.color], ['Composição', x.composition], ['Ritmo', x.pacing], ['Motion', x.motion], ['Som', x.sound]] as const).map(([k, v]) => <div key={k}><b style={{ color: 'white' }}>{k}:</b> <span style={{ color: MUTED }}>{v}</span></div>)}
                </div>
                <div style={{ display: 'grid', gap: 6 }}>
                  {REF_TYPES.map(t => {
                    const rs = mine.filter(r => r.ref_type === t)
                    return (
                      <div key={t} style={{ border: `1px dashed ${BORDER}`, borderRadius: 9, padding: '7px 10px', fontSize: 12.5 }}>
                        <b>{REF_LABEL[t]}</b>
                        {rs.length === 0 ? <span style={{ color: MUTED }}> · aguardando o agente propor</span> : rs.map(r => (
                          <div key={r.id} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 }}>
                            <span style={{ color: r.status === 'aprovado' ? '#4ade80' : ORANGE, fontWeight: 800 }}>{r.status === 'aprovado' ? '✓' : '•'}</span>
                            <a href={r.url} target="_blank" rel="noreferrer" style={{ color: 'white' }}>{host(r.url)}</a>
                            {r.note && <span style={{ color: MUTED }}>— {r.note}</span>}
                            {r.status === 'proposto'
                              ? <><button disabled={busy} onClick={() => void decide(r.id, 'aprovado')} style={{ ...small('#4ade80'), background: '#4ade80', color: '#000' }}>Aprovar</button><button disabled={busy} onClick={() => void decide(r.id, 'descartado')} style={small(MUTED)}>Descartar</button></>
                              : <button disabled={busy} onClick={() => void decide(r.id, 'proposto')} style={small(MUTED)}>desfazer</button>}
                          </div>
                        ))}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
