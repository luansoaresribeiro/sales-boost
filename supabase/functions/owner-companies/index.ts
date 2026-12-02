/**
 * owner-companies — Lista TODOS os usuários registrados (com ou sem empresa)
 * Usado pelo painel do dono para monitorar cadastros e conceder trial.
 * Modelo novo (dono, 02/12): cada cliente traz `studio` (plano, vídeos, criativos, downloads, nível, avulsos) e a resposta
 * traz `overview` (receita do mês, assinantes, vídeos do mês) e `flags` (interruptores) — regra em _shared/ownerStudio.ts.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { companyStudio, overview } from '../_shared/ownerStudio.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Unauthorized' }, 401)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey    = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? anonKey

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: { user }, error: userErr } = await userClient.auth.getUser()
    if (userErr || !user) return json({ error: 'Unauthorized' }, 401)

    const admin = createClient(supabaseUrl, serviceKey)

    const { data: roleRow } = await admin.from('user_roles').select('role').eq('email', user.email!).maybeSingle()
    if (roleRow?.role !== 'owner') return json({ error: 'Forbidden' }, 403)

    const { data: { users }, error: usersErr } = await admin.auth.admin.listUsers({ perPage: 200 })
    if (usersErr) return json({ error: usersErr.message }, 500)

    const { data: companies } = await admin
      .from('companies')
      .select('id, user_id, business_name, business_type, profile_type, city, website_url, plan, active, created_at, trial_expires_at, trial_cancelled_at, stripe_subscription_id, subscription_status, current_period_end, manual_access, access_blocked_at, agent_enabled, delete_protected')

    const companyByUserId = Object.fromEntries((companies ?? []).map(c => [c.user_id, c]))
    // Estúdio e receita (dono, 02/12): só linhas prontas/pagas; poucas colunas.
    const [tours, staging, creatives, downloads, addons, flags] = await Promise.all([
      admin.from('video_tours').select('company_id, created_at').eq('kind', 'plan').eq('status', 'completed').limit(5000),
      admin.from('virtual_staging').select('company_id, created_at').eq('video_status', 'completed').limit(5000),
      admin.from('offer_creatives').select('company_id, created_at, downloaded_at').limit(5000),
      admin.from('progress_events').select('company_id, created_at').eq('event_type', 'video_downloaded').limit(5000),
      admin.from('addon_purchases').select('company_id, status, amount_cents, created_at').limit(5000),
      admin.from('feature_flags').select('key, enabled'),
    ])
    const rows = { tours: tours.data ?? [], staging: staging.data ?? [], creatives: creatives.data ?? [], downloads: downloads.data ?? [], addons: addons.data ?? [] }
    const now = new Date()
    const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    // Logins de dono/admin nunca podem ser excluídos pelo painel.
    const { data: roles } = await admin.from('user_roles').select('email, role').neq('role', 'client')
    const staff = new Set((roles ?? []).map(r => String(r.email).toLowerCase()))

    // Mesma prioridade de company_access_status (SQL): bloqueio > pago >
    // trial > manual. Calculado aqui em vez de N chamadas RPC porque já
    // temos todas as empresas em memória (lista completa, não por id).
    const result = users
      .filter(u => u.email !== user.email)
      .map(u => {
        const co = companyByUserId[u.id]
        const trialExp = co?.trial_expires_at ? new Date(co.trial_expires_at) : null
        const trialActive = !!trialExp && !co?.trial_cancelled_at && trialExp > new Date()
        const hasPaid = !!co && ['active', 'trialing'].includes(co.subscription_status ?? '')
        const blocked = !!co?.access_blocked_at
        const source = blocked ? 'blocked' : hasPaid ? 'paid' : trialActive ? 'trial' : co?.manual_access ? 'manual' : 'none'
        const statusLabel = !co ? null
          : blocked ? 'Suspended'
          : hasPaid ? 'Active'
          : trialActive ? 'Trial'
          : co.manual_access ? 'Active'
          : co.trial_cancelled_at ? 'Cancelled'
          : 'Expired'
        return {
          user_id: u.id,
          user_email: u.email ?? '',
          user_created_at: u.created_at,
          id: co?.id ?? null,
          business_name: co?.business_name ?? null,
          business_type: co?.business_type ?? null,
          profile_type: co?.profile_type ?? null,
          city: co?.city ?? null,
          website_url: co?.website_url ?? null,
          plan: co?.plan ?? null,
          active: co?.active ?? null,
          created_at: co?.created_at ?? u.created_at,
          health_score: null,
          has_company: !!co,
          trial_expires_at: co?.trial_expires_at ?? null,
          current_period_end: co?.current_period_end ?? null,
          trial_active: trialActive,
          has_paid: hasPaid,
          access: source !== 'blocked' && source !== 'none',
          access_source: source,
          manual_access: !!co?.manual_access,
          access_status_label: statusLabel,
          agent_enabled: co?.agent_enabled ?? false,
          studio: co ? companyStudio(co, rows, monthStart) : null,
          // Exclusão em lote (painel do Owner): mesmas travas do owner-delete-company.
          delete_lock: !co ? (staff.has((u.email ?? '').toLowerCase()) ? 'login de dono/admin' : null)
            : co.delete_protected ? 'protegida'
            : (co.stripe_subscription_id || ['active', 'trialing', 'past_due'].includes(co.subscription_status ?? '')) ? 'tem assinatura paga'
            : co.manual_access ? 'tem acesso manual'
            : null,
        }
      })
      .sort((a, b) => new Date(b.user_created_at).getTime() - new Date(a.user_created_at).getTime())

    const flagMap = Object.fromEntries((flags.data ?? []).map(f => [f.key, f.enabled]))
    return json({ companies: result, overview: overview(companies ?? [], rows, monthStart, now.getTime()), flags: flagMap })
  } catch (err) {
    return json({ error: String(err) }, 500)
  }
})

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}
