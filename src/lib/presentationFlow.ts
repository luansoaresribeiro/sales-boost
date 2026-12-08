// Jornada da apresentação comercial em vídeo — fase 1 (dono, 06/12): cadastro curto (sem senha) → briefing contínuo
// com salvamento → resumo + pagamento → produção (5 dias úteis) → entrega. Uma regra só para o servidor, a tela e o CRM:
// pacotes e preços, etapas, prazo em dias úteis, cadastro inicial e os textos dos e-mails automáticos.
// A cópia da tela (src/lib/presentationFlow.ts) tem de ser IDÊNTICA — scripts/test-presentation-flow.mjs confere.
// PURO (sem Deno/rede).

import { typeFits } from './videoTypes.ts'

export type FLang = 'pt' | 'en'

// ── Pacotes (dono, 06/12: 30 s R$ 490 · 60 s R$ 550 · 90 s R$ 590) ───────────────────────────────────────────────
export type PackageKey = '30' | '60' | '90'
export const PACKAGES: Record<PackageKey, { seconds: number; cents: number; name: Record<FLang, string>; scope: Record<FLang, string> }> = {
  '30': { seconds: 30, cents: 49000, name: { pt: 'Apresentação 30 s', en: '30-second presentation' }, scope: { pt: 'Ideal para redes sociais e WhatsApp.', en: 'Great for social media and WhatsApp.' } },
  '60': { seconds: 60, cents: 55000, name: { pt: 'Apresentação 60 s', en: '60-second presentation' }, scope: { pt: 'Empresa, produtos, diferenciais e chamada.', en: 'Business, products, strengths and call to action.' } },
  '90': { seconds: 90, cents: 59000, name: { pt: 'Apresentação 90 s', en: '90-second presentation' }, scope: { pt: 'A versão completa, para site, propostas e reuniões.', en: 'The full version, for websites, proposals and meetings.' } },
}
export const PACKAGE_KEYS = Object.keys(PACKAGES) as PackageKey[]
export const DELIVERY_BUSINESS_DAYS = 5
export const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

// ── Etapas do pedido (CRM) ────────────────────────────────────────────────────────────────────────────────────
// started (começou) → briefing_done (briefing completo) → paid (pagou; prazo corre) → in_production → delivered.
// cancelled fecha qualquer etapa antes da entrega. Os estados do teste de 06/12 (submitted, approved, declined) seguem
// válidos no banco para não mexer em pedido existente; a tela os mostra como o estado mais próximo.
export type Stage = 'started' | 'briefing_done' | 'paid' | 'in_production' | 'delivered' | 'cancelled' | 'submitted' | 'approved' | 'declined'
export const PIPELINE: Stage[] = ['started', 'briefing_done', 'paid', 'in_production', 'delivered']
export const ALL_STAGES: Stage[] = [...PIPELINE, 'cancelled', 'submitted', 'approved', 'declined']
const LEGACY: Partial<Record<Stage, Stage>> = { submitted: 'briefing_done', approved: 'paid', declined: 'cancelled' }
/** Etapa como o CRM e a tela mostram (estado antigo → o mais próximo). */
export const viewStage = (s: Stage): Stage => LEGACY[s] ?? s
export const STAGE_LABEL: Record<Stage, Record<FLang, string>> = {
  started: { pt: 'Começou', en: 'Started' },
  briefing_done: { pt: 'Briefing completo', en: 'Briefing done' },
  paid: { pt: 'Pagou', en: 'Paid' },
  in_production: { pt: 'Em produção', en: 'In production' },
  delivered: { pt: 'Entregue', en: 'Delivered' },
  cancelled: { pt: 'Cancelado', en: 'Cancelled' },
  submitted: { pt: 'Briefing completo', en: 'Briefing done' },
  approved: { pt: 'Pagou', en: 'Paid' },
  declined: { pt: 'Cancelado', en: 'Cancelled' },
}
/** Mudanças que o DONO faz no CRM. Pagar só pelo Stripe (webhook); o cliente só avança started → briefing_done. */
const OWNER_NEXT: Partial<Record<Stage, Stage[]>> = {
  started: ['cancelled'], briefing_done: ['cancelled'], submitted: ['cancelled'],
  paid: ['in_production', 'cancelled'], approved: ['in_production', 'cancelled'],
  in_production: ['delivered', 'cancelled'],
}
export const ownerCan = (from: Stage, to: Stage) => OWNER_NEXT[from]?.includes(to) ?? false
/** O cliente edita o briefing até pagar. */
export const clientCanEditBriefing = (s: Stage) => s === 'started' || s === 'briefing_done' || s === 'submitted'
/** Pedido "aberto": impede abrir um segundo pedido da mesma empresa. */
export const isOpenStage = (s: Stage) => !['delivered', 'cancelled', 'declined'].includes(s)
export const isPaidStage = (s: Stage) => ['paid', 'approved', 'in_production', 'delivered'].includes(s)

// ── Prazo: 5 dias úteis depois do pagamento (sem feriado; sábado e domingo não contam) ─────────────────────────
export function addBusinessDays(from: Date, n: number): Date {
  const d = new Date(from.getTime())
  let left = n
  while (left > 0) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(); if (w !== 0 && w !== 6) left-- }
  return d
}
/** Dias úteis entre o dia de hoje e o dia do prazo (0 = vence hoje; negativo = dias úteis de atraso). */
export function businessDaysLeft(due: Date, now: Date): number {
  const day = (x: Date) => Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate())
  const a = day(now), b = day(due)
  const count = (from: number, to: number) => { let n = 0; const d = new Date(from); while (d.getTime() < to) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(); if (w !== 0 && w !== 6) n++ } return n }
  return b >= a ? count(a, b) : -Math.max(1, count(b, a))
}
/** Alerta do prazo no CRM: ok · perto (≤ 2 dias úteis) · hoje · atrasado. Só para pedido pago e não entregue. */
export function deadlineState(due: Date | null, now: Date, stage: Stage): 'none' | 'ok' | 'soon' | 'today' | 'late' {
  if (!due || !['paid', 'approved', 'in_production'].includes(stage)) return 'none'
  if (now.getTime() > due.getTime()) return 'late'
  const left = businessDaysLeft(due, now)
  return left <= 0 ? 'today' : left <= 2 ? 'soon' : 'ok'
}

// ── Cadastro inicial ──────────────────────────────────────────────────────────────────────────────────────────
export interface StartForm { name: string; email: string; whatsapp: string; company: string; package?: PackageKey; video_type?: string; video_type_other?: string }
export function validateStart(raw: unknown): { data: StartForm | null; errors: Record<string, string> } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const s = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '')
  const errors: Record<string, string> = {}
  const name = s(r.name, 80), email = s(r.email, 160).toLowerCase(), company = s(r.company, 120)
  const rawW = s(r.whatsapp, 30)
  const digits = rawW.replace(/\D/g, '')
  if (name.length < 2) errors.name = 'obrigatório'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'e-mail inválido'
  if (digits.length < 10 || digits.length > 15) errors.whatsapp = 'WhatsApp inválido'
  if (company.length < 2) errors.company = 'obrigatório'
  // Pacote é opcional no cadastro (dono, 07/12 (3)): o cliente escolhe na hora de criar o vídeo.
  const pkg = String(r.package ?? '') as PackageKey
  if (r.package && !PACKAGE_KEYS.includes(pkg)) errors.package = 'escolha um pacote'
  // Tipo de vídeo (07/12 (2)): opcional no cadastro; se vier, tem de combinar com a duração do pacote.
  const vt = typeof r.video_type === 'string' && r.video_type ? r.video_type : ''
  if (vt && PACKAGE_KEYS.includes(pkg) && !typeFits(vt, pkg)) errors.video_type = 'tipo não combina com o pacote'
  const other = vt === 'outro' ? s(r.video_type_other, 300) : ''
  if (vt === 'outro' && other.length < 3) errors.video_type_other = 'conte para que é o vídeo'
  if (typeof r.website_hp === 'string' && r.website_hp.trim()) errors._bot = 'bot' // campo invisível: robô preenche
  // Com "+" na frente = número com código do país (fica assim); sem "+" = número do Brasil.
  return Object.keys(errors).length ? { data: null, errors } : { data: { name, email, whatsapp: rawW.startsWith('+') ? `+${digits}` : digits, company, ...(PACKAGE_KEYS.includes(pkg) ? { package: pkg } : {}), ...(vt ? { video_type: vt } : {}), ...(other ? { video_type_other: other } : {}) }, errors }
}

/** Link do WhatsApp com a mensagem pronta (o dono só aperta enviar). Número do Brasil sem DDI ganha 55; com "+" fica como está. */
export function waLink(phone: string, text: string): string {
  let d = phone.replace(/\D/g, '')
  if (!phone.trim().startsWith('+') && (d.length === 10 || d.length === 11)) d = `55${d}`
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`
}

// ── E-mails automáticos (só texto; o envio e o registro ficam no servidor) ─────────────────────────────────────
export type EmailKind = 'started' | 'paid' | 'delivered'
export function emailFor(kind: EmailKind, lang: FLang, v: { name: string; link: string; pkg?: PackageKey; due?: Date }): { subject: string; text: string } {
  const first = v.name.split(' ')[0] || v.name
  const pkgName = v.pkg ? PACKAGES[v.pkg].name[lang] : ''
  const dueTxt = v.due ? v.due.toLocaleDateString(lang === 'en' ? 'en-US' : 'pt-BR', { timeZone: 'America/Sao_Paulo' }) : ''
  if (lang === 'en') {
    if (kind === 'started') return { subject: 'Your request has started — pick up where you left off', text: `Hi ${first},\n\nYour business presentation video request has started.\nAnswer the briefing whenever you like — everything is saved automatically:\n${v.link}\n\nSales Boost` }
    if (kind === 'paid') return { subject: 'Payment confirmed — your video is in our queue', text: `Hi ${first},\n\nWe received your payment for the ${pkgName}.\nYour video will be ready within ${DELIVERY_BUSINESS_DAYS} business days (by ${dueTxt}). Follow it here:\n${v.link}\n\nSales Boost` }
    return { subject: 'Your video is ready', text: `Hi ${first},\n\nYour business presentation video is ready. Watch and download it here:\n${v.link}\n\nSales Boost` }
  }
  if (kind === 'started') return { subject: 'Sua solicitação foi iniciada — continue de onde parou', text: `Olá, ${first}!\n\nSua solicitação de apresentação comercial em vídeo foi iniciada.\nResponda o briefing quando quiser — tudo fica salvo automaticamente:\n${v.link}\n\nSales Boost` }
  if (kind === 'paid') return { subject: 'Pagamento confirmado — seu vídeo entrou na fila', text: `Olá, ${first}!\n\nRecebemos o pagamento da ${pkgName}.\nSeu vídeo fica pronto em até ${DELIVERY_BUSINESS_DAYS} dias úteis (até ${dueTxt}). Acompanhe por aqui:\n${v.link}\n\nSales Boost` }
  return { subject: 'Seu vídeo está pronto', text: `Olá, ${first}!\n\nSua apresentação comercial em vídeo está pronta. Assista e baixe aqui:\n${v.link}\n\nSales Boost` }
}

/** Quanto do briefing está preenchido (obrigatórios contam o dobro). Para a barra "Briefing 65% concluído" e o CRM. */
export function briefingPercent(answers: Record<string, unknown>, fields: { key: string; required?: boolean; type: string; onlyFor?: string[] }[]): number {
  // Perguntas de outro tipo de vídeo não contam (07/12 (2)).
  const fs = fields.filter(f => f.type !== 'confirm' && (!f.onlyFor || f.onlyFor.includes(String(answers.video_type ?? ''))))
  const total = fs.reduce((a, f) => a + (f.required ? 2 : 1), 0)
  const filled = (v: unknown) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && String(v).trim() !== '')
  const got = fs.reduce((a, f) => a + (filled(answers[f.key]) ? (f.required ? 2 : 1) : 0), 0)
  return total ? Math.round((got / total) * 100) : 0
}

// ── Entrega do arquivo final (dono, 07/12) ──────────────────────────────────────────────────────────────────────
// O dono envia o arquivo ORIGINAL para o cofre privado (bucket `entregas`), aprova e entrega. O cliente baixa o mesmo
// arquivo, byte por byte (sem recompressão), por um link temporário. Link https externo continua como plano B.
export const DELIVERY_MAX_BYTES = 50 * 1024 * 1024
export const DELIVERY_MIMES: Record<string, 'mp4' | 'mov'> = { 'video/mp4': 'mp4', 'video/quicktime': 'mov' }
/** null = ok; senão o motivo em português simples. */
export function deliveryFileProblem(mime: unknown, bytes: unknown): string | null {
  if (typeof mime !== 'string' || !DELIVERY_MIMES[mime]) return 'Envie um vídeo MP4 ou MOV.'
  const n = Number(bytes)
  if (!Number.isFinite(n) || n <= 0) return 'Arquivo vazio.'
  if (n > DELIVERY_MAX_BYTES) return 'Arquivo acima de 50 MB: use o link (plano B).'
  return null
}
/** Caminho no cofre: <pedido>/<carimbo>.<ext> — o servidor só aceita caminho do próprio pedido. */
export const deliveryPath = (requestId: string, stamp: number, ext: 'mp4' | 'mov') => `${requestId}/${stamp}.${ext}`
export const deliveryPathOk = (path: unknown, requestId: string): path is string =>
  typeof path === 'string' && new RegExp(`^${requestId.replace(/[^0-9a-f-]/gi, '')}/\\d{10,14}\\.(mp4|mov)$`).test(path)
/** Nome bonito do arquivo baixado: Empresa-SalesBoost-60s.mp4 (só letras, números e hífen). */
export function deliveryFileName(company: string, pkg: PackageKey | null, ext: string): string {
  const base = company.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'Video'
  return `${base}-SalesBoost${pkg ? `-${PACKAGES[pkg].seconds}s` : ''}.${ext === 'mov' ? 'mov' : 'mp4'}`
}
/** "48,2 MB · 1080×1920 · 0:58" para a tela. */
export function deliveryInfo(bytes: number | null, meta: { width?: number; height?: number; duration?: number } | null): string {
  const parts: string[] = []
  if (bytes) parts.push(`${(bytes / 1048576).toFixed(1).replace('.', ',')} MB`)
  if (meta?.width && meta?.height) parts.push(`${meta.width}×${meta.height}`)
  if (meta?.duration) { const s = Math.round(meta.duration); parts.push(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`) }
  return parts.join(' · ')
}

// ── Revisões (dono, 07/12 (2)) ──────────────────────────────────────────────────────────────────────────────────
// 1 rodada incluída: ajustes de texto, cor ou troca de imagem, entregue em até 2 dias úteis. Mudar o roteiro é pedido
// novo. O pedido continua "Entregue"; a revisão vive em colunas próprias. Durante a revisão, o arquivo novo fica
// "pendente" (o cliente continua vendo o vídeo anterior) até o dono entregar a revisão.
export const REVISIONS_INCLUDED = 1
export const REVISION_BUSINESS_DAYS = 2
export interface RevisionFields { status: string; revision_requested_at?: string | null; revision_delivered_at?: string | null }
export type RevisionState = 'none' | 'open' | 'done'
export const revisionState = (r: RevisionFields): RevisionState => (!r.revision_requested_at ? 'none' : r.revision_delivered_at ? 'done' : 'open')
/** O cliente pode pedir a revisão: vídeo entregue e a rodada incluída ainda não usada. */
export const canRequestRevision = (r: RevisionFields) => r.status === 'delivered' && revisionState(r) === 'none'
export function validateRevision(raw: unknown): { text: string | null; error: string | null } {
  const t = typeof raw === 'string' ? raw.trim() : ''
  if (t.length < 10) return { text: null, error: 'Descreva o ajuste (pelo menos 10 letras).' }
  return { text: t.slice(0, 1500), error: null }
}
export const REVISION_RULE: Record<FLang, string> = {
  pt: `Inclui ${REVISIONS_INCLUDED} rodada de ajustes: texto, cor ou troca de imagem, entregue em até ${REVISION_BUSINESS_DAYS} dias úteis. Mudar o roteiro é um pedido novo.`,
  en: `Includes ${REVISIONS_INCLUDED} round of adjustments: text, color or image swap, delivered within ${REVISION_BUSINESS_DAYS} business days. Changing the storyboard is a new order.`,
}
