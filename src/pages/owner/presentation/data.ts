// Dados do painel do dono (fase 1, 06/12): pedidos + histórico vindos de presentation-request `list`, e as ações do CRM.
// As contas são, por construção, só as de quem começou um pedido de apresentação.
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { type Answers } from '../../../lib/presentationForm'
import { type JobInput, type ProdStep, STEP_INFO, JOB_TOOLS, type JobTool } from '../../../lib/motionProduction'
import { DELIVERY_BUSINESS_DAYS, type Currency, type PackageKey, type Stage, waLink } from '../../../lib/presentationFlow'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string

export interface Req {
  id: string; company_id: string; status: Stage; answers: Answers; package: PackageKey | null; price_cents: number | null; currency?: Currency
  contact_name: string | null; contact_email: string | null; contact_whatsapp: string | null
  video_url: string | null; owner_note: string | null; paid_at: string | null; due_at: string | null; in_production_at: string | null
  delivered_at: string | null; cancelled_at: string | null; production_step: ProdStep | null; created_at: string; updated_at: string
  video_path?: string | null; video_bytes?: number | null; video_meta?: { width?: number; height?: number; duration?: number } | null
  video_play_url?: string | null; video_file_url?: string | null; video_file_name?: string | null
  revision_requested_at?: string | null; revision_text?: string | null; revision_due_at?: string | null; revision_delivered_at?: string | null
  pending_video_path?: string | null; pending_video_bytes?: number | null; pending_video_meta?: { width?: number; height?: number; duration?: number } | null; pending_play_url?: string | null
  storyboard?: import('../../../lib/motionLibrary').Storyboard | null; storyboard_status?: 'proposed' | 'approved' | 'changes' | null; storyboard_note?: string | null
  agent_status?: 'queued' | 'running' | 'blocked' | 'done' | null; agent_note?: string | null; agent_updated_at?: string | null
  origin: Record<string, string> | null; companies: { business_name: string | null } | null
}
export interface Job {
  id: string; request_id: string; step: ProdStep; tool: JobTool; scene: string | null; ref: string | null; credits: number
  status: 'running' | 'ok' | 'failed' | 'redo'; url: string | null; note: string | null; is_final?: boolean; created_at: string; updated_at: string
}
export interface Ev { id: string; request_id: string; kind: 'stage' | 'email' | 'payment' | 'note' | 'system'; detail: Record<string, unknown>; created_at: string }

export function usePresentationData() {
  const { session } = useAuth()
  const [requests, setRequests] = useState<Req[] | null>(null)
  const [events, setEvents] = useState<Ev[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [error, setError] = useState('')
  const call = useCallback(async (body: Record<string, unknown>): Promise<Record<string, unknown> | null> => {
    if (!session) return null
    const r = await fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    const d = await r?.json().catch(() => ({})) as Record<string, unknown> | undefined
    if (!r?.ok) { setError(String(d?.error ?? 'Não consegui falar com o servidor.')); return null }
    setError(''); return d ?? {}
  }, [session])
  const reload = useCallback(async () => {
    const d = await call({ action: 'list' })
    if (d) { setRequests((d.requests as Req[]) ?? []); setEvents((d.events as Ev[]) ?? []); setJobs(((d.jobs as Job[]) ?? []).map(j => ({ ...j, credits: Number(j.credits) || 0 }))) }
  }, [call])
  useEffect(() => {
    void reload()
    const t = setInterval(() => { void reload() }, 60_000) // o CRM se atualiza sozinho a cada minuto
    return () => clearInterval(t)
  }, [reload])
  const setStage = async (id: string, to: Stage, extra: { video_url?: string; note?: string } = {}) => { const d = await call({ action: 'stage', id, to, ...extra }); if (d) await reload(); return !!d }
  const addNote = async (id: string, text: string) => { const d = await call({ action: 'note', id, text }); if (d) await reload(); return !!d }
  const setStep = async (id: string, step: ProdStep) => { const d = await call({ action: 'step', id, step }); if (d) await reload(); return !!d }
  const addJob = async (id: string, job: Partial<JobInput>) => { const d = await call({ action: 'job', id, job }); if (d) await reload(); return !!d }
  const updateJob = async (jobId: string, job: Partial<JobInput>) => { const d = await call({ action: 'job_update', job_id: jobId, job }); if (d) await reload(); return !!d }
  /** Arquivo final ORIGINAL → cofre privado (link de envio assinado pelo servidor) → liga ao pedido. Sem recompressão. */
  const uploadFinal = async (id: string, file: File, meta: { width?: number; height?: number; duration?: number }, onProgress: (p: number) => void) => {
    const d = await call({ action: 'upload_url', id, mime: file.type, bytes: file.size })
    if (!d) return false
    const ok = await new Promise<boolean>(resolve => {
      const xhr = new XMLHttpRequest()
      xhr.open('PUT', `${SUPABASE_URL}/storage/v1/object/upload/sign/entregas/${String(d.path)}?token=${encodeURIComponent(String(d.token))}`)
      xhr.setRequestHeader('x-upsert', 'false')
      xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress(e.loaded / e.total) }
      xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300)
      xhr.onerror = () => resolve(false)
      const fd = new FormData(); fd.append('cacheControl', '3600'); fd.append('', file)
      xhr.send(fd)
    })
    if (!ok) { setError('O envio do arquivo falhou. Tente de novo.'); return false }
    const a = await call({ action: 'attach', id, path: d.path, meta })
    if (a) await reload()
    return !!a
  }
  /** "Usar como vídeo final": o servidor copia o resultado do Higgsfield para o cofre (o dono não baixa nem envia nada). */
  const pickJobAsFinal = async (id: string, jobId: string, url: string) => {
    const meta = await readVideoMeta(url)
    const d = await call({ action: 'use_job', id, job_id: jobId, meta })
    if (d) await reload()
    return !!d
  }
  const revisionDone = async (id: string, extra: { video_url?: string; note?: string }) => { const d = await call({ action: 'revision_done', id, ...extra }); if (d) await reload(); return !!d }
  const saveClientNote = async (id: string, text: string) => { const d = await call({ action: 'client_note', id, text }); if (d) await reload(); return !!d }
  const reviewStoryboard = async (id: string, decision: 'approve' | 'changes', note = '') => { const d = await call({ action: 'storyboard_review', id, decision, note }); if (d) await reload(); return !!d }
  return { requests, events, jobs, error, reload, setStage, addNote, setStep, addJob, updateJob, uploadFinal, pickJobAsFinal, revisionDone, reviewStoryboard, saveClientNote }
}
export type PresentationData = ReturnType<typeof usePresentationData>

export const nameOf = (r: Req) => String(r.answers.business_name ?? r.companies?.business_name ?? r.contact_name ?? '—')
export const firstName = (r: Req) => (r.contact_name ?? '').split(' ')[0] || 'tudo bem'

/** Mensagem pronta do WhatsApp para cada etapa (o dono só aperta enviar). */
export function whatsFor(r: Req, stage: Stage): string | null {
  if (!r.contact_whatsapp) return null
  const n = firstName(r)
  const due = r.due_at ? new Date(r.due_at).toLocaleDateString('pt-BR') : ''
  const text = {
    started: `Oi, ${n}! Aqui é da Sales Boost. Vi que você começou o pedido da apresentação em vídeo da ${nameOf(r)}. Posso te ajudar a terminar o briefing?`,
    briefing_done: `Oi, ${n}! Seu briefing da ${nameOf(r)} ficou ótimo. Falta só o pagamento para começarmos o vídeo. Ficou alguma dúvida?`,
    paid: `Oi, ${n}! Recebemos o seu pagamento e já estamos com o vídeo da ${nameOf(r)}. Prazo de entrega: até ${due}. Qualquer coisa, é só chamar aqui.`,
    in_production: `Oi, ${n}! O vídeo da ${nameOf(r)} está em produção e fica pronto até ${due}.`,
    delivered: `Oi, ${n}! O vídeo da ${nameOf(r)} está pronto no seu painel. O que achou?`,
    cancelled: `Oi, ${n}! Aqui é da Sales Boost, sobre o seu pedido da ${nameOf(r)}.`,
  } as Partial<Record<Stage, string>>
  return waLink(r.contact_whatsapp, text[stage] ?? text.cancelled!)
}

/** Linha do histórico em português simples. */
export function eventLine(e: Ev): string {
  const d = e.detail ?? {}
  const label: Record<string, string> = { started: 'Começou', briefing_done: 'Briefing completo', paid: 'Pagou', in_production: 'Em produção', delivered: 'Entregue', cancelled: 'Cancelado' }
  if (e.kind === 'stage') return `${label[String(d.to)] ?? String(d.to)}${d.by ? ` · por ${String(d.by)}` : ''}`
  if (e.kind === 'payment') return `💰 Pagamento R$ ${(Number(d.amount_cents ?? 0) / 100).toFixed(2).replace('.', ',')}`
  if (e.kind === 'email') return `✉️ E-mail "${String(d.subject ?? d.kind)}" ${d.ok ? 'enviado' : `não enviado (${String(d.reason ?? 'erro')})`}`
  if (e.kind === 'note') return `📝 ${String(d.text ?? '')}`
  if (d.production_step) return `🎬 Linha de produção: ${STEP_INFO[d.production_step as ProdStep]?.label ?? String(d.production_step)}`
  if (d.job) return `🎞 Pedido ao Higgsfield: ${JOB_TOOLS[d.job as JobTool] ?? String(d.job)}${d.scene ? ` · ${String(d.scene)}` : ''}${Number(d.credits) ? ` · ${String(d.credits)} créditos` : ''}`
  if (d.storyboard) return d.storyboard === 'proposed' ? '🗒 Storyboard pronto para você aprovar' : d.storyboard === 'approved' ? '✅ Storyboard aprovado' : `✏️ Ajuste pedido no storyboard: ${String(d.note ?? '').slice(0, 120)}`
  if (d.revision_requested) return `✏️ Cliente pediu revisão: ${String(d.text ?? '').slice(0, 140)}`
  if (d.revision_delivered) return '✅ Revisão entregue'
  if (d.file_attached) return `📦 Arquivo final enviado${d.bytes ? ` (${(Number(d.bytes) / 1048576).toFixed(1).replace('.', ',')} MB)` : ''}`
  if (d.checkout_opened) return `🧾 Abriu o pagamento (${String(d.checkout_opened)} s)`
  return JSON.stringify(d).slice(0, 120)
}

export const DUE_COLOR = { none: '#BABABA', ok: '#4ade80', soon: '#FBBF24', today: '#FB923C', late: '#f87171' } as const
export const DUE_TEXT = { none: '', ok: 'no prazo', soon: 'vence em breve', today: 'vence hoje', late: 'atrasado' } as const
export { DELIVERY_BUSINESS_DAYS }

/** Largura de celular (o painel do dono reorganiza: abas roláveis, CRM em lista por etapa, fichas em tela cheia). */
export function useNarrow(px = 760): boolean {
  const q = `(max-width: ${px}px)`
  const [n, setN] = useState(() => { try { return matchMedia(q).matches } catch { return false } })
  useEffect(() => {
    let m: MediaQueryList
    try { m = matchMedia(q) } catch { return }
    const on = () => setN(m.matches)
    m.addEventListener('change', on); return () => m.removeEventListener('change', on)
  }, [q])
  return n
}

/** Largura, altura e duração de um vídeo (arquivo local ou link), lidas pelo navegador — nada é recomprimido. */
export function readVideoMeta(src: File | string): Promise<{ width?: number; height?: number; duration?: number }> {
  return new Promise(resolve => {
    const v = document.createElement('video'); const url = typeof src === 'string' ? src : URL.createObjectURL(src)
    let ended = false
    const done = (m: { width?: number; height?: number; duration?: number }) => { if (ended) return; ended = true; if (typeof src !== 'string') URL.revokeObjectURL(url); v.removeAttribute('src'); resolve(m) }
    v.preload = 'metadata'; v.muted = true
    v.onloadedmetadata = () => done({ width: v.videoWidth || undefined, height: v.videoHeight || undefined, duration: Number.isFinite(v.duration) ? v.duration : undefined })
    v.onerror = () => done({})
    setTimeout(() => done({}), 8000)
    v.src = url
  })
}
