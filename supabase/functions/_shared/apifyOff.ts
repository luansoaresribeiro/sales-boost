// Interruptor feature_flags.apify_enabled (dono, 30/11 (7)). Nada é apagado; religar volta tudo.
//  - função que só raspa (apify-sync, menções, concorrentes, mapa de concorrentes, ideias por hashtag): 200 "pulado";
//  - função mista (diagnóstico de mercado, marketing-ai): token vazio = mesma rota de "Apify indisponível".
// Teste: scripts/test-apify-off.mjs.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { apifyOn } from './apifyRule.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }

export async function isApifyOn(): Promise<boolean> {
  try {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data } = await db.from('feature_flags').select('enabled').eq('key', 'apify_enabled').maybeSingle()
    return apifyOn(data as { enabled?: unknown } | null)
  } catch {
    return true
  }
}

/** Token do Apify só com o interruptor ligado; desligado = '' (as funções tratam como indisponível). */
export async function apifyTokenIfOn(): Promise<string> {
  return (await isApifyOn()) ? (Deno.env.get('APIFY_TOKEN') ?? '').trim() : ''
}

/** Para funções que só raspam: resposta pronta quando desligado, ou null para seguir. */
export async function apifyOffResponse(req: Request): Promise<Response | null> {
  if (req.method === 'OPTIONS' || await isApifyOn()) return null
  return new Response(JSON.stringify({ ok: true, skipped: 'apify_off' }), { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } })
}
