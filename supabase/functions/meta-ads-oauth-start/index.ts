/**
 * meta-ads-oauth-start — conecta a conta de anuncios da Meta (Marketing API).
 * Usa Facebook Login com META_APP_ID. Pede leitura de anuncios.
 */
import { metaOffResponse } from '../_shared/metaOff.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { ownerOfCompany, signState, stateSecret } from '../_shared/oauthState.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const SCOPES = ['ads_read', 'business_management']

Deno.serve(async (req) => {
  { const metaOff = await metaOffResponse(req, 'redirect'); if (metaOff) return metaOff } // Meta desligada (dono, 30/11 (6))
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  // N1 (2026-11-11): o início exige o login do dono e confere que a empresa é dele. O link antigo
  // (GET ?company_id=, sem login) não funciona mais — a tela agora pede o link por aqui (POST) e só então abre.
  if (req.method !== 'POST') return json({ error: 'Atualize a página e clique em Conectar de novo.' }, 400)
  const body = await req.json().catch(() => ({})) as { company_id?: unknown }
  const owner = await ownerOfCompany(req, createClient, body.company_id)
  if ('error' in owner) return json({ error: owner.error }, owner.status)

  const appId = Deno.env.get('META_APP_ID')
  if (!appId) return json({ error: 'META_APP_ID not configured' }, 500)

  const redirectUri = `${Deno.env.get('SUPABASE_URL')}/functions/v1/meta-ads-oauth-callback`
  const state = await signState(stateSecret(), { companyId: owner.companyId, userId: owner.userId, provider: 'meta_ads' })

  const authUrl = new URL('https://www.facebook.com/v21.0/dialog/oauth')
  authUrl.searchParams.set('client_id', appId)
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('scope', SCOPES.join(','))
  authUrl.searchParams.set('state', state)

  return json({ url: authUrl.toString() })
})

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}
