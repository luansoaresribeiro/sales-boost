// Tour virtual — coleta estruturada (dono, 08/12; docs/TOUR-INTAKE.md). Só o dono da empresa mexe no tour do próprio
// espaço. Nada aqui gasta: não chama Higgsfield nem IA paga. A geração vem depois do pagamento e da aprovação (fase T3).
// actions (cliente logado):
//  - get {item_id}: abre o tour do espaço; se não existe, cria o rascunho a partir das fotos e ambientes da aba Espaços.
//    Devolve também as fotos novas do Espaço que ainda não estão no tour.
//  - save {item_id, version, step, draft}: autosave. Sanitiza, confere que cada foto é da própria empresa, valida e grava
//    numa transação (tour_save_draft). Outra aba gravou antes → 409 com a versão atual.
//  - publish / unpublish {item_id} (dono, 09/12): tour INTERATIVO por link secreto (fotos reais + setas só onde há ligação
//    informada; foto 360 opcional). Publicar exige foto boa em cada ambiente do tour (a mesma trava do vídeo).
//  - public_get {token} — SEM login: devolve só o tour publicado (nome do espaço, ambientes, fotos, ligações). Nada da empresa.
//  - lock {item_id, version}: "Gerar tour". Revalida no servidor; com bloqueio → 422. Sem bloqueio → trava a versão e grava o
//    roteiro cena a cena (tour_scenes). Repetir com a mesma versão devolve o mesmo roteiro (idempotente).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { estimateCostUsd, estimateSeconds, interactiveTour, planParts, sanitizeDraft, seedFromSpace, validateDraft, type TourDraft } from '../_shared/tourIntake.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const err = (code: string, message: string, status = 400, extra: Record<string, unknown> = {}) => json({ ok: false, code, error: message, ...extra }, status)
// deno-lint-ignore no-explicit-any
type Admin = any
const UUID = /^[0-9a-f-]{36}$/i

interface SpacePhoto { url: string; path: string; ambiente?: string }

async function loadDraft(admin: Admin, projectId: string, base: { overview: unknown; prefs: unknown }): Promise<TourDraft> {
  const [{ data: rooms }, { data: conns }, { data: photos }] = await Promise.all([
    admin.from('tour_rooms').select('id, name, category, floor, tour_order, included, facts, direction').eq('project_id', projectId),
    admin.from('tour_connections').select('id, room_a, room_b, kind, shown, accessible, source, confirmed').eq('project_id', projectId),
    admin.from('tour_photos').select('id, room_id, storage_path, url, role, position, approved, quality').eq('project_id', projectId).order('position'),
  ])
  return sanitizeDraft({
    overview: base.overview, prefs: base.prefs,
    rooms: (rooms ?? []).map((r: Record<string, unknown>) => ({ ...r, order: r.tour_order })),
    connections: (conns ?? []).map((c: Record<string, unknown>) => ({ ...c, a: c.room_a, b: c.room_b })),
    photos: (photos ?? []).map((p: Record<string, unknown>) => ({ ...p, path: p.storage_path })),
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const action = String(body.action ?? '')
    // Link público do tour interativo: sem login, só o que está publicado.
    if (action === 'public_get') {
      const token = String(body.token ?? '')
      if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return err('not_found', 'Tour não encontrado.', 404)
      const { data: pub } = await admin.from('tour_projects').select('id, overview, prefs, companies(language)').eq('share_token', token).not('published_at', 'is', null).maybeSingle()
      if (!pub) return err('not_found', 'Tour não encontrado.', 404)
      const tour = interactiveTour(await loadDraft(admin, pub.id, pub))
      if (!tour) return err('not_found', 'Tour não encontrado.', 404)
      // Idioma da empresa dona do tour (como na página pública /p/): só 'pt' ou 'en', nada mais da empresa.
      return json({ ok: true, tour, lang: (pub as { companies?: { language?: string } }).companies?.language === 'pt' ? 'pt' : 'en' })
    }
    const { data: { user } } = await createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } }).auth.getUser()
    if (!user) return err('unauthorized', 'Unauthorized', 401)
    const { data: company } = await admin.from('companies').select('id').eq('user_id', user.id).maybeSingle()
    if (!company) return err('no_company', 'Empresa não encontrada.', 404)
    const itemId = String(body.item_id ?? '')
    if (!UUID.test(itemId)) return err('bad_item', 'Espaço inválido.')
    const { data: item } = await admin.from('marketing_ai_knowledge').select('id, title, meta').eq('id', itemId).eq('company_id', company.id).eq('kind', 'product').maybeSingle()
    if (!item) return err('not_found', 'Espaço não encontrado.', 404)
    const spacePhotos = (Array.isArray(item.meta?.photos) ? item.meta.photos : []) as SpacePhoto[]
    const fields = (item.meta?.fields ?? {}) as Record<string, unknown>
    // Foto só vale se for da própria empresa, no bucket público do site (nada de link de fora).
    const prefix = `${url}/storage/v1/object/public/post-images/renders/${company.id}/`
    const ownPhoto = (p: { url: string; path: string }) => p.url.startsWith(prefix) && p.path === p.url.slice(`${url}/storage/v1/object/public/post-images/`.length)

    let { data: project } = await admin.from('tour_projects').select('id, status, step, version, config_version, overview, prefs, readiness, updated_at, share_token, published_at').eq('item_id', itemId).maybeSingle()

    if (action === 'get') {
      if (!project) {
        const draft = seedFromSpace(spacePhotos.filter(ownPhoto), () => crypto.randomUUID(), { name: String(fields.name ?? item.title ?? ''), space_kind: String(fields.space_kind ?? '') })
        const { data: created, error } = await admin.from('tour_projects').insert({ company_id: company.id, item_id: itemId, overview: draft.overview, prefs: draft.prefs })
          .select('id, status, step, version, config_version, overview, prefs, readiness, updated_at, share_token, published_at').single()
        if (error) throw error
        project = created
        const v = await admin.rpc('tour_save_draft', { p_project: project.id, p_version: project.version, p_step: 'visao', d: { ...draft, readiness: validateDraft(draft) } })
        if (v.error) throw v.error
        project.version = v.data
      }
      const draft = await loadDraft(admin, project.id, project)
      const have = new Set(draft.photos.map(p => p.url))
      const newPhotos = spacePhotos.filter(p => ownPhoto(p) && !have.has(p.url)).map(p => ({ url: p.url, path: p.path, ambiente: p.ambiente ?? '' }))
      return json({ ok: true, project: { id: project.id, status: project.status, step: project.step, version: project.version, config_version: project.config_version, updated_at: project.updated_at, share_token: project.published_at ? project.share_token : null }, draft, readiness: validateDraft(draft), seconds: estimateSeconds(draft), new_photos: newPhotos, space: { title: item.title } })
    }

    if (!project) return err('no_project', 'Abra o tour primeiro.', 404)

    if (action === 'save') {
      if (!['draft', 'ready'].includes(project.status)) return err('locked', 'Este tour já foi enviado para produção e não pode mais ser alterado.', 409)
      const draft = sanitizeDraft(body.draft)
      if (draft.photos.some(p => !ownPhoto(p))) return err('bad_photo', 'Há uma foto que não é desta conta.', 400)
      const readiness = validateDraft(draft)
      const step = typeof body.step === 'string' && /^[a-z]{3,15}$/.test(body.step) ? body.step : null
      const { data: v, error } = await admin.rpc('tour_save_draft', { p_project: project.id, p_version: Number(body.version), p_step: step, d: { ...draft, readiness } })
      if (error) throw error
      if (v === -1) return err('conflict', 'O tour foi alterado em outra aba. Recarregue para ver a versão mais nova.', 409, { version: project.version })
      // Foto nova enviada no tour entra também na aba Espaços (um lugar só para as fotos do espaço).
      const known = new Set(spacePhotos.map(p => p.url))
      const roomName = new Map(draft.rooms.map(r => [r.id, r.name]))
      const extra = draft.photos.filter(p => !known.has(p.url) && p.role !== 'panorama').map(p => ({ url: p.url, path: p.path, ...(p.room_id ? { ambiente: roomName.get(p.room_id) } : {}) }))
      if (extra.length) {
        const meta = { ...(item.meta ?? {}), photos: [...spacePhotos, ...extra].slice(0, 120) }
        await admin.from('marketing_ai_knowledge').update({ meta, ...(spacePhotos.length ? {} : { image_url: extra[0].url }) }).eq('id', itemId).eq('company_id', company.id)
      }
      return json({ ok: true, version: v, readiness, seconds: estimateSeconds(draft) })
    }

    if (action === 'publish') {
      const tour = interactiveTour(await loadDraft(admin, project.id, project))
      if (!tour) return err('not_ready', 'Cada ambiente do tour precisa de uma foto boa antes de publicar.', 422)
      // Mantém o mesmo link se já existia (quem recebeu continua abrindo).
      const token = (project as { share_token?: string | null }).share_token ?? btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
      const { error } = await admin.from('tour_projects').update({ share_token: token, published_at: new Date().toISOString() }).eq('id', project.id)
      if (error) throw error
      return json({ ok: true, token, rooms: tour.rooms.length })
    }
    if (action === 'unpublish') {
      const { error } = await admin.from('tour_projects').update({ published_at: null }).eq('id', project.id)
      if (error) throw error
      return json({ ok: true })
    }

    if (action === 'lock') {
      if (Number(body.version) !== project.version) return err('conflict', 'O tour mudou desde a revisão. Confira de novo.', 409, { version: project.version })
      if (project.status !== 'draft' && project.status !== 'ready') return err('locked', 'Este tour já foi enviado para produção.', 409)
      const draft = await loadDraft(admin, project.id, project)
      const readiness = validateDraft(draft)
      if (!readiness.ok) return err('not_ready', 'Ainda há pendências que impedem gerar o tour.', 422, { readiness })
      if (project.status === 'ready' && project.config_version === project.version) {
        const { data: scenes } = await admin.from('tour_scenes').select('position, part, kind, room_id, to_room_id, seconds, brief').eq('project_id', project.id).eq('config_version', project.version).order('position')
        return json({ ok: true, already: true, scenes, seconds: estimateSeconds(draft), cost_usd: estimateCostUsd(draft) })
      }
      const photoUrl = new Map(draft.photos.map(p => [p.id, p.url]))
      const { parts, scenes } = planParts(draft)
      const rows = scenes.map(s => ({
        project_id: project.id, config_version: project.version, position: s.order, part: s.part ?? 1, kind: s.kind, room_id: s.room, to_room_id: s.to_room ?? null,
        start_photo_url: photoUrl.get(s.start_photo), end_photo_url: s.end_photo ? photoUrl.get(s.end_photo) : null, seconds: s.seconds,
        brief: { prompt: s.prompt, negative: s.negative, move: s.move, preserve: s.preserve, facts: s.facts, inferred: s.inferred, missing: s.missing, transition_after: s.transition_after },
      }))
      const { error: e1 } = await admin.from('tour_scenes').upsert(rows, { onConflict: 'project_id,config_version,position', ignoreDuplicates: true })
      if (e1) throw e1
      const sig = draft.photos.map(p => p.url).sort().join('|').length + ':' + draft.photos.length
      const { error: e2 } = await admin.from('tour_projects').update({ status: 'ready', config_version: project.version, readiness, photos_sig: sig, step: 'gerar', updated_at: new Date().toISOString() })
        .eq('id', project.id).eq('version', project.version)
      if (e2) throw e2
      return json({ ok: true, parts: parts.map(p => ({ index: p.index, label: p.label, seconds: p.seconds })), scenes: rows.map(r => ({ position: r.position, part: r.part, kind: r.kind, room_id: r.room_id, to_room_id: r.to_room_id, seconds: r.seconds, brief: r.brief })), seconds: estimateSeconds(draft), cost_usd: estimateCostUsd(draft) })
    }

    return err('bad_action', 'Ação desconhecida.')
  } catch (e) {
    console.log('[tour-intake]', e instanceof Error ? e.message : String(e))
    return err('server', 'Não consegui agora. Tente de novo em instantes.', 500)
  }
})
