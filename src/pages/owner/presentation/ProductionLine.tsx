// Linha de produção de um vídeo (dono, 07/12): em que passo o vídeo está (storyboard → sua aprovação → produção → controle
// de qualidade → aprovação final) e cada pedido feito ao Higgsfield (Higgsedit, imagem, vídeo, Katana) ou ao Claude, com
// créditos, resultado e refações. Fica na ficha do cliente. O cliente só vê o passo (os robozinhos seguem o passo real).
import { useState } from 'react'
import { FINAL_TOOLS, resultUrlOk, creditsOf, JOB_STATUS, JOB_TOOLS, type JobStatus, MAX_RETRIES, nextStep, PROD_STEPS, type ProdStep, scenesOverRetry, STEP_INFO, stepAllowed } from '../../../lib/motionProduction'
import { PACKAGES, revisionState } from '../../../lib/presentationFlow'
import { beatPlan, videoType } from '../../../lib/videoTypes'
import type { Job, PresentationData, Req } from './data'
import StoryboardView from './StoryboardView'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.08)'
const ST_COLOR: Record<JobStatus, string> = { running: '#60A5FA', ok: '#4ade80', failed: '#f87171', redo: '#FBBF24' }
const field: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: 8, color: 'white', padding: 9, fontSize: 13, fontFamily: 'inherit', minWidth: 0 }
const fmt = (s: string) => new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export default function ProductionLine({ r, data }: { r: Req; data: PresentationData }) {
  const jobs = data.jobs.filter(j => j.request_id === r.id)
  const cur = r.production_step
  const editable = stepAllowed(r.status)
  const revOpen = revisionState(r) === 'open'
  const next = nextStep(cur)
  const curIdx = cur ? PROD_STEPS.indexOf(cur) : -1
  const over = scenesOverRetry(jobs)
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<boolean>) => { setBusy(true); const ok = await fn(); setBusy(false); return ok }
  return (
    <div style={{ padding: 14, borderRadius: 12, border: `1px solid rgba(255,109,41,0.35)`, background: 'rgba(255,109,41,0.04)', marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        <span style={{ fontSize: 13, fontWeight: 800, color: 'white' }}>🎬 Linha de produção</span>
        <span style={{ fontSize: 12, color: MUTED }}>{creditsOf(jobs)} créditos · {jobs.length} {jobs.length === 1 ? 'pedido' : 'pedidos'}</span>
      </div>

      {/* Tipo de vídeo + roteiro-base (07/12 (2)): o ponto de partida do Diretor Criativo, cena a cena, com os segundos. */}
      {(() => { const t = videoType(r.answers.video_type); if (!t) return <div style={{ fontSize: 12.5, color: '#FBBF24', marginBottom: 10 }}>Tipo de vídeo ainda não escolhido no briefing.</div>
        const secs = r.package ? PACKAGES[r.package].seconds : Number(r.answers.duration) || 60
        return (
          <details style={{ marginBottom: 10 }}>
            <summary style={{ fontSize: 12.5, color: 'white', cursor: 'pointer' }}><b>{t.name.pt}</b> · {secs} s · roteiro-base · estilos sugeridos: {t.styles.join(', ')}</summary>
            <ol style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 12.5, color: MUTED }}>
              {beatPlan(t.key, secs).map(x => <li key={x.from} style={{ marginBottom: 3 }}><span style={{ color: 'white', fontWeight: 700 }}>{x.from}–{x.to} s · {x.title.pt}</span> — {x.what.pt}</li>)}
            </ol>
          </details>) })()}

      {/* Passos: no computador em linha, no celular em lista (o CSS do painel quebra a linha). */}
      <ol className="ow-steps" style={{ listStyle: 'none', padding: 0, margin: '0 0 12px', display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6 }}>
        {PROD_STEPS.map((s, i) => {
          const done = r.status === 'delivered' || i < curIdx, now = i === curIdx && r.status !== 'delivered'
          const c = now ? ORANGE : done ? '#4ade80' : MUTED
          return (
            <li key={s} title={STEP_INFO[s].hint} style={{ padding: '8px 8px', borderRadius: 9, border: `1px solid ${now ? ORANGE : BORDER}`, background: now ? 'rgba(255,109,41,0.12)' : 'transparent', minWidth: 0 }}>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: c }}>{done ? '✓ ' : now ? '● ' : ''}{STEP_INFO[s].label}</div>
              <div style={{ fontSize: 10.5, color: MUTED, marginTop: 2 }}>{STEP_INFO[s].who}</div>
            </li>)
        })}
      </ol>

      {r.status === 'delivered' ? <div style={{ fontSize: 12.5, color: revOpen ? '#FBBF24' : '#4ade80', marginBottom: 10 }}>{revOpen ? 'Revisão em andamento: registre os pedidos ao Higgsfield e use "Usar como vídeo final" no resultado.' : 'Vídeo entregue.'}</div> : !editable ? (
        <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 10 }}>A linha de produção abre quando o cliente pagar.</div>
      ) : (
        <div style={{ marginBottom: 12 }}>
          {cur && <div style={{ fontSize: 12.5, color: 'white', marginBottom: 8 }}><b>Agora:</b> {STEP_INFO[cur].who} — {STEP_INFO[cur].hint}.</div>}
          {!cur && <div style={{ fontSize: 12.5, color: 'white', marginBottom: 8 }}>Ainda não começou. Comece pelo storyboard (o cliente vê o Diretor Criativo trabalhando).</div>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {next && (
              <button disabled={busy} onClick={() => run(() => cur === 'storyboard_review' && r.storyboard ? data.reviewStoryboard(r.id, 'approve') : data.setStep(r.id, next))} style={{ padding: '9px 13px', borderRadius: 9, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
                {cur === 'storyboard_review' ? '✓ Aprovar storyboard e produzir' : !cur ? 'Começar: storyboard' : `Avançar: ${STEP_INFO[next].label}`}
              </button>)}
            {cur === 'storyboard_review' && <button disabled={busy} onClick={() => { if (!r.storyboard) { void run(() => data.setStep(r.id, 'storyboard')); return } const note = prompt('O que ajustar no storyboard?') ?? ''; if (note.trim().length >= 3) void run(() => data.reviewStoryboard(r.id, 'changes', note)) }} style={{ padding: '9px 13px', borderRadius: 9, border: `1px solid ${BORDER}`, background: 'transparent', color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Pedir ajuste no storyboard</button>}
            {cur === 'final_review' && <span style={{ fontSize: 12.5, color: '#4ade80' }}>Envie o arquivo final em "Ações", logo abaixo, assista e clique em "Aprovar e entregar".</span>}
            {cur && (
              <select aria-label="Voltar para um passo" value="" disabled={busy} onChange={e => { const v = e.target.value as ProdStep; if (v) void run(() => data.setStep(r.id, v)) }} style={{ ...field, width: 'auto', padding: '8px 9px' }}>
                <option value="">Voltar para…</option>
                {PROD_STEPS.filter(s => s !== cur).map(s => <option key={s} value={s}>{STEP_INFO[s].label}</option>)}
              </select>)}
          </div>
        </div>
      )}

      {/* Storyboard do pedido (dono, 07/12): vive aqui, na Produção; aprovar leva o pedido para "Produção". */}
      {r.storyboard && (
        <details open={cur === 'storyboard_review'} style={{ marginBottom: 12, padding: 12, borderRadius: 10, border: `1px solid ${r.storyboard_status === 'proposed' ? ORANGE : BORDER}` }}>
          <summary style={{ fontSize: 13, fontWeight: 800, color: 'white', cursor: 'pointer' }}>🗒 Storyboard <span style={{ fontWeight: 700, color: r.storyboard_status === 'approved' ? '#4ade80' : r.storyboard_status === 'changes' ? '#FBBF24' : ORANGE }}>· {r.storyboard_status === 'approved' ? 'aprovado' : r.storyboard_status === 'changes' ? 'ajuste pedido' : 'esperando você'}</span></summary>
          {r.storyboard_status === 'changes' && r.storyboard_note && <div style={{ fontSize: 12.5, color: '#FBBF24', marginTop: 8 }}>Ajuste pedido: {r.storyboard_note}</div>}
          <StoryboardView sb={r.storyboard} />
        </details>)}
      {!r.storyboard && (cur === 'storyboard' || cur === 'storyboard_review') && <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 10 }}>O storyboard aparece aqui assim que o Diretor Criativo terminar.</div>}

      {/* Fila do agente (dono, 07/12): aprovar o storyboard já põe o vídeo para produzir no Higgsfield. */}
      {r.agent_status && (() => { const A = { queued: ['🤖 Na fila do agente', '#60A5FA'], running: ['🤖 Agente produzindo no Higgsfield…', '#A78BFA'], blocked: ['⛔ Agente parou', '#f87171'], done: ['✅ Agente terminou: vídeo pronto para você assistir', '#4ade80'] }[r.agent_status]; return (
        <div role="status" style={{ padding: '9px 12px', borderRadius: 10, border: `1px solid ${A[1]}`, color: A[1], fontSize: 12.5, fontWeight: 700, marginBottom: 12 }}>
          {A[0]}{r.agent_updated_at ? ` · ${fmt(r.agent_updated_at)}` : ''}{r.agent_note ? <div style={{ color: 'white', fontWeight: 500, marginTop: 4 }}>{r.agent_note}</div> : null}
        </div>) })()}

      {over.length > 0 && <div role="alert" style={{ fontSize: 12.5, color: '#FBBF24', marginBottom: 10 }}>⚠ Passou de {MAX_RETRIES} refações: {over.join(', ')}. Decida antes de gastar mais.</div>}

      <div style={{ fontSize: 12, fontWeight: 800, color: 'white', margin: '4px 0 6px' }}>Pedidos ao Higgsfield</div>
      {jobs.length === 0 ? <div style={{ fontSize: 12.5, color: MUTED }}>Nenhum pedido ainda. Cada geração ou montagem fica registrada aqui, com o crédito gasto.</div> : jobs.map(j => <JobRow key={j.id} j={j} busy={busy} onStatus={st => void run(() => data.updateJob(j.id, { status: st }))}
        onFinal={(editable || revOpen) && j.url && FINAL_TOOLS.includes(j.tool) && resultUrlOk(j.url) ? () => { if (confirm('Usar este resultado como o vídeo final? O sistema copia o arquivo do Higgsfield para o cofre; depois é só assistir e aprovar.')) void run(() => data.pickJobAsFinal(r.id, j.id, j.url!)) } : undefined} />)}

      {/* Pedidos ao Higgsfield são registrados pela produção (agente); aqui o dono acompanha, muda a situação e escolhe o vídeo final. */}
    </div>
  )
}

function JobRow({ j, busy, onStatus, onFinal }: { j: Job; busy: boolean; onStatus: (s: JobStatus) => void; onFinal?: () => void }) {
  return (
    <div style={{ padding: '8px 0', borderTop: `1px solid ${BORDER}`, fontSize: 12.5 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ color: 'white', fontWeight: 700 }}>{j.is_final && <span style={{ color: '#4ade80' }}>🎬 vídeo final · </span>}{JOB_TOOLS[j.tool]}{j.scene ? ` · ${j.scene}` : ''}</span>
        <span style={{ color: MUTED }}>{j.credits} cr · {fmt(j.created_at)}</span>
      </div>
      <div style={{ color: MUTED, marginTop: 2 }}>{STEP_INFO[j.step].label}{j.ref ? ` · ${j.ref}` : ''}{j.note ? ` · ${j.note}` : ''}</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}>
        {(Object.keys(JOB_STATUS) as JobStatus[]).map(s => (
          <button key={s} disabled={busy || s === j.status} onClick={() => onStatus(s)} aria-pressed={s === j.status}
            style={{ padding: '3px 9px', borderRadius: 99, fontSize: 11, fontWeight: 800, cursor: s === j.status ? 'default' : 'pointer', border: `1px solid ${s === j.status ? ST_COLOR[s] : BORDER}`, background: s === j.status ? ST_COLOR[s] : 'transparent', color: s === j.status ? '#000' : MUTED }}>{JOB_STATUS[s]}</button>))}
        {j.url && <a href={j.url} target="_blank" rel="noreferrer" style={{ color: ORANGE, fontWeight: 700, marginLeft: 'auto' }}>ver resultado →</a>}
        {onFinal && <button disabled={busy} onClick={onFinal} style={{ padding: '4px 10px', borderRadius: 99, fontSize: 11.5, fontWeight: 800, cursor: 'pointer', border: 'none', background: '#4ade80', color: '#000' }}>{busy ? 'Copiando…' : '🎬 Usar como vídeo final'}</button>}
      </div>
    </div>
  )
}
