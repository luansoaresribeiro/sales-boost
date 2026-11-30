// Conexão com a Meta DESLIGADA (dono, 30/11 (6): "não utilizaríamos conexão Meta mais e nada que saia da plataforma").
// Interruptor feature_flags.meta_enabled — sem a linha = ligado (comportamento antigo); a virada grava enabled=false.
// Nada é apagado: tokens, conexões e código ficam guardados; religar o interruptor volta tudo.
// Cada função da Meta chama metaOffResponse() no começo:
//  - 'json'     (botão/tela): 409 com texto claro;
//  - 'redirect' (volta do login da Meta no navegador): leva para Configurações com ?meta=off;
//  - 'webhook'  (a Meta chamando): GET de verificação segue; POST responde 200 e ignora (a Meta não fica reenviando);
//  - 'cron'     (coleta agendada): 200 e pula.
// Teste: scripts/test-meta-off.mjs.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { metaOffDecision, type MetaGate } from './metaOffRule.ts'
export { metaOffDecision, type MetaGate }

export const META_OFF = {
  code: 'meta_off',
  pt: 'A conexão com a Meta (Instagram, WhatsApp e anúncios) foi desligada. O Sales Boost agora gera vídeos e criativos para você baixar e usar onde quiser.',
  en: 'The Meta connection (Instagram, WhatsApp and ads) was turned off. Sales Boost now generates videos and creatives for you to download and use anywhere.',
} as const

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }

// deno-lint-ignore no-explicit-any
export async function isMetaOn(admin?: any): Promise<boolean> {
  try {
    const db = admin ?? createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data } = await db.from('feature_flags').select('enabled').eq('key', 'meta_enabled').maybeSingle()
    return (data as { enabled?: unknown } | null)?.enabled !== false
  } catch {
    return true
  }
}

/** Resposta pronta quando a Meta está desligada, ou null para seguir. */
export async function metaOffResponse(req: Request, gate: MetaGate): Promise<Response | null> {
  if (req.method === 'OPTIONS') return null
  const d = metaOffDecision(await isMetaOn(), gate, req.method)
  if (d === 'pass') return null
  if (d === 'ignore') return new Response(JSON.stringify({ ok: true, skipped: META_OFF.code }), { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } })
  if (d === 'redirect') {
    const site = Deno.env.get('SITE_URL') ?? 'https://getsaleboost.com'
    return new Response(null, { status: 302, headers: { Location: `${site}/dashboard/configuracoes?meta=off` } })
  }
  return new Response(JSON.stringify({ error: META_OFF.pt, code: META_OFF.code }), { status: 409, headers: { ...cors, 'Content-Type': 'application/json' } })
}
