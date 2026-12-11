// Motor do vídeo do produto (F3, dono 10/12 (17)): liga, do pedido pago à entrega, tudo o que já está decidido —
// variedade (showcaseVariety), câmera aprovada (showcaseCamera), os 3 cérebros de etapa e os portões (studioBrains) e os
// efeitos (soundDesign). Etapas: ficha → fotos-base → portão A → tomadas → portão B (movimento) → montagem → portão C
// (visual) → entregue | segura com o dono. Nunca pula um portão, nunca gasta acima do teto, refaz no máximo 1 vez.
// Combinação do benchmark (F1.5): foto do cenário no Seedream 5.0 Pro edit; movimento só no Kling 3.0 Pro.
// PURO (sem rede): quem chama envia os pedidos e devolve os eventos. Cópia idêntica em supabase/functions/_shared/.
import { planFilm, filmIssues, preTakeIssues, montageIssues, visualVerdict, type FilmPlan, type BaseCheck, type TakeUse, type VisualKey, type AutoFailKey } from './studioBrains.ts'
import { type PlannedFilm, type Setting, type EnvKey, ENVIRONMENTS, envOf, isEnv } from './showcaseVariety.ts'
import type { BaseAngle } from './showcaseCamera.ts'
import { soundIssues, ffmpegMix } from './soundDesign.ts'

export const STILL_MODEL = 'bytedance/seedream/v5.0/pro/edit'
/** Preços da página oficial de cada modelo (09/12): foto 1,5k e tomada de 5 s. */
export const PRICES_USD = { still: 0.108, take: 0.72 } as const
export const TAKE_SECONDS = 5
/** Teto por vídeo do produto (confirmado pelo dono 10/12 (18): "pela qualidade") e refação por pedido. O teto diário (US$ 15) fica no livro do servidor. */
export const ENGINE_RULES = { videoCapUsd: 8, retries: 1, parallel: 2 } as const

/** "Onde o seu produto aparece?" (pedido do Showcase) → cenários com receita. null = ainda sem receita: segura com o dono. */
export type SceneChoice = 'auto' | 'uso' | 'estudio_claro' | 'estudio_escuro' | 'industrial' | 'original'
const USO: Setting[] = ['banheiro_dia', 'banheiro_noite', 'manha_natural', 'spa_concreto', 'marmore_escuro']
export const SCENE_SETTINGS: Record<SceneChoice, Setting[] | null> = {
  auto: [...USO, 'estudio_escuro'], uso: USO, estudio_escuro: ['estudio_escuro'], estudio_claro: null, industrial: null, original: null,
}

export type Stage = 'fotos_base' | 'tomadas' | 'montagem' | 'visual' | 'entregue' | 'segura'
export const STAGE_PT: Record<Stage, string> = {
  fotos_base: 'Fotos-base com o cenário (Seedream) e portão A', tomadas: 'Tomadas de câmera (Kling) e portão B',
  montagem: 'Montagem no estúdio (cortes, cor, efeitos, marca)', visual: 'Portão C — Visual QC', entregue: 'Entregue', segura: 'Segura com o dono',
}

export interface OrderInput {
  id: string
  seed: number
  product: {
    name: string; specs?: string; photos: { url: string; role: string }[]
    /** 11/12 (21): peça pronta (padrão) ou MATERIAL (pedra, porcelanato, madeira…) que aparece aplicado num ambiente. */
    kind?: 'peca' | 'material'
    material?: { family?: string; finish?: string; thickness?: string }
    /** Material: ambientes que o cliente marcou como permitidos no cadastro. */
    applications?: string[]
  }
  scene: SceneChoice
  /** Material: ambientes escolhidos no pedido ("Em qual ambiente?", 1 a 3); vazio = "Deixe com a gente". */
  envs?: string[]
  /** Filmes anteriores do mesmo produto e da mesma conta (memória da variedade). */
  history: PlannedFilm[]
}
export type JobStatus = 'fila' | 'enviado' | 'pronto' | 'aprovado' | 'reprovado'
export interface Job {
  id: string
  kind: 'still' | 'take'
  base: BaseAngle
  /** Material: ambiente da foto-base/tomada (a foto-base é por ângulo E por ambiente). */
  env?: EnvKey
  shot?: string
  model: string
  prompt: string
  refs: string[]
  usd: number
  attempts: number
  status: JobStatus
  url?: string
  issues: string[]
}
export interface Montage { uses: TakeUse[]; video: string; audio: string; total: number; issues: string[] }
export interface EngineState {
  order: string
  stage: Stage
  plan: FilmPlan | null
  jobs: Job[]
  estimateUsd: number
  spentUsd: number
  hold: string | null
  montage: Montage | null
  log: string[]
}

const r2 = (x: number) => Math.round(x * 1000) / 1000
const clone = (s: EngineState): EngineState => ({ ...s, jobs: s.jobs.map(j => ({ ...j, issues: [...j.issues] })), log: [...s.log] })
const hold = (s: EngineState, why: string): EngineState => ({ ...s, stage: 'segura', hold: why, log: [...s.log, `segura: ${why}`] })

/** O produto como o pedido de imagem descreve: sempre o MESMO das fotos reais, com o que o cadastro diz. */
export const productLine = (p: OrderInput['product']) => `The SAME product shown in the reference photos (${p.name.replace(/[^\p{L}\p{N} ,.'-]/gu, '').slice(0, 80)}${p.specs ? `; ${p.specs.replace(/[^\p{L}\p{N} ,.'-]/gu, '').slice(0, 160)}` : ''}), unchanged`

/** Custo do filme antes de começar: uma foto-base por ângulo (e ambiente) + uma tomada por plano (nunca reaproveitada). */
export function estimateUsd(plan: FilmPlan): number {
  return r2(new Set(plan.shots.map(s => `${s.env ?? ''}:${s.base}`)).size * PRICES_USD.still + plan.shots.length * PRICES_USD.take)
}

const MAT_CLEAN = (t: unknown, max: number) => String(t ?? '').replace(/[^\p{L}\p{N} ,.'/-]/gu, '').trim().slice(0, max)
/**
 * Material (11/12 (21)): os ambientes do filme. Só os que o cliente permitiu no cadastro; os escolhidos no pedido (até 3)
 * ou, em "Deixe com a gente", um permitido diferente do último filme do mesmo material.
 */
export function materialPlan(o: OrderInput): { material: string; finish?: string; thickness?: string; envs: EnvKey[] } | { hold: string } {
  const allowed = (o.product.applications ?? []).filter(isEnv)
  if (!allowed.length) return { hold: 'material sem ambiente de aplicação permitido no cadastro' }
  const asked = (o.envs ?? []).filter(isEnv)
  const bad = asked.filter(e => !allowed.includes(e))
  if (bad.length) return { hold: `ambiente não permitido para este material: ${bad.map(e => ENVIRONMENTS[e].pt).join(', ')}` }
  let envs = [...new Set(asked)].slice(0, 3)
  if (!envs.length) {
    const last = o.history.at(-1)?.look?.setting
    const lastEnv = last ? envOf(last) : null
    const pool = allowed.length > 1 ? allowed.filter(e => e !== lastEnv) : allowed
    envs = [pool[o.seed % pool.length]]
  }
  const fam = MAT_CLEAN(o.product.material?.family, 40)
  const material = `${fam ? `the ${fam} ` : 'the material '}"${MAT_CLEAN(o.product.name, 80)}" exactly as in the reference photos${o.product.specs ? ` (${MAT_CLEAN(o.product.specs, 160)})` : ''}`
  return { material, finish: MAT_CLEAN(o.product.material?.finish, 20) || undefined, thickness: MAT_CLEAN(o.product.material?.thickness, 20) || undefined, envs }
}

/** Etapa 1 — ficha: escolhe o cenário dentro do que o cliente pediu, monta os 3 cérebros e os pedidos. */
export function startOrder(o: OrderInput): EngineState {
  const base: EngineState = { order: o.id, stage: 'fotos_base', plan: null, jobs: [], estimateUsd: 0, spentUsd: 0, hold: null, montage: null, log: [] }
  if (!o.product.photos.length) return hold(base, 'produto sem foto real')
  const isMat = o.product.kind === 'material'
  const m = isMat ? materialPlan(o) : null
  if (m && 'hold' in m) return hold(base, m.hold)
  const settings = m ? ENVIRONMENTS[m.envs[0]].settings : SCENE_SETTINGS[o.scene]
  if (!settings) return hold(base, `o cenário "${o.scene}" ainda não tem receita`)
  let plan: FilmPlan | null = null
  for (let k = 0; k < settings.length * 2 && !plan; k++) {
    const setting = settings[(o.seed + k) % settings.length]
    const f = planFilm({ seed: o.seed + k * 101, product: productLine(o.product), history: o.history, look: { setting }, ...(m ? { material: m } : {}) })
    if (!filmIssues(f, o.history).length) plan = f
  }
  if (!plan) return hold(base, 'nenhuma ficha passou nas checagens com os cenários pedidos')
  const est = estimateUsd(plan)
  const s: EngineState = { ...base, plan, estimateUsd: est, log: [`ficha: ${plan.brief.concept} (${plan.shots.length} planos, US$ ${est.toFixed(2)})`] }
  if (est > ENGINE_RULES.videoCapUsd) return hold(s, `estimativa US$ ${est.toFixed(2)} acima do teto de US$ ${ENGINE_RULES.videoCapUsd}`)
  // Referências: peça → a foto de frente primeiro; material → a chapa inteira, depois o detalhe e a luz rasante.
  const first = isMat ? ['chapa', 'detalhe', 'rasante'] : ['frente']
  const rank = (r: string) => { const i = first.indexOf(r); return i < 0 ? first.length : i }
  const refs = [...o.product.photos].sort((a, b) => rank(a.role) - rank(b.role)).map(p => p.url)
  const keys = [...new Set(plan.shots.map(x => `${x.env ?? ''}:${x.base}`))]
  for (const k of keys) {
    const [env, b] = k.split(':') as [string, BaseAngle]
    const shot = plan.shots.find(x => (x.env ?? '') === env && x.base === b)!
    s.jobs.push({ id: env ? `foto-${env}-${b}` : `foto-${b}`, kind: 'still', base: b, ...(env ? { env: env as EnvKey } : {}), model: STILL_MODEL, prompt: shot.still, refs, usd: PRICES_USD.still, attempts: 0, status: 'fila', issues: [] })
  }
  for (const x of plan.shots) s.jobs.push({ id: `tomada-${x.id}`, kind: 'take', base: x.base, ...(x.env ? { env: x.env } : {}), shot: x.id, model: x.model, prompt: x.take, refs: [], usd: PRICES_USD.take, attempts: 0, status: 'fila', issues: [] })
  return s
}

const stillOf = (s: EngineState, b: BaseAngle, env?: EnvKey) => s.jobs.find(j => j.kind === 'still' && j.base === b && (j.env ?? null) === (env ?? null))

/** O que pode ser enviado agora: até 2 ao mesmo tempo, dentro do teto, e tomada só com a foto-base aprovada (portão A). */
export function nextJobs(s: EngineState): Job[] {
  if (s.stage === 'segura' || s.stage === 'entregue' || s.stage === 'montagem' || s.stage === 'visual') return []
  const free = ENGINE_RULES.parallel - s.jobs.filter(j => j.status === 'enviado').length
  const out: Job[] = []
  let spent = s.spentUsd
  for (const j of s.jobs) {
    if (out.length >= free) break
    if (j.status !== 'fila') continue
    if (j.kind === 'take') {
      const st = stillOf(s, j.base, j.env)
      if (st?.status !== 'aprovado' || !st.url) continue
    }
    if (spent + j.usd > ENGINE_RULES.videoCapUsd + 1e-9) continue
    spent += j.usd
    out.push(j)
  }
  return out
}

/** O pedido exato ao Higgsfield (o que foi provado nos filmes): foto-base = Seedream com as fotos reais (até 3), 2k, 9:16;
 *  tomada = Kling sobre a foto-base APROVADA daquele ângulo, 5 s, sem som. Lança erro se a foto-base não passou no portão A. */
export function jobInput(s: EngineState, j: Job): Record<string, unknown> {
  if (j.kind === 'still') return { prompt: j.prompt, image_urls: j.refs.slice(0, 3), resolution: '2k', aspect_ratio: '9:16' }
  const st = stillOf(s, j.base, j.env)
  if (st?.status !== 'aprovado' || !st.url) throw new Error(`${j.id}: foto-base ${j.base} sem aprovação`)
  return { image_url: st.url, prompt: j.prompt, duration: TAKE_SECONDS, sound: 'off' }
}

export type EngineEvent =
  | { type: 'enviado'; job: string }
  | { type: 'pronto'; job: string; url: string }
  | { type: 'falhou'; job: string; error: string }
  /** Portão A: o que o agente viu na foto-base. */
  | { type: 'portao_a'; job: string; check: BaseCheck }
  /** Portão B: resultado do scripts/motion-check.mjs (+ fidelidade vista quadro a quadro). */
  | { type: 'portao_b'; job: string; ok: boolean; reasons: string[] }
  /** Portão C: notas do Visual QC no filme montado. */
  | { type: 'portao_c'; scores: Record<VisualKey, number>; autoFail: AutoFailKey[]; highRisk?: boolean }

function retryOrHold(s: EngineState, j: Job, why: string): EngineState {
  j.issues.push(why)
  if (j.attempts <= ENGINE_RULES.retries && s.spentUsd + j.usd <= ENGINE_RULES.videoCapUsd + 1e-9) {
    j.status = 'fila'; j.url = undefined
    s.log.push(`${j.id}: refazer (${why})`)
    return s
  }
  j.status = 'reprovado'
  return hold(s, `${j.id} reprovado de novo: ${why}`)
}

/** Avança o pedido com um evento. Nunca pula portão: tomada sem foto aprovada não sai, montagem só com todas aprovadas. */
export function advance(prev: EngineState, ev: EngineEvent): EngineState {
  if (prev.stage === 'segura' || prev.stage === 'entregue') return prev
  let s = clone(prev)
  if (ev.type === 'portao_c') {
    if (s.stage !== 'visual') return hold(s, 'nota visual antes da montagem')
    const v = visualVerdict(ev.scores, ev.autoFail)
    if (!v.ok) return hold(s, `portão C: ${v.reason}`)
    if (ev.highRisk) return hold(s, `portão C aprovado (média ${v.avg}), mas tem cena de alto risco: o dono olha antes`)
    return { ...s, stage: 'entregue', log: [...s.log, `entregue: média ${v.avg}, nada abaixo de 3, fidelidade 5`] }
  }
  const j = s.jobs.find(x => x.id === ev.job)
  if (!j) return hold(s, `pedido desconhecido: ${ev.job}`)
  if (ev.type === 'enviado') {
    if (j.status !== 'fila') return hold(s, `${j.id} enviado fora da fila`)
    if (j.kind === 'take' && stillOf(s, j.base, j.env)?.status !== 'aprovado') return hold(s, `${j.id} enviado antes do portão A`)
    if (s.spentUsd + j.usd > ENGINE_RULES.videoCapUsd + 1e-9) return hold(s, `${j.id} passaria do teto`)
    j.status = 'enviado'; j.attempts++; s.spentUsd = r2(s.spentUsd + j.usd)
  } else if (ev.type === 'pronto') {
    if (j.status !== 'enviado') return hold(s, `${j.id} voltou sem ter sido enviado`)
    j.status = 'pronto'; j.url = ev.url
  } else if (ev.type === 'falhou') {
    s = retryOrHold(s, j, `o provedor falhou: ${ev.error}`)
  } else if (ev.type === 'portao_a') {
    if (j.kind !== 'still' || j.status !== 'pronto') return hold(s, `portão A fora de hora em ${j.id}`)
    const issues = preTakeIssues({ id: j.id, base: j.base }, ev.check)
    if (issues.length) s = retryOrHold(s, j, issues.join('; '))
    else { j.status = 'aprovado'; s.log.push(`${j.id}: portão A aprovado`) }
  } else if (ev.type === 'portao_b') {
    if (j.kind !== 'take' || j.status !== 'pronto') return hold(s, `portão B fora de hora em ${j.id}`)
    if (!ev.ok) s = retryOrHold(s, j, ev.reasons.join('; ') || 'movimento reprovado')
    else { j.status = 'aprovado'; s.log.push(`${j.id}: portão B aprovado`) }
  }
  if (s.stage === 'segura') return s
  return settle(s)
}

/** Etapa pelo estado dos pedidos; com todas as tomadas aprovadas, monta (portão da montagem e do som) e vai ao Visual QC. */
function settle(s: EngineState): EngineState {
  const stills = s.jobs.filter(j => j.kind === 'still'), takes = s.jobs.filter(j => j.kind === 'take')
  if (!stills.every(j => j.status === 'aprovado') && !takes.some(j => j.status !== 'fila')) return { ...s, stage: 'fotos_base' }
  if (!takes.every(j => j.status === 'aprovado')) return { ...s, stage: 'tomadas' }
  if (s.montage) return s
  const m = montageSpec(s)
  if (m.issues.length) return hold({ ...s, montage: m }, `montagem: ${m.issues.join('; ')}`)
  return { ...s, stage: 'visual', montage: m, log: [...s.log, `montagem pronta (${m.total} s)`] }
}

/**
 * Receita do estúdio: cada plano usa a SUA tomada (do início, pelo tempo do plano), 1080x1920 a 24 fps, cortes secos,
 * a cor única do filme e os efeitos sonoros. Entradas: 0..n-1 = tomadas na ordem dos planos; depois, um arquivo por efeito.
 */
export function montageSpec(s: EngineState): Montage {
  const plan = s.plan!
  const uses: TakeUse[] = plan.shots.map(x => ({ shot: x.id, take: `tomada-${x.id}`, start: 0, takeSeconds: TAKE_SECONDS }))
  const n = plan.shots.length, total = plan.post.sound.total
  const vids = plan.shots.map((x, i) => `[${i}:v]trim=0:${x.seconds},setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=24,setsar=1[v${i}]`)
  const last = plan.shots.reduce((a, x) => a + x.seconds, 0)
  const video = `${vids.join(';')};${plan.shots.map((_, i) => `[v${i}]`).join('')}concat=n=${n}:v=1:a=0,${plan.post.gradeRecipe.ffmpeg},tpad=stop_mode=clone:stop_duration=${r2(Math.max(0, total - last))},fade=t=in:d=0.3,fade=t=out:st=${r2(total - 0.4)}:d=0.4[vout]`
  const issues = [...montageIssues(plan.shots, uses), ...soundIssues(plan.post.sound, plan.shots).map(x => `som: ${x}`)]
  if (s.jobs.some(j => j.kind === 'take' && (j.status !== 'aprovado' || !j.url))) issues.push('tomada sem aprovação no portão B')
  return { uses, video, audio: ffmpegMix(plan.post.sound, n), total, issues }
}

/** Resumo em português (Fluxo). */
export const ENGINE_PT = [
  { stage: 'Ficha', what: 'o produto vem do cadastro; o cenário respeita "Onde o seu produto aparece?"; os 3 diretores montam o filme, diferente dos anteriores do mesmo produto', gate: 'a ficha passa em todas as regras e o custo estimado cabe no teto' },
  { stage: 'Fotos-base', what: 'uma foto por ângulo, com o cenário e a luz da ficha (Seedream), a partir das fotos reais', gate: 'portão A: produto idêntico, ângulo e luz pedidos — senão refaz 1 vez' },
  { stage: 'Tomadas', what: 'um movimento aprovado por plano (Kling), só sobre a foto-base aprovada; 2 de cada vez', gate: 'portão B: movimento medido (fluido, sem tranco, sem parar) e produto idêntico' },
  { stage: 'Montagem', what: 'cortes secos no ritmo, cor única, efeitos sonoros na câmera, símbolo e logo da conta', gate: 'tempo mínimo por movimento, tomada nunca 2×, som sincronizado' },
  { stage: 'Visual QC', what: 'notas de 1 a 5 em 7 critérios no filme montado', gate: 'portão C: média ≥ 4, nada < 3, fidelidade 5, nenhuma reprovação automática' },
  { stage: 'Entrega', what: 'entregue sozinho só com os 3 portões aprovados', gate: 'alto risco, refação esgotada ou teto: segura e avisa o dono' },
]
