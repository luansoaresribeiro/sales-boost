// Linha de produção do vídeo de motion (dono, 07/12): o controle de como cada vídeo está sendo criado — em que passo está
// (storyboard → sua aprovação → produção → controle de qualidade → sua aprovação final) e cada pedido feito ao Higgsfield
// (Higgsedit, imagem, vídeo, Katana), com créditos, resultado e refações. Fonte: docs/MOTION.md §4–§5 e §7.
// A cópia da tela (src/lib/motionProduction.ts) tem de ser IDÊNTICA — scripts/test-motion-production.mjs confere.
// PURO (sem Deno/rede).

export type ProdStep = 'storyboard' | 'storyboard_review' | 'production' | 'quality' | 'final_review'
export const PROD_STEPS: ProdStep[] = ['storyboard', 'storyboard_review', 'production', 'quality', 'final_review']
export const STEP_INFO: Record<ProdStep, { label: string; who: string; hint: string; owner: boolean }> = {
  storyboard: { label: 'Storyboard', who: 'Diretor Criativo', hint: 'escolhe o estilo do catálogo e monta o roteiro cena a cena', owner: false },
  storyboard_review: { label: 'Aprovar storyboard', who: 'Você', hint: 'confira o roteiro antes de gastar crédito', owner: true },
  production: { label: 'Produção', who: 'Produção', hint: 'cenas no Higgsfield: Higgsedit no centro, IA só em cena ilustrada', owner: false },
  quality: { label: 'Controle de Qualidade', who: 'Controle de Qualidade', hint: 'texto e logo letra por letra, quadros, duração, formato e áudio', owner: false },
  final_review: { label: 'Aprovação final', who: 'Você', hint: 'assista o vídeo e o relatório de qualidade, depois entregue', owner: true },
}
/** Pedido pago ou em produção aceita qualquer passo (o dono pode voltar: ex. storyboard recusado → storyboard). */
export const stepAllowed = (status: string) => ['paid', 'approved', 'in_production'].includes(status)
export const isProdStep = (s: unknown): s is ProdStep => typeof s === 'string' && (PROD_STEPS as string[]).includes(s)
/** O passo seguinte (o botão "avançar" do dono). */
export const nextStep = (s: ProdStep | null): ProdStep | null => (s === null ? 'storyboard' : PROD_STEPS[PROD_STEPS.indexOf(s) + 1] ?? null)

// ── Pedidos ao Higgsfield (e ao Claude) ──────────────────────────────────────────────────────────────────────────
export type JobTool = 'higgsedit' | 'image' | 'video' | 'katana' | 'claude' | 'other'
export const JOB_TOOLS: Record<JobTool, string> = {
  higgsedit: 'Higgsedit (montagem)', image: 'Imagem (IA)', video: 'Vídeo (IA)', katana: 'Katana', claude: 'Claude (roteiro/QC)', other: 'Outro',
}
export type JobStatus = 'running' | 'ok' | 'failed' | 'redo'
export const JOB_STATUS: Record<JobStatus, string> = { running: 'rodando', ok: 'aprovado', failed: 'falhou', redo: 'refazer' }
/** Teto de refação por cena (MOTION §4): no máximo 2 tentativas além da primeira. */
export const MAX_RETRIES = 2
/** Verba do piloto em créditos do Higgsfield (dono, 07/12). */
export const PILOT_CREDITS = 250

export interface JobInput { step: ProdStep; tool: JobTool; scene: string; ref: string; credits: number; status: JobStatus; url: string; note: string }
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Valida um pedido novo (ou a mudança de um). Link só https; créditos de 0 a 1000; textos curtos. */
export function validateJob(raw: unknown, partial = false): { data: Partial<JobInput> | null; errors: Record<string, string> } {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const errors: Record<string, string> = {}
  const out: Partial<JobInput> = {}
  const has = (k: string) => b[k] !== undefined && b[k] !== null && b[k] !== ''
  if (!partial || has('step')) { if (isProdStep(b.step)) out.step = b.step; else errors.step = 'Escolha o passo.' }
  if (!partial || has('tool')) { if (typeof b.tool === 'string' && b.tool in JOB_TOOLS) out.tool = b.tool as JobTool; else errors.tool = 'Escolha a ferramenta.' }
  if (!partial || has('status')) {
    const s = has('status') ? b.status : 'running'
    if (typeof s === 'string' && s in JOB_STATUS) out.status = s as JobStatus; else errors.status = 'Situação inválida.'
  }
  if (has('credits')) {
    const c = Number(String(b.credits).replace(',', '.'))
    if (Number.isFinite(c) && c >= 0 && c <= 1000) out.credits = Math.round(c * 100) / 100; else errors.credits = 'Créditos de 0 a 1000.'
  } else if (!partial) out.credits = 0
  if (has('url')) { const u = str(b.url, 500); if (/^https:\/\/\S+$/.test(u)) out.url = u; else errors.url = 'O link precisa começar com https://' }
  else if (!partial) out.url = ''
  for (const [k, max] of [['scene', 80], ['ref', 200], ['note', 500]] as const) if (has(k) || !partial) out[k] = str(b[k], max)
  return { data: Object.keys(errors).length ? null : out, errors }
}

export interface JobRow { step: string; scene: string | null; credits: number | null; status: string }
/** Créditos somados (só pedidos que gastaram: rodando, aprovado, refazer e falhou contam — crédito gasto é gasto). */
export const creditsOf = (jobs: JobRow[]) => Math.round(jobs.reduce((a, j) => a + (Number(j.credits) || 0), 0) * 100) / 100
/** Cenas que passaram do teto de refação (mais de 1 + MAX_RETRIES tentativas na mesma cena) → vão para o dono. */
export function scenesOverRetry(jobs: JobRow[]): string[] {
  const n = new Map<string, number>()
  for (const j of jobs) if (j.step === 'production' && j.scene) n.set(j.scene, (n.get(j.scene) ?? 0) + 1)
  return [...n].filter(([, c]) => c > 1 + MAX_RETRIES).map(([s]) => s)
}

// ── "Usar como vídeo final" (dono, 07/12 (2)): o resultado do Higgsfield vai direto para o cofre ────────────────────
// O servidor baixa o arquivo do link do pedido e grava no cofre privado — sem o dono baixar e enviar. Só links https de
// hosts conhecidos do Higgsfield (proteção contra o servidor buscar endereços internos). Host novo = acrescentar aqui.
export const RESULT_HOSTS = ['higgsfield.ai', 'cloudfront.net']
export function resultUrlOk(u: unknown): u is string {
  if (typeof u !== 'string' || u.length > 1000) return false
  let url: URL
  try { url = new URL(u) } catch { return false }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return false
  const h = url.hostname.toLowerCase()
  return RESULT_HOSTS.some(d => h === d || h.endsWith(`.${d}`))
}
/** Ferramentas cujo resultado pode ser o vídeo final (imagem e Claude não). */
export const FINAL_TOOLS: JobTool[] = ['higgsedit', 'video', 'katana', 'other']

/**
 * De onde sai o vídeo para entregar (dono, 07/12): o arquivo já no cofre, ou o pedido que o agente marcou como vídeo final
 * (o "Aprovar e entregar" copia para o cofre e entrega num clique). Nenhum dos dois = ainda não dá para entregar.
 */
export function deliverySource(r: { video_path?: string | null }, jobs: { tool: string; url: string | null; is_final?: boolean }[]): 'file' | 'job' | null {
  if (r.video_path) return 'file'
  const f = jobs.find(j => j.is_final)
  return f && FINAL_TOOLS.includes(f.tool as JobTool) && resultUrlOk(f.url) ? 'job' : null
}
