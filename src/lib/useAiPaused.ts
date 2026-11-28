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
