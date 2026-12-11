// Aba Produtos (dono, 09/12). Só o dono da empresa mexe nos próprios produtos. Não gasta nada.
// actions: list · save {product} (cria ou atualiza) · archive {id} (some da lista; vídeos já feitos não mudam).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { sanitizeProduct } from '../_shared/products.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const err = (code: string, error: string, status = 400, extra: Record<string, unknown> = {}) => json({ ok: false, code, error, ...extra }, status)
const COLS = 'id, name, summary, specs, photos, cad_url, kind, material, applications, updated_at'
const MAX_PRODUCTS = 200

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: { user } } = await createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } }).auth.getUser()
    if (!user) return err('unauthorized', 'Unauthorized', 401)
    const { data: company } = await admin.from('companies').select('id').eq('user_id', user.id).maybeSingle()
    if (!company) return err('no_company', 'Empresa não encontrada.', 404)
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const action = String(body.action ?? '')

    if (action === 'list') {
      const { data, error } = await admin.from('company_products').select(COLS).eq('company_id', company.id).eq('archived', false).order('updated_at', { ascending: false }).limit(MAX_PRODUCTS)
      if (error) throw error
      return json({ ok: true, products: data ?? [] })
    }
    if (action === 'save') {
      const { product, errors } = sanitizeProduct(body.product, `${url}/storage/v1/object/public/post-images/renders/${company.id}/`)
      if (Object.keys(errors).length) return err('invalid', 'Confira o produto.', 400, { fields: errors })
      const row = { name: product.name, summary: product.summary || null, specs: product.specs || null, photos: product.photos, cad_url: product.cad_url ?? null, kind: product.kind ?? 'peca', material: product.material ?? null, applications: product.applications ?? [], updated_at: new Date().toISOString() }
      if (product.id) {
        const { data, error } = await admin.from('company_products').update(row).eq('id', product.id).eq('company_id', company.id).select(COLS).maybeSingle()
        if (error) throw error
        if (!data) return err('not_found', 'Produto não encontrado.', 404)
        return json({ ok: true, product: data })
      }
      const { count } = await admin.from('company_products').select('id', { count: 'exact', head: true }).eq('company_id', company.id).eq('archived', false)
      if ((count ?? 0) >= MAX_PRODUCTS) return err('limit', `No máximo ${MAX_PRODUCTS} produtos.`, 400)
      const { data, error } = await admin.from('company_products').insert({ ...row, company_id: company.id }).select(COLS).single()
      if (error) throw error
      return json({ ok: true, product: data })
    }
    if (action === 'archive') {
      const { error } = await admin.from('company_products').update({ archived: true, updated_at: new Date().toISOString() }).eq('id', String(body.id ?? '')).eq('company_id', company.id)
      if (error) throw error
      return json({ ok: true })
    }
    return err('bad_action', 'Ação desconhecida.')
  } catch (e) {
    console.log('[products]', e instanceof Error ? e.message : String(e))
    return err('server', 'Não consegui agora. Tente de novo em instantes.', 500)
  }
})
