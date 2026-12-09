// Abre o tour do espaço e grava sozinho (autosave ~1 s depois da última mudança), com conferência de versão: se outra
// aba gravou antes, avisa em vez de sobrescrever. Fotos sem medida são medidas no navegador em segundo plano.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { validateDraft, type Readiness, type TourDraft } from '../../../lib/tourIntake'
import { measurePhoto } from './photoCheck'
import { SUPABASE_URL } from './ui'

export type SaveState = 'idle' | 'saving' | 'saved' | 'error' | 'conflict'
export interface Project { id: string; status: string; step: string; version: number; config_version: number; share_token?: string | null }
export interface NewPhoto { url: string; path: string; ambiente: string }

export function useTourDraft(itemId: string) {
  const { session } = useAuth()
  const [draft, setDraftState] = useState<TourDraft | null>(null)
  const [project, setProject] = useState<Project | null>(null)
  const [spaceTitle, setSpaceTitle] = useState('')
  const [newPhotos, setNewPhotos] = useState<NewPhoto[]>([])
  const [save, setSave] = useState<SaveState>('idle')
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const version = useRef(0)
  const step = useRef('visao')
  const pending = useRef<TourDraft | null>(null)
  const timer = useRef<number | null>(null)
  const inFlight = useRef(false)

  const call = useCallback(async (body: Record<string, unknown>) => {
    const r = await fetch(`${SUPABASE_URL}/functions/v1/tour-intake`, { method: 'POST', headers: { Authorization: `Bearer ${session?.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ item_id: itemId, ...body }) })
    const d = await r.json().catch(() => ({ ok: false, error: 'Sem resposta do servidor.' }))
    return { status: r.status, ...d } as Record<string, unknown> & { ok: boolean; status: number; error?: string; code?: string }
  }, [session?.access_token, itemId])

  const flush = useCallback(async () => {
    if (inFlight.current || !pending.current) return
    inFlight.current = true
    const d = pending.current
    pending.current = null
    setSave('saving')
    const r = await call({ action: 'save', version: version.current, step: step.current, draft: d }).catch(() => ({ ok: false, status: 0 }) as { ok: boolean; status: number; code?: string; version?: number })
    inFlight.current = false
    if (r.ok) { version.current = Number(r.version); setSave('saved'); setProject(p => p && { ...p, version: version.current, status: 'draft' }) }
    else if (r.code === 'conflict') setSave('conflict')
    else { setSave('error'); pending.current = pending.current ?? d } // tenta de novo na próxima mudança
    if (pending.current && r.ok) void flush()
  }, [call])

  const setDraft = useCallback((next: TourDraft | ((d: TourDraft) => TourDraft)) => {
    setDraftState(cur => {
      if (!cur) return cur
      const d = typeof next === 'function' ? next(cur) : next
      pending.current = d
      if (timer.current) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => { void flush() }, 900)
      return d
    })
  }, [flush])

  const setStep = useCallback((s: string) => { step.current = s }, [])

  useEffect(() => {
    if (!session) return
    let alive = true
    void call({ action: 'get' }).then(r => {
      if (!alive) return
      if (!r.ok) { setLoadErr(String(r.error ?? 'Não consegui abrir o tour.')); return }
      const p = r.project as Project
      version.current = p.version; step.current = p.step
      setProject(p); setDraftState(r.draft as TourDraft); setNewPhotos((r.new_photos as NewPhoto[]) ?? [])
      setSpaceTitle(String((r.space as { title?: string })?.title ?? ''))
    })
    return () => { alive = false }
  }, [session, call])

  // Mede em segundo plano as fotos que ainda não têm medida (fotos vindas da aba Espaços).
  const measuring = useRef(false)
  useEffect(() => {
    if (!draft || measuring.current) return
    const todo = draft.photos.filter(p => !p.quality)
    if (!todo.length) return
    measuring.current = true
    void (async () => {
      const got: Record<string, NonNullable<TourDraft['photos'][number]['quality']>> = {}
      for (const p of todo) { const q = await measurePhoto(p.url); if (q) got[p.id] = q }
      measuring.current = false
      if (Object.keys(got).length) setDraft(d => ({ ...d, photos: d.photos.map(p => got[p.id] ? { ...p, quality: got[p.id] } : p) }))
    })()
  }, [draft, setDraft])

  // Antes de fechar a aba com mudança não gravada, grava.
  useEffect(() => {
    const h = () => { if (pending.current) void flush() }
    window.addEventListener('beforeunload', h)
    return () => { window.removeEventListener('beforeunload', h); h() }
  }, [flush])

  const readiness: Readiness | null = draft ? validateDraft(draft) : null

  const lock = useCallback(async () => {
    if (timer.current) window.clearTimeout(timer.current)
    for (let i = 0; i < 40 && (pending.current || inFlight.current); i++) { await flush(); await new Promise(r => setTimeout(r, 150)) }
    if (pending.current) return { ok: false, status: 0, error: 'Não consegui salvar as últimas mudanças. Tente de novo.' }
    return call({ action: 'lock', version: version.current })
  }, [call, flush])

  // Tour interativo (09/12): publica pelo que está salvo (grava antes o que falta).
  const publish = useCallback(async (on: boolean) => {
    if (timer.current) window.clearTimeout(timer.current)
    for (let i = 0; i < 40 && (pending.current || inFlight.current); i++) { await flush(); await new Promise(r => setTimeout(r, 150)) }
    const r = await call({ action: on ? 'publish' : 'unpublish' })
    if (r.ok) setProject(p => p && { ...p, share_token: on ? String(r.token) : null })
    return r
  }, [call, flush])

  return { draft, setDraft, project, setProject, publish, spaceTitle, newPhotos, setNewPhotos, save, loadErr, readiness, setStep, lock }
}
