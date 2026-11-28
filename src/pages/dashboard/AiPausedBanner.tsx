import { useLang } from '../../contexts/LanguageContext'
import { useAiPaused } from '../../lib/useAiPaused'

// Item 1 da estratégia (dono, 23/11): quando a IA para (crédito da Anthropic zerado ou chave recusada), o
// platform-monitor liga feature_flags.ai_paused e o cliente vê esta faixa em vez de silêncio. Some quando volta.
// Texto revisto em 28/11 (a A3 leu a promessa de volta automática): não promete volta automática e diz o que continua funcionando —
// publicar o que já foi aprovado não usa IA (agent-actions / publish-instagram).
const TX = {
  pt: 'A criação de posts novos está pausada por um problema nosso, já sendo resolvido. Seus posts aprovados e agendados continuam saindo normalmente.',
  en: 'Creating new posts is paused due to an issue on our side, already being fixed. Your approved and scheduled posts keep going out normally.',
}

export function AiPausedBanner() {
  const { lang } = useLang()
  const paused = useAiPaused()
  if (!paused) return null
  return (
    <div role="status" style={{ padding: '9px 16px', background: 'rgba(248,113,113,0.14)', borderBottom: '1px solid rgba(248,113,113,0.4)', fontSize: '12.5px', color: 'white', textAlign: 'center', lineHeight: 1.4 }}>
      {TX[lang]}
    </div>
  )
}
