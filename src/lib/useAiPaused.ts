import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// IA pausada (feature_flags.ai_paused, ligado pelo platform-monitor quando a Anthropic recusa por crédito/chave).
// Uma leitura a cada 5 min. A faixa do painel e os botões de "Gerar agora" usam o mesmo valor; o servidor também
// recusa (503 ai_paused), então a tela nunca diz "gerando" com a IA parada.
export function useAiPaused(): boolean {
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    let alive = true
    const load = () => supabase.from('feature_flags').select('enabled').eq('key', 'ai_paused').maybeSingle()
      .then(({ data }) => { if (alive) setPaused(!!(data as { enabled?: boolean } | null)?.enabled) })
    load()
    const id = setInterval(load, 5 * 60 * 1000)
    return () => { alive = false; clearInterval(id) }
  }, [])
  return paused
}

/** Texto curto ao lado do botão desligado. */
export const AI_PAUSED_SHORT = {
  pt: 'Pausado: a criação de posts novos volta assim que resolvermos. Nada foi cobrado.',
  en: 'Paused: creating new posts resumes as soon as we fix it. Nothing was charged.',
} as const

// Tour e mobiliar pausados por falta de saldo no Higgsfield (feature_flags.video_paused, ligado pelo servidor quando o
// Higgsfield recusa por saldo). A pausa vale por 6 h a partir da recusa — mesma regra de _shared/videoCredit.ts.
export const VIDEO_PAUSE_HOURS = 6
export function useVideoPaused(): boolean {
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    let alive = true
    const load = () => supabase.from('feature_flags').select('enabled, updated_at').eq('key', 'video_paused').maybeSingle()
      .then(({ data }) => {
        const r = data as { enabled?: boolean; updated_at?: string } | null
        const at = r?.updated_at ? Date.parse(r.updated_at) : NaN
        if (alive) setPaused(!!r?.enabled && Number.isFinite(at) && Date.now() - at < VIDEO_PAUSE_HOURS * 3600_000)
      })
    load()
    const id = setInterval(load, 5 * 60 * 1000)
    return () => { alive = false; clearInterval(id) }
  }, [])
  return paused
}

export const VIDEO_PAUSED_SHORT = {
  pt: 'O tour e o mobiliar estão pausados por um problema nosso, já sendo resolvido. Nada foi cobrado. Tente de novo mais tarde.',
  en: 'Tour and furnishing are paused due to an issue on our side, already being fixed. Nothing was charged. Please try again later.',
} as const

// Posts diários e publicação (dono, 30/11 (5)): desligados pelo interruptor feature_flags.content_posts. Sem a linha =
// ligado (mesma regra do servidor, _shared/contentPosts.ts). O menu esconde Aprovações quando está desligado.
export function useContentPostsOn(): boolean {
  const [on, setOn] = useState(true)
  useEffect(() => {
    let alive = true
    void supabase.from('feature_flags').select('enabled').eq('key', 'content_posts').maybeSingle()
      .then(({ data }) => { if (alive) setOn((data as { enabled?: boolean } | null)?.enabled !== false) })
    return () => { alive = false }
  }, [])
  return on
}

// Conexão com a Meta (dono, 30/11 (6)): desligada pelo interruptor feature_flags.meta_enabled. Sem a linha = ligada
// (mesma regra do servidor, _shared/metaOff.ts). O menu tira a Campanha e Configurações mostra o aviso.
export function useMetaOn(): boolean {
  const [on, setOn] = useState(true)
  useEffect(() => {
    let alive = true
    void supabase.from('feature_flags').select('enabled').eq('key', 'meta_enabled').maybeSingle()
      .then(({ data }) => { if (alive) setOn((data as { enabled?: boolean } | null)?.enabled !== false) })
    return () => { alive = false }
  }, [])
  return on
}
