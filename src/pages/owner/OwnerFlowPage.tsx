// Fluxo (dono, 09/12 (5)): a receita interna de cada geração — família (apresentação, Product Showcase, tour) e cada tipo de
// vídeo, com o centro do vídeo, o que precisa entrar, as etapas, sempre/nunca, a checagem e o que acontece quando falha.
// Só o dono vê. A fonte é src/lib/videoRecipes.ts (a mesma que o storyboard automático segue).
// 09/12 (6): cada família ganha a sua Biblioteca (apresentação = motions) e os Aprendizados dos testes — o agente propõe,
// o dono confirma, e a regra confirmada passa a valer na receita (função flow-learnings).
// 09/12 (12): no topo de cada família, o Cérebro que dirige aquele tipo de vídeo (src/lib/brains.ts).
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { type FlowLearning, type FlowTest, flowFor, type LearningStatus, VERDICT_LABEL } from '../../lib/flowLearning'
import { FAMILIES, TYPE_RECIPES, type FamilyKey } from '../../lib/videoRecipes'
import { videoType } from '../../lib/videoTypes'
import { BLUEPRINT_FIELDS } from '../../lib/blueprint'
import { average, CRITERIA, CRITERION_LABEL, MIN_AVERAGE, MIN_EACH, TECH_CHECKS, validScores } from '../../lib/qualityScore'
import FlowDirections from './FlowDirections'
import FlowBrain from './FlowBrain'
import OwnerLibraryPage from './presentation/OwnerLibraryPage'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const ICON: Record<FamilyKey, string> = { apresentacao: '🎬', showcase: '📦', tour: '🏠', comercial: '📣' }

const List = ({ title, items, color = 'white' }: { title: string; items: string[]; color?: string }) => (
  <div>
    <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>{title}</div>
    <ul style={{ margin: 0, paddingLeft: 18, color, fontSize: 13.5, lineHeight: 1.6 }}>{items.map(x => <li key={x}>{x}</li>)}</ul>
  </div>
)

const H2 = ({ children }: { children: React.ReactNode }) => <h2 style={{ fontSize: 13, fontWeight: 800, color: 'white', margin: '10px 0 8px' }}>{children}</h2>
const small = (c: string): React.CSSProperties => ({ padding: '5px 10px', borderRadius: 8, border: `1px solid ${c}`, background: 'transparent', color: c, fontWeight: 800, fontSize: 12, cursor: 'pointer' })

function Learnings({ family, tests, learnings, decide, busy }: { family: FamilyKey; tests: FlowTest[]; learnings: FlowLearning[]; decide: (id: string, to: LearningStatus) => void; busy: boolean }) {
  const f = flowFor(family, tests, learnings)
  const rule = (l: FlowLearning, color: string) => (
    <li key={l.id} style={{ color, marginBottom: 4 }}>{l.rule}{l.video_type && <span style={{ color: MUTED }}> · {videoType(l.video_type)?.name.pt ?? l.video_type}</span>} <button disabled={busy} onClick={() => decide(l.id, 'proposto')} style={{ ...small(MUTED), padding: '1px 7px', fontSize: 11, marginLeft: 4 }}>desfazer</button></li>
  )
  return (
    <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '14px 18px' }}>
      <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 8 }}>{f.score.total} teste(s) · {f.score.ok} acerto(s) · {f.score.credits.toLocaleString('pt-BR')} crédito(s){f.score.avg !== null && <> · nota média <b style={{ color: f.score.avg >= MIN_AVERAGE ? '#4ade80' : '#FBBF24' }}>{f.score.avg.toLocaleString('pt-BR')}</b></>}</div>
      {f.score.total === 0 && f.proposed.length === 0 && f.works.length === 0 && f.avoid.length === 0 && <div style={{ color: MUTED, fontSize: 13 }}>Nenhum teste ainda. Depois de cada teste, o agente registra aqui o que acertou e o que errou; você confirma o que vira regra.</div>}
      {(f.works.length > 0 || f.avoid.length > 0) && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 12 }}>
        {([['✓ Regra — funciona', f.works, '#4ade80'], ['✕ Regra — evitar', f.avoid, '#f87171']] as const).map(([t, ls, c]) => (
          <div key={t}>
            <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '4px 0 6px' }}>{t} · {ls.length}</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.5 }}>{ls.map(l => rule(l, c))}</ul>
          </div>
        ))}
      </div>}
      {f.proposed.length > 0 && <>
        <div style={{ fontSize: 11, fontWeight: 800, color: ORANGE, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '14px 0 6px' }}>Esperando você · {f.proposed.length}</div>
        <div style={{ display: 'grid', gap: 8 }}>{f.proposed.map(l => {
          const t = l.test_id ? f.tests.find(x => x.id === l.test_id) : null
          return (
            <div key={l.id} style={{ border: `1px solid rgba(255,109,41,0.35)`, borderRadius: 10, padding: '10px 12px' }}>
              <div style={{ fontWeight: 800, fontSize: 13.5, color: l.kind === 'funciona' ? '#4ade80' : '#f87171' }}>{l.kind === 'funciona' ? '✓ Funciona: ' : '✕ Evitar: '}<span style={{ color: 'white' }}>{l.rule}</span></div>
              {l.why && <div style={{ color: MUTED, fontSize: 12.5, marginTop: 3 }}>{l.why}</div>}
              {t && <div style={{ color: MUTED, fontSize: 12, marginTop: 3 }}>Prova: {t.title}{t.result_url && <> · <a href={t.result_url} target="_blank" rel="noreferrer" style={{ color: ORANGE }}>ver resultado</a></>}</div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button disabled={busy} onClick={() => decide(l.id, 'confirmado')} style={{ ...small('#4ade80'), background: '#4ade80', color: '#000' }}>Confirmar como regra</button>
                <button disabled={busy} onClick={() => decide(l.id, 'descartado')} style={small(MUTED)}>Descartar</button>
              </div>
            </div>
          )
        })}</div>
      </>}
      {f.tests.length > 0 && <>
        <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '14px 0 6px' }}>Testes</div>
        <div style={{ display: 'grid', gap: 6 }}>{f.tests.map(t => (
          <details key={t.id} style={{ border: `1px solid ${BORDER}`, borderRadius: 10, padding: '8px 12px', fontSize: 13 }}>
            <summary style={{ cursor: 'pointer' }}>{VERDICT_LABEL[t.verdict]} · {t.title}{t.scene ? ` · ${t.scene}` : ''} <span style={{ color: MUTED }}>· {Number(t.credits).toLocaleString('pt-BR')} créd. · {new Date(t.created_at).toLocaleDateString('pt-BR')}</span></summary>
            {validScores(t.scores) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                <span style={{ fontWeight: 800 }}>Nota {average(t.scores).toLocaleString('pt-BR')}</span>
                {CRITERIA.map(c => <span key={c} style={{ fontSize: 11.5, padding: '2px 7px', borderRadius: 99, border: `1px solid ${BORDER}`, color: t.scores![c] < MIN_EACH ? '#f87171' : t.scores![c] >= 4 ? '#4ade80' : '#FBBF24' }}>{CRITERION_LABEL[c]} {t.scores![c]}</span>)}
              </div>
            )}
            {t.analysis && <div style={{ color: MUTED, marginTop: 6, whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{t.analysis}</div>}
            {typeof t.request?.prompt === 'string' && <div style={{ color: MUTED, marginTop: 6, fontSize: 12 }}><b style={{ color: 'white' }}>Pedido:</b> {t.request.prompt}</div>}
            {t.result_url && <a href={t.result_url} target="_blank" rel="noreferrer" style={{ color: ORANGE, fontSize: 12.5 }}>ver resultado</a>}
          </details>
        ))}</div>
      </>}
      {f.discarded.length > 0 && <div style={{ color: MUTED, fontSize: 12, marginTop: 10 }}>{f.discarded.length} descartado(s), guardado(s).</div>}
    </div>
  )
}

export default function OwnerFlowPage() {
  const { session } = useAuth()
  const [open, setOpen] = useState<FamilyKey>('showcase')
  const [data, setData] = useState<{ tests: FlowTest[]; learnings: FlowLearning[] } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const call = useCallback(async (body: Record<string, unknown>) => {
    if (!session) return null
    const r = await fetch(`${SUPABASE_URL}/functions/v1/flow-learnings`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    const d = await r?.json().catch(() => ({})) as Record<string, unknown> | undefined
    if (!r?.ok) { setError(String(d?.error ?? 'Não consegui carregar os aprendizados.')); return null }
    setError(''); return d ?? {}
  }, [session])
  const reload = useCallback(async () => { const d = await call({ action: 'list' }); if (d) setData({ tests: (d.tests ?? []) as FlowTest[], learnings: (d.learnings ?? []) as FlowLearning[] }) }, [call])
  useEffect(() => { void reload() }, [reload])
  const decide = async (id: string, to: LearningStatus) => { setBusy(true); if (await call({ action: 'decide', id, to })) await reload(); setBusy(false) }
  return (
    <div style={{ color: 'white' }}>
      <div className="ow-page" style={{ maxWidth: 1100, margin: '0 auto' }}>
        <h1 className="ow-h1" style={{ fontFamily: D, fontSize: '1.7rem', fontWeight: 900, letterSpacing: '-0.03em', marginBottom: 4 }}>Fluxo</h1>
        <p style={{ color: MUTED, fontSize: 13.5, marginBottom: 16 }}>Como cada vídeo é gerado e como a qualidade é garantida. Só você vê esta tela — o cliente vê apenas as perguntas.</p>
        <div role="tablist" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {FAMILIES.map(f => (
            <button key={f.key} role="tab" aria-selected={open === f.key} onClick={() => setOpen(f.key)} style={{ padding: '9px 14px', borderRadius: 99, border: `1px solid ${open === f.key ? ORANGE : BORDER}`, background: open === f.key ? 'rgba(255,109,41,0.15)' : 'transparent', color: open === f.key ? ORANGE : 'white', fontWeight: 800, fontSize: 13.5, cursor: 'pointer' }}>{ICON[f.key]} {f.name}</button>
          ))}
        </div>
        {FAMILIES.filter(f => f.key === open).map(f => (
          <div key={f.key} style={{ display: 'grid', gap: 12 }}>
            <FlowBrain family={f.key} />
            <div style={{ background: CARD, border: `1px solid rgba(255,109,41,0.35)`, borderRadius: 14, padding: '16px 18px' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: ORANGE, textTransform: 'uppercase', letterSpacing: '0.06em' }}>O centro do vídeo</div>
              <div style={{ fontFamily: D, fontSize: 17, fontWeight: 800, margin: '4px 0 8px', lineHeight: 1.4 }}>{f.center}</div>
              <div style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.6 }}>{f.approach}</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: 12 }}>
              <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '4px 18px 16px' }}>
                <List title="Precisa ter antes de gerar" items={f.inputs} />
                <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Etapas</div>
                <ol style={{ margin: 0, paddingLeft: 20, fontSize: 13.5, lineHeight: 1.6 }}>{f.pipeline.map(x => <li key={x}>{x}</li>)}</ol>
              </div>
              <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '4px 18px 16px' }}>
                <List title="✓ Sempre" items={f.always} color="#4ade80" />
                <List title="✕ Nunca" items={f.never} color="#f87171" />
              </div>
              <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '4px 18px 16px' }}>
                <List title="Checagem automática (antes de entregar)" items={f.qc} />
                <List title="Checagem técnica (todas as famílias)" items={[...TECH_CHECKS]} />
                <List title={`Checagem criativa — entrega sozinho com média ≥ ${MIN_AVERAGE} e nada abaixo de ${MIN_EACH}`} items={CRITERIA.map(c => CRITERION_LABEL[c])} />
                <List title="Quando algo falha" items={f.failure} />
                <List title="🔊 Som (sem narração)" items={f.sound} />
                <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Custo</div>
                <div style={{ fontSize: 13.5, lineHeight: 1.6 }}>{f.cost}</div>
              </div>
            </div>
            {TYPE_RECIPES.some(r => r.family === f.key) && (
              <div>
                <h2 style={{ fontSize: 13, fontWeight: 800, color: 'white', margin: '10px 0 8px' }}>Tipos e estrutura de cenas</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: 10 }}>
                  {TYPE_RECIPES.filter(r => r.family === f.key).map(r => (
                    <div key={r.type} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, padding: '12px 14px' }}>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>{videoType(r.type)?.name.pt ?? r.type}</div>
                      <div style={{ color: ORANGE, fontSize: 12.5, margin: '3px 0 8px' }}>{r.focus}</div>
                      <ol style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: MUTED, lineHeight: 1.6 }}>{r.scenes.map(s => <li key={s.beat}><b style={{ color: 'white' }}>{s.beat}:</b> {s.how}</li>)}</ol>
                      {r.extra?.map(x => <div key={x} style={{ fontSize: 12, color: '#FBBF24', marginTop: 6 }}>⚠ {x}</div>)}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '4px 18px 16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 12 }}>
                <List title="Blueprint — regras globais do vídeo" items={BLUEPRINT_FIELDS.global} />
                <List title="Blueprint — cada cena" items={BLUEPRINT_FIELDS.scene[f.key]} />
              </div>
              <div style={{ color: MUTED, fontSize: 12.5, marginTop: 10 }}>Blueprint incompleto não gera: é a trava automática antes de gastar.</div>
            </div>
            <div>
              <H2>Direções visuais e referências</H2>
              <FlowDirections family={f.key} />
            </div>
            <div>
              <H2>Aprendizados dos testes</H2>
              {error ? <div role="alert" style={{ color: '#f87171', fontSize: 13 }}>{error}</div>
                : !data ? <div style={{ color: MUTED, fontSize: 13 }}>Carregando…</div>
                : <Learnings family={f.key} tests={data.tests} learnings={data.learnings} decide={(id, to) => void decide(id, to)} busy={busy} />}
            </div>
            <div>
              <H2>Biblioteca</H2>
              {f.key === 'apresentacao' ? <OwnerLibraryPage embedded /> : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: 8 }}>
                  {f.library.map(x => (
                    <div key={x.name} style={{ background: CARD, border: `1px dashed ${BORDER}`, borderRadius: 10, padding: '10px 12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b style={{ fontSize: 13.5 }}>{x.name}</b><span style={{ fontSize: 11, color: '#FBBF24', fontWeight: 800 }}>a criar</span></div>
                      <div style={{ color: MUTED, fontSize: 12.5, marginTop: 3 }}>{x.desc}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
