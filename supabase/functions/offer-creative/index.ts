// Criativo de oferta (dono, 30/11 (8)): o corretor escolhe o imóvel e baixa uma imagem bonita de oferta — foto REAL de
// capa + tipo, bairro, quartos, m² e preço do cadastro, na marca da imobiliária. Nada sai da plataforma: o cliente baixa.
// Sem IA de imagem (regra 4: o texto é desenhado pelo render-format, template 'photo'); custo de fornecedor ~zero.
//
// Cobrança (decisão 30/11 (8)): R$ 9 avulso; assinante tem 1 por semana incluso e paga R$ 6 nos extras; o nível tira mais
// (checkout). Contas liberadas à mão / antigas não pagam por uso. Regra pura em _shared/offerCreative.ts.
//
// Ações (JWT do dono): status · create {item_id, format: feed|story, photo_url?} · downloaded {id}.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { hasPaidAccess, NEW_FLOW_FROM } from '../_shared/access.ts'
import { ADDON_REQUIRED_MESSAGE, addonStatus, claimAddon, releaseAddon } from '../_shared/addonCredit.ts'
import { type CatalogPhoto, type CoverRooms, pickCoverPhoto } from '../_shared/carouselOffer.ts'
import { CREATIVE_SIZES, type CreativeFormat, creativeFields, creativePayment, isoWeekStart, type OfferCreativeCfg } from '../_shared/offerCreative.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}

// deno-lint-ignore no-explicit-any
type Admin = any

async function loadBrand(admin: Admin, companyId: string, name: string) {
  const { data } = await admin.from('brand_dna').select('colors, kit, logo_url').eq('company_id', companyId).maybeSingle()
  const bd = data as { colors: string[] | null; kit: { colors?: { primary?: string[]; accent?: string[]; text?: string; bg?: string } } | null; logo_url: string | null } | null
  const c = bd?.kit?.colors
  return { primary: c?.primary?.[0] || bd?.colors?.[0] || '#FF6D29', accent: c?.accent?.[0], text: c?.text, bg: c?.bg, name: name || 'Marca', logoUrl: bd?.logo_url ?? undefined }
}

async function payState(admin: Admin, companyId: string) {
  const addon = await addonStatus(admin, companyId, 'creative', NEW_FLOW_FROM)
  const { data: acc } = await admin.from('companies').select('subscription_status').eq('id', companyId).maybeSingle()
  const member = (await hasPaidAccess(admin, companyId)) && ['active', 'trialing'].includes(String(acc?.subscription_status ?? ''))
  const { count } = await admin.from('offer_creatives').select('id', { count: 'exact', head: true })
    .eq('company_id', companyId).eq('paid_with', 'included').gte('created_at', isoWeekStart(new Date()).toISOString())
  const s = { blocked: addon.blocked, exempt: addon.exempt, member, includedUsedThisWeek: count ?? 0, credits: addon.available }
  return { ...s, pay: creativePayment(s), included_left: member ? Math.max(0, 1 - (count ?? 0)) : 0 }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const admin = createClient(supabaseUrl, serviceKey)

    const bearer = req.headers.get('Authorization') ?? ''
    if (!bearer) return json({ error: 'Unauthorized' }, 401)
    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: bearer } } })
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return json({ error: 'Unauthorized' }, 401)
    const { data: company } = await admin.from('companies').select('id, business_name, vertical_key, language').eq('user_id', user.id).maybeSingle()
    if (!company) return json({ error: 'Empresa não encontrada.' }, 404)
    const body = await req.json().catch(() => ({})) as Record<string, unknown>

    if (body.action === 'status') return json({ ok: true, ...(await payState(admin, company.id)) })

    if (body.action === 'downloaded') {
      const id = typeof body.id === 'string' ? body.id : ''
      await admin.from('offer_creatives').update({ downloaded_at: new Date().toISOString() }).eq('id', id).eq('company_id', company.id).is('downloaded_at', null)
      return json({ ok: true })
    }

    if (body.action !== 'create') return json({ error: 'Ação desconhecida.' }, 400)
    const format: CreativeFormat = body.format === 'story' ? 'story' : 'feed'
    const itemId = typeof body.item_id === 'string' ? body.item_id : ''
    const { data: item } = await admin.from('marketing_ai_knowledge').select('id, meta').eq('id', itemId).eq('company_id', company.id).eq('kind', 'product').maybeSingle()
    if (!item) return json({ error: 'Imóvel não encontrado.' }, 404)
    const meta = (item.meta ?? {}) as { photos?: CatalogPhoto[]; fields?: Record<string, unknown> }
    const photos = (meta.photos ?? []).filter(p => typeof p?.url === 'string')
    if (!photos.length) return json({ error: 'Este imóvel ainda não tem foto.' }, 400)

    const { data: pb } = await admin.from('vertical_playbooks').select('config').eq('key', company.vertical_key ?? 'generico').maybeSingle()
    const cfg = (pb?.config ?? {}) as { offer_creative?: OfferCreativeCfg; currency?: string; default_language?: string; tour?: { room_priority?: unknown; avoid_rooms?: unknown } }
    const lang = (company.language === 'en' || company.language === 'pt' ? company.language : cfg.default_language === 'en' ? 'en' : 'pt') as 'pt' | 'en'
    const fields = creativeFields(meta.fields ?? {}, cfg.offer_creative, { lang, currency: cfg.currency || 'R$' })
    if (!fields) return json({ error: lang === 'en' ? 'Add the type or neighborhood of this property first.' : 'Preencha o tipo ou o bairro do imóvel antes.' }, 400)

    // Foto: a escolhida (só uma das fotos REAIS do imóvel) ou a capa pelos cômodos da ficha.
    const arr = (v: unknown) => (Array.isArray(v) ? v.filter((y): y is string => typeof y === 'string' && !!y.trim()) : [])
    const rooms: CoverRooms | null = arr(cfg.tour?.room_priority).length || arr(cfg.tour?.avoid_rooms).length ? { priority: arr(cfg.tour?.room_priority), avoid: arr(cfg.tour?.avoid_rooms) } : null
    const chosen = typeof body.photo_url === 'string' ? photos.find(p => p.url === body.photo_url) : null
    if (typeof body.photo_url === 'string' && !chosen) return json({ error: 'Escolha uma das fotos reais deste imóvel.' }, 400)
    const photo = chosen ?? pickCoverPhoto(photos, rooms)
    if (!photo) return json({ error: 'Este imóvel ainda não tem foto.' }, 400)

    const st = await payState(admin, company.id)
    if (st.pay === 'blocked') return json({ error: 'Disponível no plano', code: 'plan_required' }, 402)
    if (st.pay === 'need_purchase') return json({ error: ADDON_REQUIRED_MESSAGE.creative, code: 'addon_required' }, 402)
    const purchaseId = st.pay === 'addon' ? await claimAddon(admin, company.id, 'creative', `offer-creative:${itemId}`) : null
    if (st.pay === 'addon' && !purchaseId) return json({ error: ADDON_REQUIRED_MESSAGE.creative, code: 'addon_required' }, 402)

    const size = CREATIVE_SIZES[format]
    const brand = await loadBrand(admin, company.id, String(company.business_name ?? ''))
    const res = await fetch(`${supabaseUrl}/functions/v1/render-format`, {
      method: 'POST', headers: { Authorization: bearer, 'Content-Type': 'application/json' },
      body: JSON.stringify({ template: 'photo', kind: format === 'story' ? 'stories' : 'organico', background: photo.url, fields, brand, width: size.width, height: size.height, caption: fields.headline, save: false }),
    })
    const out = await res.json().catch(() => ({})) as { url?: string; error?: string }
    if (!res.ok || !out.url) {
      await releaseAddon(admin, purchaseId) // nada foi gerado: o uso volta
      return json({ error: 'Não consegui desenhar o criativo agora. Nada foi cobrado. Tente de novo.' }, 502)
    }
    const paidWith = st.pay === 'addon' ? 'addon' : st.pay
    const { data: row, error: insErr } = await admin.from('offer_creatives').insert({
      company_id: company.id, item_id: itemId, format, url: out.url, paid_with: paidWith, purchase_id: purchaseId, fields,
    }).select('id').single()
    if (insErr) console.error('offer-creative: registro falhou', insErr.message)
    return json({ ok: true, id: row?.id ?? null, url: out.url, paid_with: paidWith, fields })
  } catch (err) {
    console.error('offer-creative error:', err)
    return json({ error: err instanceof Error ? err.message : String(err) }, 500)
  }
})
