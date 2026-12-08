// Aba "Espaços" (dono, 07/12 (3), Plataforma P2): "a pessoa vai lá e cadastra o espaço… pegar isso do código antigo, só
// essa parte". Mesmo registro e mesmo upload do antigo "Meus imóveis" (CatalogItems): linha em marketing_ai_knowledge
// (module 'visual', kind 'product'), fotos 4:5 no bucket post-images. Cada foto pode dizer de que ambiente é (grátis, à
// mão); o agrupamento automático pela IA fica para o tour (P4). Regras puras em src/lib/spaces.ts.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useCompany } from '../../contexts/CompanyContext'
import { useLang } from '../../contexts/LanguageContext'
import { processImageTo4x5 } from '../../lib/imageProcessing'
import { MAX_SPACE_PHOTOS, MIN_SPACE_PHOTOS, SPACE_KINDS, SPACE_KIND_LABEL, ambientesOf, photoRoom, readSpace, spaceMeta, validateSpace, type SpacePhoto } from '../../lib/spaces'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.08)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"

const TX = {
  pt: {
    title: 'Espaços', sub: 'Cadastre os espaços da sua empresa com fotos reais de cada ambiente. Eles são a base do tour virtual.',
    add: '＋ Cadastrar espaço', none: 'Nenhum espaço cadastrado ainda.', loading: 'Carregando…', name: 'Nome do espaço', namePh: 'Ex.: Apartamento Centro, Loja da Praia',
    kind: 'Tipo', address: 'Endereço ou bairro (opcional)', photos: 'Fotos', photosHint: `Pelo menos ${MIN_SPACE_PHOTOS} fotos reais. Diga de que ambiente é cada uma (ex.: Sala, Quarto 1).`,
    addPhotos: '＋ Adicionar fotos', sending: 'Enviando…', full: `Limite de ${MAX_SPACE_PHOTOS} fotos`, ambPh: 'Ambiente', save: 'Salvar espaço', saving: 'Salvando…', cancel: 'Cancelar',
    edit: 'Ver e editar', remove: 'Excluir', confirm: (t: string) => `Excluir "${t}"? As fotos são apagadas e não dá pra desfazer.`, nPhotos: (n: number) => `${n} foto${n === 1 ? '' : 's'}`,
    tour: '🎬 Montar tour virtual', errUpload: 'Não consegui enviar as fotos. Tente de novo.', errSave: 'Não consegui salvar. Tente de novo.', newT: 'Novo espaço', editT: 'Editar espaço', ambs: 'Ambientes',
  },
  en: {
    title: 'Spaces', sub: 'Register your business spaces with real photos of each room. They are the base of the virtual tour.',
    add: '＋ Add space', none: 'No spaces yet.', loading: 'Loading…', name: 'Space name', namePh: 'E.g. Downtown apartment, Beach store',
    kind: 'Type', address: 'Address or area (optional)', photos: 'Photos', photosHint: `At least ${MIN_SPACE_PHOTOS} real photos. Tell us which room each one shows (e.g. Living room, Bedroom 1).`,
    addPhotos: '＋ Add photos', sending: 'Uploading…', full: `Limit of ${MAX_SPACE_PHOTOS} photos`, ambPh: 'Room', save: 'Save space', saving: 'Saving…', cancel: 'Cancel',
    edit: 'View and edit', remove: 'Delete', confirm: (t: string) => `Delete "${t}"? Its photos are deleted and this can't be undone.`, nPhotos: (n: number) => `${n} photo${n === 1 ? '' : 's'}`,
    tour: '🎬 Build virtual tour', errUpload: 'Could not upload the photos. Try again.', errSave: 'Could not save. Try again.', newT: 'New space', editT: 'Edit space', ambs: 'Rooms',
  },
} as const

interface Row { id: string; title: string; image_url: string | null; meta: Record<string, unknown> | null }
interface Draft { id: string | null; name: string; kind: string; address: string; photos: SpacePhoto[]; removed: string[] }
const EMPTY: Draft = { id: null, name: '', kind: '', address: '', photos: [], removed: [] }

const input: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 9, border: `1px solid ${BORDER}`, background: '#0B0704', color: 'white', fontSize: 14, fontFamily: 'inherit' }
const label: React.CSSProperties = { display: 'block', fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', margin: '12px 0 6px' }

export default function SpacesPage() {
  const { company } = useCompany()
  const companyId = company?.id ?? null
  const { lang } = useLang()
  const tx = TX[lang]
  const [rows, setRows] = useState<Row[] | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [busy, setBusy] = useState<'upload' | 'save' | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    if (!companyId) return
    const { data } = await supabase.from('marketing_ai_knowledge').select('id, title, image_url, meta').eq('company_id', companyId).eq('module', 'visual').eq('kind', 'product').order('created_at', { ascending: false })
    setRows((data ?? []) as Row[])
  }, [companyId])
  useEffect(() => { void load() }, [load])

  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? [])
    if (fileRef.current) fileRef.current.value = ''
    if (!draft || !companyId || !picked.length) return
    const files = picked.slice(0, photoRoom(draft.photos.length))
    if (!files.length) return
    setBusy('upload'); setErr(null)
    const up: SpacePhoto[] = []
    try {
      for (const file of files) {
        const blob = await processImageTo4x5(file)
        const path = `renders/${companyId}/catalog-${crypto.randomUUID()}.jpg`
        const { error } = await supabase.storage.from('post-images').upload(path, blob, { contentType: 'image/jpeg', upsert: false })
        if (!error) up.push({ url: supabase.storage.from('post-images').getPublicUrl(path).data.publicUrl, path })
      }
    } catch { /* segue com o que subiu */ }
    if (!up.length) setErr(tx.errUpload)
    setDraft(d => d && { ...d, photos: [...d.photos, ...up].slice(0, MAX_SPACE_PHOTOS) })
    setBusy(null)
  }

  const errors = draft ? validateSpace(draft) : {}
  const canSave = !!draft && Object.keys(errors).length === 0 && !busy

  const save = async () => {
    if (!draft || !companyId || !canSave) return
    setBusy('save'); setErr(null)
    let prev: Record<string, unknown> | null = null
    if (draft.id) {
      // relê antes de gravar, para não perder o que outra aba (ou a IA do tour) gravou
      const { data } = await supabase.from('marketing_ai_knowledge').select('meta').eq('id', draft.id).eq('company_id', companyId).maybeSingle()
      prev = (data?.meta ?? null) as Record<string, unknown> | null
    }
    const meta = spaceMeta(draft, prev)
    const row = { title: meta.fields.name, image_url: meta.photos[0]?.url ?? null, meta }
    const { error } = draft.id
      ? await supabase.from('marketing_ai_knowledge').update(row).eq('id', draft.id).eq('company_id', companyId)
      : await supabase.from('marketing_ai_knowledge').insert({ company_id: companyId, module: 'visual', kind: 'product', ...row })
    if (error) { setErr(tx.errSave); setBusy(null); return }
    if (draft.removed.length) await supabase.storage.from('post-images').remove(draft.removed).catch(() => {})
    setDraft(null); setBusy(null); await load()
  }

  const remove = async (r: Row) => {
    if (!companyId || !window.confirm(tx.confirm(r.title))) return
    const m = (r.meta ?? {}) as { photos?: { path?: string }[]; staged_photos?: { path?: string }[] }
    const paths = [...(m.photos ?? []), ...(m.staged_photos ?? [])].map(p => p.path).filter((p): p is string => !!p)
    if (paths.length) await supabase.storage.from('post-images').remove(paths).catch(() => {})
    await supabase.from('marketing_ai_knowledge').delete().eq('id', r.id).eq('company_id', companyId)
    await load()
  }

  const open = (r: Row) => { const s = readSpace(r); setErr(null); setDraft({ id: r.id, name: s.name, kind: s.kind, address: s.address, photos: s.photos, removed: [] }) }
  const setPhoto = (i: number, patch: Partial<SpacePhoto> | null) => setDraft(d => {
    if (!d) return d
    if (patch === null) { const gone = d.photos[i]; return { ...d, photos: d.photos.filter((_, j) => j !== i), removed: d.id ? d.removed : [...d.removed, gone.path] } }
    return { ...d, photos: d.photos.map((p, j) => j === i ? { ...p, ...patch } : p) }
  })

  return (
    <div style={{ padding: '28px 20px 60px', maxWidth: 900, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
      <h1 style={{ fontFamily: D, fontSize: '1.9rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', margin: 0 }}>{tx.title}</h1>
      <p style={{ color: MUTED, fontSize: 14, margin: '6px 0 18px', lineHeight: 1.5 }}>{tx.sub}</p>

      {!draft ? (
        <button data-guide="add-space" onClick={() => { setErr(null); setDraft({ ...EMPTY }) }} style={{ padding: '11px 18px', borderRadius: 10, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, fontSize: 14, cursor: 'pointer', fontFamily: D, marginBottom: 18 }}>{tx.add}</button>
      ) : (
        <div style={{ background: CARD, border: '1px solid rgba(255,109,41,0.35)', borderRadius: 16, padding: 18, marginBottom: 18 }}>
          <div style={{ fontFamily: D, fontSize: 18, fontWeight: 900, color: 'white' }}>{draft.id ? tx.editT : tx.newT}</div>
          <label style={label}>{tx.name}</label>
          <input value={draft.name} maxLength={80} placeholder={tx.namePh} onChange={e => setDraft({ ...draft, name: e.target.value })} style={input} />
          <label style={label}>{tx.kind}</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {SPACE_KINDS.map(k => (
              <button key={k} onClick={() => setDraft({ ...draft, kind: k })} style={{ padding: '8px 12px', borderRadius: 99, fontSize: 13, fontWeight: 700, cursor: 'pointer', border: `1px solid ${draft.kind === k ? ORANGE : BORDER}`, background: draft.kind === k ? 'rgba(255,109,41,0.15)' : 'transparent', color: draft.kind === k ? ORANGE : 'white' }}>{SPACE_KIND_LABEL[k][lang]}</button>
            ))}
          </div>
          <label style={label}>{tx.address}</label>
          <input value={draft.address} maxLength={160} onChange={e => setDraft({ ...draft, address: e.target.value })} style={input} />
          <label style={label}>{tx.photos} — {draft.photos.length}/{MIN_SPACE_PHOTOS}</label>
          <div style={{ color: MUTED, fontSize: 12.5, marginBottom: 10 }}>{tx.photosHint}</div>
          {draft.photos.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 10, marginBottom: 10 }}>
              {draft.photos.map((p, i) => (
                <div key={p.path} style={{ position: 'relative' }}>
                  <img src={p.url} alt="" style={{ width: '100%', aspectRatio: '4 / 5', objectFit: 'cover', borderRadius: 9, display: 'block' }} />
                  <button aria-label={tx.remove} onClick={() => setPhoto(i, null)} style={{ position: 'absolute', top: -6, right: -6, width: 22, height: 22, borderRadius: '50%', background: '#000', border: `1px solid ${BORDER}`, color: 'white', fontSize: 12, cursor: 'pointer' }}>×</button>
                  <input value={p.ambiente ?? ''} maxLength={40} placeholder={tx.ambPh} list="space-ambientes" onChange={e => setPhoto(i, { ambiente: e.target.value })} style={{ ...input, marginTop: 6, padding: '7px 8px', fontSize: 12.5 }} />
                </div>
              ))}
            </div>
          )}
          <datalist id="space-ambientes">{ambientesOf(draft.photos).map(a => <option key={a} value={a} />)}</datalist>
          <input ref={fileRef} type="file" accept="image/*" multiple onChange={onFiles} style={{ display: 'none' }} />
          <button onClick={() => fileRef.current?.click()} disabled={!!busy || photoRoom(draft.photos.length) === 0} style={{ padding: '9px 14px', background: 'rgba(255,109,41,0.14)', border: '1px solid rgba(255,109,41,0.5)', borderRadius: 9, color: ORANGE, fontWeight: 800, fontSize: 13, cursor: 'pointer', fontFamily: D }}>
            {busy === 'upload' ? tx.sending : photoRoom(draft.photos.length) === 0 ? tx.full : tx.addPhotos}
          </button>
          {err && <div style={{ color: '#f87171', fontSize: 13, marginTop: 10 }}>{err}</div>}
          {!canSave && !busy && (errors.name || errors.kind || errors.photos) && <div style={{ color: MUTED, fontSize: 12.5, marginTop: 10 }}>{errors.name ?? errors.kind ?? errors.photos}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            <button onClick={save} disabled={!canSave} style={{ padding: '11px 18px', borderRadius: 10, border: 'none', background: canSave ? ORANGE : 'rgba(255,255,255,0.08)', color: canSave ? '#000' : MUTED, fontWeight: 800, fontSize: 14, cursor: canSave ? 'pointer' : 'not-allowed', fontFamily: D }}>{busy === 'save' ? tx.saving : tx.save}</button>
            <button onClick={() => setDraft(null)} style={{ padding: '11px 16px', borderRadius: 10, border: `1px solid ${BORDER}`, background: 'transparent', color: MUTED, fontSize: 14, cursor: 'pointer' }}>{tx.cancel}</button>
          </div>
        </div>
      )}

      {rows === null ? <div style={{ color: MUTED, fontSize: 13 }}>{tx.loading}</div> : rows.length === 0 ? (
        <div style={{ padding: 28, textAlign: 'center', color: MUTED, fontSize: 14, background: CARD, border: `1px dashed ${BORDER}`, borderRadius: 14 }}>{tx.none}</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(240px, 100%), 1fr))', gap: 14 }}>
          {rows.map(r => {
            const s = readSpace(r)
            const ambs = ambientesOf(s.photos)
            return (
              <div key={r.id} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, overflow: 'hidden' }}>
                {r.image_url ? <img src={r.image_url} alt="" style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }} /> : <div style={{ aspectRatio: '4 / 3', background: '#0B0704' }} />}
                <div style={{ padding: 14, display: 'grid', gap: 6 }}>
                  <div style={{ color: 'white', fontWeight: 800, fontSize: 15 }}>{s.name}</div>
                  <div style={{ color: MUTED, fontSize: 12.5 }}>{SPACE_KIND_LABEL[s.kind][lang]} · {tx.nPhotos(s.photos.length)}</div>
                  {ambs.length > 0 && <div style={{ color: MUTED, fontSize: 12 }}>{tx.ambs}: {ambs.join(', ')}</div>}
                  <Link to={`/dashboard/espacos/${r.id}/tour`} data-guide="tour-space" style={{ justifySelf: 'start', marginTop: 4, padding: '8px 12px', borderRadius: 9, background: ORANGE, color: '#000', fontWeight: 800, fontSize: 13, textDecoration: 'none' }}>{tx.tour}</Link>
                  <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
                    <button onClick={() => open(r)} style={{ background: 'none', border: 'none', padding: 0, color: ORANGE, fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>{tx.edit}</button>
                    <button onClick={() => remove(r)} style={{ background: 'none', border: 'none', padding: 0, color: MUTED, fontSize: 13, cursor: 'pointer' }}>{tx.remove}</button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
