// Motor do vídeo do produto no pedido (dono, 11/12 (20)): onde o pedido está (ficha → fotos-base → tomadas → montagem →
// nota visual → entregue ou segura), quanto já gastou, e o botão que AUTORIZA o gasto (sem ele, nada vai ao Higgsfield).
// Dados e autorização: função showcase-produce.
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { ENGINE_RULES, STAGE_PT, type EngineState } from '../../../lib/showcaseEngine'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.08)'
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const usd = (x: number) => `US$ ${x.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const JOB_PT: Record<string, string> = { fila: 'na fila', enviado: 'gerando', pronto: 'conferindo', aprovado: 'aprovado', reprovado: 'reprovado' }

export default function EnginePanel({ requestId }: { requestId: string }) {
  const { session } = useAuth()
  const [eng, setEng] = useState<EngineState | null | undefined>(undefined)
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const call = useCallback(async (action: string) => {
    if (!session) return
    const r = await fetch(`${SUPABASE_URL}/functions/v1/showcase-produce`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action, request_id: requestId }) }).catch(() => null)
    const d = await r?.json().catch(() => ({})) as { engine?: EngineState | null; spend_ok?: boolean; error?: string } | undefined
    if (!r?.ok) { setError(String(d?.error ?? 'Não consegui falar com o motor.')); return }
    setError('')
    if (d && 'engine' in d) setEng(d.engine ?? null)
    if (typeof d?.spend_ok === 'boolean') setOk(d.spend_ok)
  }, [session, requestId])
  useEffect(() => { call('get') }, [call])
  const toggle = async () => { setBusy(true); await call(ok ? 'revoke' : 'authorize'); setBusy(false) }

  if (eng === undefined && !error) return null
  const color = eng?.stage === 'segura' ? '#f87171' : eng?.stage === 'entregue' ? '#4ade80' : ORANGE
  return (
    <section aria-labelledby={`eng-${requestId}`} style={{ padding: 14, borderRadius: 12, border: `1px solid ${BORDER}`, marginBottom: 16, display: 'grid', gap: 8 }}>
      <h3 id={`eng-${requestId}`} style={{ fontSize: 12, fontWeight: 800, color: 'white', margin: 0 }}>🎬 Motor do vídeo do produto</h3>
      {error && <div role="alert" style={{ color: '#f87171', fontSize: 12.5 }}>{error}</div>}
      {eng === null ? <div style={{ fontSize: 12.5, color: MUTED }}>O motor ainda não montou a ficha deste pedido.</div> : eng && <>
        <div style={{ fontSize: 13, fontWeight: 800, color }}>{STAGE_PT[eng.stage]}</div>
        {eng.hold && <div style={{ fontSize: 12.5, color: '#fca5a5' }}>Motivo: {eng.hold}</div>}
        <div style={{ fontSize: 12.5, color: MUTED }}>Gasto {usd(eng.spentUsd)} de {usd(eng.estimateUsd)} estimados · teto {usd(ENGINE_RULES.videoCapUsd)}{eng.plan ? ` · ${eng.plan.shots.length} planos · ${eng.plan.brief.concept}` : ''}</div>
        {eng.jobs.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {eng.jobs.map(j => <span key={j.id} title={j.issues.join('; ')} style={{ fontSize: 11.5, padding: '3px 8px', borderRadius: 99, border: `1px solid ${BORDER}`, color: j.status === 'aprovado' ? '#4ade80' : j.status === 'reprovado' ? '#f87171' : MUTED }}>
            {j.kind === 'still' ? `foto ${j.base.replace('_', ' ')}` : `plano ${j.shot}`} · {JOB_PT[j.status]}{j.attempts > 1 ? ' (refeito)' : ''}
          </span>)}
        </div>}
        {!['entregue', 'segura'].includes(eng.stage) && <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button disabled={busy} onClick={toggle} style={{ padding: '8px 13px', borderRadius: 9, border: `1px solid ${ok ? BORDER : ORANGE}`, background: ok ? 'transparent' : ORANGE, color: ok ? 'white' : '#0E0B0A', fontWeight: 800, cursor: 'pointer', fontSize: 12.5 }}>
            {ok ? 'Pausar o gasto' : `Autorizar produção (até ${usd(ENGINE_RULES.videoCapUsd)})`}
          </button>
          <span style={{ fontSize: 11.5, color: MUTED }}>{ok ? 'Autorizado: o motor envia ao Higgsfield, 2 de cada vez, dentro do teto.' : 'Sem autorização, nada é enviado ao Higgsfield.'}</span>
        </div>}
      </>}
    </section>
  )
}
