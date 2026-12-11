// Aba Produtos (dono, 09/12): o cliente cadastra o produto uma vez — nome, descrição numa frase, especificações reais e
// no mínimo 3 fotos reais (frente, detalhe de perto, em uso/tamanho) — e escolhe na hora de gerar o Product Showcase.
// Fotos sobem sem recorte (até 2048 px no lado maior). Regras puras em src/lib/products.ts; servidor: função `products`.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useCompany } from '../../contexts/CompanyContext'
import { useLang } from '../../contexts/LanguageContext'
import { MAX_PRODUCT_PHOTOS, MIN_PRODUCT_PHOTOS, PRODUCT_PHOTO_ROLES, PRODUCT_ROLE_LABEL, type Product, type ProductPhoto, type ProductPhotoRole } from '../../lib/products'
import { CREATE_PATH } from '../../lib/productMode'
import { useMaterialsFicha } from '../../lib/materialsFicha'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.08)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const MAX_SIDE = 2048

const TX = {
  pt: {
    title: 'Produtos', sub: 'Cadastre seus produtos uma vez, com fotos reais. Na hora de gerar um Product Showcase, é só escolher.',
    add: '＋ Cadastrar produto', none: 'Nenhum produto cadastrado ainda.', loading: 'Carregando…', newT: 'Novo produto', editT: 'Editar produto',
    name: 'Nome do produto', namePh: 'Ex.: Mármore Calacatta, Bicicleta Urbana X', summary: 'O que é, numa frase (opcional)', specs: 'Material, acabamento, tonalidade e medidas (opcional)',
    specsHint: 'Só o que for real — aparece no vídeo do jeito que você escrever.', turnHint: 'Quer o produto girando no vídeo? Envie também uma foto de lado e uma de trás.', cad: 'Modelo 3D ou CAD do fabricante (opcional)', cadHint: 'Se o fabricante tem o arquivo 3D, cole o link aqui: o vídeo fica com a geometria exata.', photos: 'Fotos reais', photosHint: `Pelo menos ${MIN_PRODUCT_PHOTOS}: uma de frente, uma bem de perto (textura, veio, acabamento) e uma em uso ou mostrando o tamanho. Boa luz, sem filtro.`,
    addPhotos: '＋ Fotos', sending: 'Enviando…', save: 'Salvar produto', saving: 'Salvando…', cancel: 'Cancelar', edit: 'Ver e editar', remove: 'Remover',
    confirm: (n: string) => `Remover "${n}" da lista? Vídeos já feitos não mudam.`, nPhotos: (n: number) => `${n} foto${n === 1 ? '' : 's'}`, gen: 'Gerar Product Showcase →',
    errUpload: 'Não consegui enviar as fotos. Tente de novo.', errSave: 'Não consegui salvar.',
    kind: 'O que é?', peca: 'Peça pronta', pecaHint: 'bancada, móvel, objeto: o vídeo mostra a própria peça', mat: 'Material', matHint: 'pedra, porcelanato, madeira: o vídeo mostra o material aplicado no ambiente',
    family: 'Família', finish: 'Acabamento', thick: 'Espessura (opcional)', lot: 'Lote ou chapa (opcional)', choose: 'Escolha…',
    apps: 'Onde este material pode ser aplicado?', appsHint: 'Marque só onde ele pode ir de verdade (características técnicas). O vídeo usa só esses ambientes.',
    matPhotos: 'Envie a chapa inteira, um detalhe de perto e uma foto com luz rasante (mostra o acabamento).', badge: 'Material',
  },
  en: {
    title: 'Products', sub: 'Add your products once, with real photos. When you create a Product Showcase, just pick one.',
    add: '＋ Add product', none: 'No products yet.', loading: 'Loading…', newT: 'New product', editT: 'Edit product',
    name: 'Product name', namePh: 'E.g. Calacatta marble, Urban Bike X', summary: 'What it is, in one sentence (optional)', specs: 'Material, finish, tone and size (optional)',
    specsHint: 'Real facts only — shown in the video exactly as you write them.', turnHint: 'Want the product rotating in the video? Also send one photo from the side and one from the back.', cad: 'Manufacturer 3D or CAD model (optional)', cadHint: 'If the manufacturer has the 3D file, paste the link here: the video gets the exact geometry.', photos: 'Real photos', photosHint: `At least ${MIN_PRODUCT_PHOTOS}: one from the front, one up close (texture, grain, finish) and one in use or showing size. Good light, no filters.`,
    addPhotos: '＋ Photos', sending: 'Uploading…', save: 'Save product', saving: 'Saving…', cancel: 'Cancel', edit: 'View and edit', remove: 'Remove',
    confirm: (n: string) => `Remove "${n}" from the list? Videos already made do not change.`, nPhotos: (n: number) => `${n} photo${n === 1 ? '' : 's'}`, gen: 'Create Product Showcase →',
    errUpload: 'Could not upload the photos. Try again.', errSave: 'Could not save.',
    kind: 'What is it?', peca: 'Finished piece', pecaHint: 'vanity, furniture, object: the video shows the piece itself', mat: 'Material', matHint: 'stone, porcelain, wood: the video shows the material applied in a room',
    family: 'Family', finish: 'Finish', thick: 'Thickness (optional)', lot: 'Lot or slab (optional)', choose: 'Choose…',
    apps: 'Where can this material be applied?', appsHint: 'Only where it truly fits (technical properties). The video uses only these rooms.',
    matPhotos: 'Send the full slab, a close-up and a raking-light photo (shows the finish).', badge: 'Material',
  },
} as const

type Row = Product & { id: string }
const input: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 9, border: `1px solid ${BORDER}`, background: '#0B0704', color: 'white', fontSize: 14, fontFamily: 'inherit' }
const label: React.CSSProperties = { display: 'block', fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', margin: '12px 0 6px' }

async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image(); img.src = url; await img.decode()
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return await new Promise<Blob>((ok, fail) => c.toBlob(b => b ? ok(b) : fail(new Error('jpeg')), 'image/jpeg', 0.9))
  } finally { URL.revokeObjectURL(url) }
}

export default function ProductsPage() {
  const { session } = useAuth()
  const { company } = useCompany()
  const { lang } = useLang()
  const tx = TX[lang]
  const [rows, setRows] = useState<Row[] | null>(null)
  const [draft, setDraft] = useState<Product | null>(null)
  const [busy, setBusy] = useState<'upload' | 'save' | null>(null)
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const ficha = useMaterialsFicha()
  const isMat = draft?.kind === 'material'

  const call = useCallback(async (body: Record<string, unknown>) => {
    const r = await fetch(`${SUPABASE_URL}/functions/v1/products`, { method: 'POST', headers: { Authorization: `Bearer ${session?.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return r.json().catch(() => ({ ok: false })) as Promise<{ ok: boolean; products?: Row[]; fields?: Record<string, string>; error?: string }>
  }, [session?.access_token])
  const load = useCallback(async () => { const d = await call({ action: 'list' }); setRows(d.ok ? d.products ?? [] : []) }, [call])
  useEffect(() => { if (session) void load() }, [session, load])

  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (fileRef.current) fileRef.current.value = ''
    if (!draft || !company || !files.length) return
    setBusy('upload'); setMsg(null)
    const up: ProductPhoto[] = []
    for (const f of files.slice(0, MAX_PRODUCT_PHOTOS - draft.photos.length)) {
      try {
        const path = `renders/${company.id}/prod-${crypto.randomUUID()}.jpg`
        const { error } = await supabase.storage.from('post-images').upload(path, await shrink(f), { contentType: 'image/jpeg', upsert: false })
        if (!error) up.push({ url: supabase.storage.from('post-images').getPublicUrl(path).data.publicUrl, path, role: 'extra' })
      } catch { /* conta abaixo */ }
    }
    if (up.length < files.length) setMsg(tx.errUpload)
    setDraft(d => {
      if (!d) return d
      const taken = new Set(d.photos.map(p => p.role))
      // sugere o tipo das primeiras fotos na ordem frente → detalhe → uso; o cliente pode trocar
      const next = up.map(p => { const r = ((d.kind === 'material' ? ['chapa', 'detalhe', 'rasante'] : ['frente', 'detalhe', 'uso']) as ProductPhotoRole[]).find(x => !taken.has(x)); if (r) { taken.add(r); return { ...p, role: r } } return p })
      return { ...d, photos: [...d.photos, ...next] }
    })
    setBusy(null)
  }
  const save = async () => {
    if (!draft) return
    setBusy('save'); setErrs({}); setMsg(null)
    const d = await call({ action: 'save', product: draft })
    setBusy(null)
    if (!d.ok) { setErrs(d.fields ?? {}); setMsg(d.fields ? null : d.error ?? tx.errSave); return }
    setDraft(null); await load()
  }
  const remove = async (r: Row) => { if (!window.confirm(tx.confirm(r.name))) return; await call({ action: 'archive', id: r.id }); await load() }

  return (
    <div style={{ padding: '28px 20px 60px', maxWidth: 900, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
      <h1 style={{ fontFamily: D, fontSize: '1.9rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', margin: 0 }}>{tx.title}</h1>
      <p style={{ color: MUTED, fontSize: 14, margin: '6px 0 18px', lineHeight: 1.5 }}>{tx.sub}</p>
      {!draft ? (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
          <button data-guide="add-product" onClick={() => { setErrs({}); setDraft({ name: '', summary: '', specs: '', photos: [] }) }} style={{ padding: '11px 18px', borderRadius: 10, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, fontSize: 14, cursor: 'pointer', fontFamily: D }}>{tx.add}</button>
          {!!rows?.length && <Link to={`/comecar/video?linha=showcase`} style={{ padding: '11px 16px', borderRadius: 10, border: `1px solid ${ORANGE}`, color: ORANGE, fontWeight: 800, fontSize: 14, textDecoration: 'none' }}>{tx.gen}</Link>}
        </div>
      ) : (
        <div style={{ background: CARD, border: '1px solid rgba(255,109,41,0.35)', borderRadius: 16, padding: 18, marginBottom: 18 }}>
          <div style={{ fontFamily: D, fontSize: 18, fontWeight: 900, color: 'white' }}>{draft.id ? tx.editT : tx.newT}</div>
          <label style={label}>{tx.kind}</label>
          <div role="radiogroup" aria-label={tx.kind} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8 }}>
            {(['peca', 'material'] as const).map(k => { const on = (draft.kind ?? 'peca') === k; return (
              <button key={k} role="radio" aria-checked={on} onClick={() => setDraft({ ...draft, kind: k })} style={{ textAlign: 'left', padding: '10px 12px', borderRadius: 10, cursor: 'pointer', border: `2px solid ${on ? ORANGE : BORDER}`, background: on ? 'rgba(255,109,41,0.1)' : 'transparent', color: 'white' }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{on ? '✓ ' : ''}{k === 'peca' ? tx.peca : tx.mat}</div>
                <div style={{ color: MUTED, fontSize: 12 }}>{k === 'peca' ? tx.pecaHint : tx.matHint}</div>
              </button>) })}
          </div>
          <label style={label}>{tx.name}</label>
          <input value={draft.name} maxLength={120} placeholder={tx.namePh} onChange={e => setDraft({ ...draft, name: e.target.value })} style={{ ...input, borderColor: errs.name ? '#f87171' : BORDER }} />
          {errs.name && <div style={{ color: '#f87171', fontSize: 12, marginTop: 4 }}>{errs.name}</div>}
          <label style={label}>{tx.summary}</label>
          <input value={draft.summary} maxLength={300} onChange={e => setDraft({ ...draft, summary: e.target.value })} style={input} />
          <label style={label}>{tx.specs}</label>
          <div style={{ color: MUTED, fontSize: 12.5, marginBottom: 6 }}>{tx.specsHint}</div>
          <textarea rows={3} value={draft.specs} maxLength={400} onChange={e => setDraft({ ...draft, specs: e.target.value })} style={input} />
          {isMat && <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0 10px' }}>
              <div><label style={label}>{tx.family}</label>
                <select value={draft.material?.family ?? ''} onChange={e => setDraft({ ...draft, material: { ...draft.material, family: e.target.value || undefined } })} style={input}>
                  <option value="">{tx.choose}</option>{(ficha?.families ?? []).map(f => <option key={f.key} value={f.key}>{f[lang]}</option>)}
                </select></div>
              <div><label style={label}>{tx.finish}</label>
                <select value={draft.material?.finish ?? ''} onChange={e => setDraft({ ...draft, material: { ...draft.material, finish: e.target.value || undefined } })} style={input}>
                  <option value="">{tx.choose}</option>{(ficha?.finishes ?? []).map(f => <option key={f.key} value={f.key}>{f[lang]}</option>)}
                </select></div>
              <div><label style={label}>{tx.thick}</label><input value={draft.material?.thickness ?? ''} maxLength={20} placeholder="3 cm" onChange={e => setDraft({ ...draft, material: { ...draft.material, thickness: e.target.value } })} style={input} /></div>
              <div><label style={label}>{tx.lot}</label><input value={draft.material?.lot ?? ''} maxLength={40} onChange={e => setDraft({ ...draft, material: { ...draft.material, lot: e.target.value } })} style={input} /></div>
            </div>
            <label style={label}>{tx.apps}</label>
            <div style={{ color: MUTED, fontSize: 12.5, marginBottom: 8 }}>{tx.appsHint}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(ficha?.applications ?? []).map(a => { const on = (draft.applications ?? []).includes(a.key); return (
                <button key={a.key} aria-pressed={on} onClick={() => setDraft({ ...draft, applications: on ? (draft.applications ?? []).filter(x => x !== a.key) : [...(draft.applications ?? []), a.key] })}
                  style={{ padding: '8px 12px', borderRadius: 99, cursor: 'pointer', fontSize: 13, fontWeight: 700, border: `1px solid ${on ? ORANGE : errs.applications ? '#f87171' : BORDER}`, background: on ? ORANGE : 'transparent', color: on ? '#000' : 'white' }}>{on ? '✓ ' : ''}{a[lang]}</button>) })}
            </div>
            {errs.applications && <div style={{ color: '#f87171', fontSize: 12.5, marginTop: 6 }}>{errs.applications}</div>}
          </>}
          <label style={label}>{tx.photos} — {draft.photos.length}/{MIN_PRODUCT_PHOTOS}</label>
          <div style={{ color: MUTED, fontSize: 12.5, marginBottom: 10 }}>{isMat ? tx.matPhotos : tx.photosHint}</div>
          {draft.photos.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 10, marginBottom: 10 }}>
              {draft.photos.map((p, i) => (
                <div key={p.path} style={{ position: 'relative' }}>
                  <img src={p.url} alt="" style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: 9, display: 'block' }} />
                  <button aria-label={tx.remove} onClick={() => setDraft({ ...draft, photos: draft.photos.filter((_, j) => j !== i) })} style={{ position: 'absolute', top: -6, right: -6, width: 22, height: 22, borderRadius: '50%', background: '#000', border: `1px solid ${BORDER}`, color: 'white', fontSize: 12, cursor: 'pointer' }}>×</button>
                  <select aria-label="Tipo da foto" value={p.role} onChange={e => setDraft({ ...draft, photos: draft.photos.map((x, j) => j === i ? { ...x, role: e.target.value as ProductPhotoRole } : x) })} style={{ ...input, marginTop: 6, padding: '6px 8px', fontSize: 12 }}>
                    {PRODUCT_PHOTO_ROLES.map(r => <option key={r} value={r}>{PRODUCT_ROLE_LABEL[r][lang]}</option>)}
                  </select>
                </div>
              ))}
            </div>
          )}
          <input ref={fileRef} type="file" accept="image/*" multiple onChange={onFiles} style={{ display: 'none' }} />
          <button onClick={() => fileRef.current?.click()} disabled={!!busy || draft.photos.length >= MAX_PRODUCT_PHOTOS} style={{ padding: '9px 14px', background: 'rgba(255,109,41,0.14)', border: '1px solid rgba(255,109,41,0.5)', borderRadius: 9, color: ORANGE, fontWeight: 800, fontSize: 13, cursor: 'pointer', fontFamily: D }}>{busy === 'upload' ? tx.sending : tx.addPhotos}</button>
          {errs.photos && <div style={{ color: '#f87171', fontSize: 12.5, marginTop: 8 }}>{errs.photos}</div>}
          {!isMat && <><div style={{ color: MUTED, fontSize: 12.5, marginTop: 8 }}>{tx.turnHint}</div>
          <label style={label}>{tx.cad}</label>
          <div style={{ color: MUTED, fontSize: 12.5, marginBottom: 6 }}>{tx.cadHint}</div>
          <input type="url" value={draft.cad_url ?? ''} maxLength={500} placeholder="https://" onChange={e => setDraft({ ...draft, cad_url: e.target.value })} style={input} />
          {errs.cad_url && <div style={{ color: '#f87171', fontSize: 12.5, marginTop: 6 }}>{errs.cad_url}</div>}</>}
          {msg && <div style={{ color: '#f87171', fontSize: 13, marginTop: 8 }}>{msg}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            <button onClick={save} disabled={!!busy} style={{ padding: '11px 18px', borderRadius: 10, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, fontSize: 14, cursor: 'pointer', fontFamily: D }}>{busy === 'save' ? tx.saving : tx.save}</button>
            <button onClick={() => setDraft(null)} style={{ padding: '11px 16px', borderRadius: 10, border: `1px solid ${BORDER}`, background: 'transparent', color: MUTED, fontSize: 14, cursor: 'pointer' }}>{tx.cancel}</button>
          </div>
        </div>
      )}
      {rows === null ? <div style={{ color: MUTED, fontSize: 13 }}>{tx.loading}</div> : rows.length === 0 ? (
        <div style={{ padding: 28, textAlign: 'center', color: MUTED, fontSize: 14, background: CARD, border: `1px dashed ${BORDER}`, borderRadius: 14 }}>{tx.none} <Link to={CREATE_PATH} style={{ color: ORANGE }}>←</Link></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))', gap: 14 }}>
          {rows.map(r => (
            <div key={r.id} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, overflow: 'hidden' }}>
              {r.photos[0] ? <img src={r.photos[0].url} alt="" style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', display: 'block' }} /> : <div style={{ aspectRatio: '1 / 1', background: '#0B0704' }} />}
              <div style={{ padding: 14, display: 'grid', gap: 6 }}>
                <div style={{ color: 'white', fontWeight: 800, fontSize: 15 }}>{r.name}{r.kind === 'material' && <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 800, color: ORANGE, border: `1px solid ${ORANGE}`, borderRadius: 99, padding: '1px 7px' }}>{tx.badge}</span>}</div>
                <div style={{ color: MUTED, fontSize: 12.5 }}>{tx.nPhotos(r.photos.length)}{r.summary ? ` · ${r.summary}` : ''}</div>
                <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
                  <button onClick={() => { setErrs({}); setDraft({ id: r.id, name: r.name, summary: r.summary ?? '', specs: r.specs ?? '', photos: r.photos, cad_url: r.cad_url ?? '', kind: r.kind ?? 'peca', material: r.material ?? null, applications: r.applications ?? [] }) }} style={{ background: 'none', border: 'none', padding: 0, color: ORANGE, fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>{tx.edit}</button>
                  <button onClick={() => remove(r)} style={{ background: 'none', border: 'none', padding: 0, color: MUTED, fontSize: 13, cursor: 'pointer' }}>{tx.remove}</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
