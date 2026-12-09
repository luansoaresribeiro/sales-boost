// Assistente do tour virtual (dono, 08/12; docs/TOUR-INTAKE.md): 7 passos com barra de progresso, gravação automática,
// volta a qualquer passo e retoma de onde parou. Rota /dashboard/espacos/:itemId/tour.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { SPACES_PATH } from '../../../lib/productMode'
import { useTourDraft } from './useTourDraft'
import StepOverview from './StepOverview'
import StepRooms from './StepRooms'
import StepConnections from './StepConnections'
import StepPhotos from './StepPhotos'
import StepSequence from './StepSequence'
import StepPrefs from './StepPrefs'
import StepReview from './StepReview'
import { BORDER, Btn, D, MUTED, ORANGE } from './ui'

const STEPS: [string, string][] = [['visao', 'Visão geral'], ['ambientes', 'Ambientes'], ['ligacoes', 'Ligações'], ['fotos', 'Fotos'], ['sequencia', 'Sequência'], ['preferencias', 'Estilo'], ['revisao', 'Revisão']]
const SAVE_TEXT = { idle: '', saving: 'Salvando…', saved: '✓ Salvo', error: 'Não salvou — tentando de novo na próxima mudança', conflict: 'Alterado em outra aba — recarregue a página' } as const

export default function TourWizardPage() {
  const { itemId = '' } = useParams()
  const t = useTourDraft(itemId)
  const [step, setStepState] = useState('visao')
  const [started, setStarted] = useState(false)
  useEffect(() => {
    if (t.project && !started) { setStarted(true); setStepState(STEPS.some(s => s[0] === t.project!.step) ? t.project.step : t.project.step === 'gerar' ? 'revisao' : 'visao') }
  }, [t.project, started])
  const goto = (s: string) => { setStepState(s); t.setStep(s); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const idx = STEPS.findIndex(s => s[0] === step)

  if (t.loadErr) return <div style={{ padding: 28, color: '#f87171' }}>{t.loadErr} <Link to={SPACES_PATH} style={{ color: ORANGE }}>Voltar aos Espaços</Link></div>
  if (!t.draft || !t.readiness) return <div style={{ padding: 28, color: MUTED }}>Abrindo o tour…</div>
  const issuesIn = (s: string) => t.readiness!.issues.filter(i => i.step === s && i.sev === 'bloqueia').length
  const locked = t.project?.status === 'ready' && t.project.config_version === t.project.version
  const readOnly = !!t.project && !['draft', 'ready'].includes(t.project.status)

  return (
    <div style={{ padding: '22px 16px 80px', maxWidth: 900, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
      <Link to={SPACES_PATH} style={{ color: MUTED, fontSize: 13, textDecoration: 'none' }}>← Espaços</Link>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', margin: '6px 0 12px' }}>
        <h1 style={{ fontFamily: D, fontSize: '1.6rem', fontWeight: 900, color: 'white', margin: 0 }}>Tour virtual · {t.draft.overview.name || t.spaceTitle}</h1>
        <span aria-live="polite" style={{ color: t.save === 'error' || t.save === 'conflict' ? '#FBBF24' : MUTED, fontSize: 12.5 }}>{SAVE_TEXT[t.save]}</span>
      </div>
      {readOnly && <div style={{ color: '#FBBF24', fontSize: 13.5, marginBottom: 12 }}>Este tour já foi para a produção. Para mudar algo, fale com a gente.</div>}

      <nav aria-label="Passos" style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 6, marginBottom: 14, scrollbarWidth: 'thin' }}>
        {STEPS.map(([k, l], i) => {
          const on = k === step, done = i < idx, bad = issuesIn(k) > 0
          return (
            <button key={k} type="button" onClick={() => goto(k)} aria-current={on ? 'step' : undefined}
              style={{ flex: '0 0 auto', padding: '7px 11px', borderRadius: 99, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', border: `1px solid ${on ? ORANGE : BORDER}`, background: on ? 'rgba(255,109,41,0.15)' : 'transparent', color: on ? ORANGE : done ? 'white' : MUTED }}>
              {i + 1}. {l}{bad ? <span style={{ color: '#f87171' }}> •</span> : done ? ' ✓' : ''}
            </button>
          )
        })}
      </nav>
      <div style={{ height: 4, background: BORDER, borderRadius: 99, marginBottom: 18 }}><div style={{ width: `${((idx + 1) / STEPS.length) * 100}%`, height: '100%', background: ORANGE, borderRadius: 99, transition: 'width .3s' }} /></div>

      <fieldset disabled={readOnly} style={{ border: 'none', padding: 0, margin: 0, minWidth: 0 }}>
        {step === 'visao' && <StepOverview draft={t.draft} setDraft={t.setDraft} />}
        {step === 'ambientes' && <StepRooms draft={t.draft} setDraft={t.setDraft} />}
        {step === 'ligacoes' && <StepConnections draft={t.draft} setDraft={t.setDraft} />}
        {step === 'fotos' && <StepPhotos draft={t.draft} setDraft={t.setDraft} newPhotos={t.newPhotos} clearNew={() => t.setNewPhotos([])} />}
        {step === 'sequencia' && <StepSequence draft={t.draft} setDraft={t.setDraft} goto={goto} />}
        {step === 'preferencias' && <StepPrefs draft={t.draft} setDraft={t.setDraft} />}
        {step === 'revisao' && <StepReview draft={t.draft} readiness={t.readiness} goto={goto} locked={locked} shareToken={t.project?.share_token ?? null} publish={t.publish}
          lock={async () => { const r = await t.lock(); if (r.ok) t.setProject(p => p && { ...p, status: 'ready', config_version: p.version }); return r as never }} />}
      </fieldset>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 22 }}>
        {idx > 0 ? <Btn kind="ghost" onClick={() => goto(STEPS[idx - 1][0])}>← Voltar</Btn> : <span />}
        {idx < STEPS.length - 1 && <Btn onClick={() => goto(STEPS[idx + 1][0])}>Continuar →</Btn>}
      </div>
    </div>
  )
}
