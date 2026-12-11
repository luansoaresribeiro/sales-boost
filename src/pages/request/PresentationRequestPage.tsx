// Jornada (dono 06/12 → 07/12 (3)). /comecar: sem login → cadastro curto (StartForm, sem senha); com login → FORMULÁRIO
// ÚNICO DA EMPRESA (ficha base de todos os produtos; salva sozinho) → "O que você quer criar?" (/dashboard/criar).
// /comecar/video: as perguntas do vídeo (pacote, tipo, objetivo, chamada) → revisar e pagar (Stripe) → "Meus vídeos".
// As perguntas e a validação vêm de src/lib/presentationForm.ts; pacotes e preços de src/lib/presentationFlow.ts
// (cópias idênticas das regras do servidor).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useCompany } from '../../contexts/CompanyContext'
import { showcaseAnswers, type Product } from '../../lib/products'
import { useMaterialsFicha } from '../../lib/materialsFicha'
import TourSpacePicker from './TourSpacePicker'
import { useLang } from '../../contexts/LanguageContext'
import { supabase } from '../../lib/supabase'
import { ALL_FIELDS, type Answers, COMPANY_STEPS, companyErrors, type FieldDef, VIDEO_STEPS, validateAnswers } from '../../lib/presentationForm'
import { PRODUCTS_PATH } from '../../lib/productMode'
import { briefingPercent, currencyFor, money, onSale, priceOf, DELIVERY_BUSINESS_DAYS, isPaidStage, type PackageKey, PACKAGE_KEYS, PACKAGES, type Stage } from '../../lib/presentationFlow'
import { isLine, lineOf, typeFits, typesFor, videoType, type VideoLine } from '../../lib/videoTypes'
import StartForm from './StartForm'
import logo from '../../assets/logo.png'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.1)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const MAX_MB = 8

const TX = {
  pt: { badge: 'Briefing', title: 'Seu vídeo está tomando forma', pct: (n: number) => `Briefing ${n}% concluído`, saved: 'Salvo automaticamente', review: 'Revisar e pagar', reviewTitle: 'Revise e confirme', reviewSub: `Pagamento único. Seu vídeo fica pronto em até ${DELIVERY_BUSINESS_DAYS} dias úteis depois do pagamento e você acompanha tudo pelo painel.`, payBtn: (v: string) => `Pagar ${v} →`, paying: 'Abrindo o pagamento…', editBrief: '← Voltar ao briefing', cancelled: 'O pagamento não foi concluído. Você pode tentar de novo quando quiser.', includes: 'O que está incluído', inc: ['Roteiro feito a partir do seu briefing', 'Vídeo com a sua marca, pronto para baixar', 'Uso no site, redes, WhatsApp e propostas'], step: (i: number, n: number) => `Etapa ${i} de ${n}`, back: 'Voltar', next: 'Continuar', send: 'Revisar e pagar →', sending: 'Salvando…', required: 'obrigatório', upload: 'Enviar imagem', uploading: 'Enviando…', remove: 'Remover', fix: 'Confira os campos marcados.', fail: 'Não consegui enviar agora. Tente de novo.', locked: 'Seu pedido já está em produção.', big: `Imagem acima de ${MAX_MB} MB.`, notImg: 'Envie só imagens.', exit: 'Sair', loading: 'Carregando…', listHint: 'Um por linha', panel: 'Painel', saveBrief: 'Salvar e continuar →', titleCo: 'Conte sobre a sua empresa', titleShow: 'O vídeo do seu produto está tomando forma', titleAd: 'Seu comercial está tomando forma', lineShow: 'Vídeo do seu produto', lineVideo: 'Vídeo da sua empresa', lineAd: 'Comercial', badgeCo: (n: number) => `Ficha da empresa ${n}%`, pickPkg: 'Duração do vídeo' },
  en: { badge: 'Briefing', title: 'Your video is taking shape', pct: (n: number) => `Briefing ${n}% complete`, saved: 'Saved automatically', review: 'Review and pay', reviewTitle: 'Review and confirm', reviewSub: `One-time payment. Your video is ready within ${DELIVERY_BUSINESS_DAYS} business days after payment and you follow everything in your dashboard.`, payBtn: (v: string) => `Pay ${v} →`, paying: 'Opening payment…', editBrief: '← Back to the briefing', cancelled: 'The payment was not completed. You can try again whenever you like.', includes: "What's included", inc: ['Script built from your briefing', 'Video with your brand, ready to download', 'Use it on your website, social media, WhatsApp and proposals'], step: (i: number, n: number) => `Step ${i} of ${n}`, back: 'Back', next: 'Continue', send: 'Review and pay →', sending: 'Saving…', required: 'required', upload: 'Upload image', uploading: 'Uploading…', remove: 'Remove', fix: 'Check the highlighted fields.', fail: "Couldn't send now. Please try again.", locked: 'Your request is already in production.', big: `Image over ${MAX_MB} MB.`, notImg: 'Images only.', exit: 'Sign out', loading: 'Loading…', listHint: 'One per line', panel: 'Dashboard', saveBrief: 'Save and continue →', titleCo: 'Tell us about your business', titleShow: 'Your product video is taking shape', titleAd: 'Your commercial is taking shape', lineShow: 'Your product video', lineVideo: 'Your business video', lineAd: 'Commercial', badgeCo: (n: number) => `Business profile ${n}%`, pickPkg: 'Video length' },
} as const

const input: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: 10, color: 'white', fontSize: 15, padding: '12px 14px', fontFamily: 'inherit' }

export default function PresentationRequestPage({ mode = 'empresa' }: { mode?: 'empresa' | 'video' }) {
  const STEPS = mode === 'video' ? VIDEO_STEPS : COMPANY_STEPS
  const stepWithError = (errs: Record<string, string>) => STEPS.findIndex(st => st.fields.some(f => errs[f.key]))
  const { session, user, signOut } = useAuth()
  const { company, refreshCompany } = useCompany()
  const { lang } = useLang()
  const tx = TX[lang]
  const navigate = useNavigate()
  const draftKey = `sb_pedido_${user?.id ?? 'x'}`
  const [answers, setAnswers] = useState<Answers>({})
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [uploading, setUploading] = useState('')
  const [review, setReview] = useState(false)
  const [pkg, setPkg] = useState<PackageKey>('60')
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const cancelledPay = new URLSearchParams(window.location.search).get('pagamento') === 'cancelado'
  // Passeio pelo espaço (dono, 11/12 (24)): mesma tela de "Gerar meus vídeos", com a escolha do espaço; não abre pedido de vídeo.
  const tourPick = mode === 'video' && new URLSearchParams(window.location.search).get('linha') === 'tour'
  const top = useRef<HTMLDivElement>(null)
  // Fotos aceitas: as do pedido e (09/12) as da aba Produtos da própria empresa (mesma regra do servidor).
  const assetPrefix = useMemo(() => [`${SUPABASE_URL}/storage/v1/object/public/post-images/references/pedido/${user?.id}/`, ...(company?.id ? [`${SUPABASE_URL}/storage/v1/object/public/post-images/renders/${company.id}/`] : [])], [user?.id, company?.id])

  // Carrega: pedido já enviado (para editar) > rascunho do navegador > nome da empresa, se houver.
  useEffect(() => {
    if (!session) return
    let alive = true
    void fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'get' }) })
      .then(r => r.json()).then((d: { company?: { brief?: Answers | null } | null; request?: { answers: Answers; status: string; package?: string } | null; draft_id?: string | null }) => {
        if (!alive) return
        // Vários vídeos por empresa (dono, 11/12 (23)): o formulário é sempre o do RASCUNHO. Com vídeo já pago ou em
        // produção e nenhum rascunho, "Gerar meus vídeos" abre um pedido novo (antes mandava para "Meus vídeos").
        if (d.draft_id === null && d.request && isPaidStage(d.request.status as Stage)) { d.request = null; try { localStorage.removeItem(draftKey) } catch { /* sem storage */ } }
        const st = d.request?.status as Stage | undefined
        const open = st && !['cancelled', 'declined'].includes(st) && !isPaidStage(st)
        let draft: Answers | null = null
        try { draft = JSON.parse(localStorage.getItem(draftKey) ?? 'null') } catch { /* sem storage */ }
        const brief = d.company?.brief && typeof d.company.brief === 'object' ? d.company.brief : null
        const server = open && d.request ? { ...(brief ?? {}), ...d.request.answers } : brief
        // O que tem mais resposta ganha (a conta, salva sozinha, ou o rascunho deste navegador).
        const filled = (a: Answers | null) => (a ? Object.keys(a).length : -1)
        setAnswers(filled(server) >= filled(draft) && server ? server : draft ?? (company?.business_name ? { business_name: company.business_name } : {}))
        const p = (d.request as { package?: string } | null | undefined)?.package as PackageKey | undefined
        if (p && PACKAGE_KEYS.includes(p)) setPkg(p)
        if (mode === 'video' && (cancelledPay || st === 'briefing_done' || st === 'submitted')) setReview(true)
        setLoaded(true)
      }).catch(() => { if (alive) setLoaded(true) })
    return () => { alive = false }
  }, [session]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (loaded) try { localStorage.setItem(draftKey, JSON.stringify(answers)) } catch { /* sem storage */ } }, [answers, loaded, draftKey])
  // Salva na conta sozinho (1,5 s depois da última mudança): o cliente continua em qualquer aparelho, pelo link do e-mail.
  useEffect(() => {
    if (!loaded || !session || review || tourPick) return
    const t = setTimeout(() => {
      void fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save', answers, package: pkg, lang }) })
        .then(r => { if (r.ok) setSavedAt(Date.now()) }).catch(() => null)
    }, 1500)
    return () => clearTimeout(t)
  }, [answers, loaded, session, review, pkg, tourPick])
  // Linha do vídeo (dono, 09/12; 10/12 (4) + comercial): /comecar/video?linha=showcase|comercial abre a linha; sem parâmetro, vale o que o pedido já tem.
  const line: VideoLine = isLine(answers.line) ? answers.line : 'apresentacao'
  useEffect(() => {
    if (!loaded || mode !== 'video') return
    const asked = new URLSearchParams(window.location.search).get('linha')
    if (asked === 'tour') return
    setAnswers(a => {
      const cur = isLine(a.line) ? a.line : 'apresentacao'
      // Vídeo da empresa e comercial guardados (11/12 (26)): pedido novo cai no vídeo do produto.
      const want = isLine(asked) && onSale(asked) ? asked : onSale(cur) ? cur : 'showcase'
      if (cur === want) return a
      const n: Answers = { ...a }
      if (want === 'apresentacao') delete n.line; else n.line = want
      const vt = videoType(n.video_type)
      if (vt && lineOf(vt) !== want) delete n.video_type
      return n
    })
  }, [loaded, mode])
  // A duração do briefing segue o pacote (não se pergunta duas vezes); tipo que não combina com o pacote é limpo (07/12 (2)).
  useEffect(() => {
    if (!loaded) return
    setAnswers(a => {
      if (a.duration === pkg && (!a.video_type || typeFits(a.video_type, pkg))) return a
      const n: Answers = { ...a, duration: pkg }
      if (n.video_type && !typeFits(n.video_type, pkg)) delete n.video_type
      return n
    })
  }, [pkg, loaded])
  const pct = briefingPercent(answers, mode === 'video' ? ALL_FIELDS : COMPANY_STEPS.flatMap(x => x.fields))

  const s = STEPS[step]
  const set = (k: string, v: Answers[string] | undefined) => setAnswers(a => { const n = { ...a }; if (v === undefined || v === '' || (Array.isArray(v) && !v.length)) delete n[k]; else n[k] = v; return n })
  const stepErrors = useMemo(() => {
    const { errors: all } = validateAnswers(answers, assetPrefix)
    return Object.fromEntries(Object.entries(all).filter(([k]) => s.fields.some(f => f.key === k)))
  }, [answers, s, assetPrefix])

  const go = (i: number) => { setStep(i); setMsg(''); top.current?.scrollIntoView({ behavior: 'smooth' }) }
  const next = () => { if (Object.keys(stepErrors).length) { setErrors(stepErrors); setMsg(tx.fix); return } setErrors({}); go(step + 1) }

  const upload = async (f: FieldDef, files: FileList | null) => {
    if (!files?.length || !user) return
    const room = f.type === 'images' ? (f.items ?? 8) - ((answers[f.key] as string[] | undefined)?.length ?? 0) : 1
    const list = Array.from(files).slice(0, Math.max(0, room))
    if (list.some(x => !x.type.startsWith('image/'))) { setMsg(tx.notImg); return }
    if (list.some(x => x.size > MAX_MB * 1024 * 1024)) { setMsg(tx.big); return }
    setUploading(f.key); setMsg('')
    const urls: string[] = []
    for (const file of list) {
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg'
      const path = `references/pedido/${user.id}/${crypto.randomUUID()}.${ext}`
      const { error } = await supabase.storage.from('post-images').upload(path, file, { contentType: file.type, upsert: false })
      if (error) { setMsg(tx.fail); break }
      urls.push(supabase.storage.from('post-images').getPublicUrl(path).data.publicUrl)
    }
    if (f.type === 'image') set(f.key, urls[0])
    else set(f.key, [...((answers[f.key] as string[] | undefined) ?? []), ...urls])
    setUploading('')
  }

  const submit = async () => {
    if (!session) return
    const { errors: all } = validateAnswers(answers, assetPrefix)
    if (Object.keys(companyErrors(all)).length) { navigate('/comecar'); return } // falta algo da ficha da empresa
    if (Object.keys(all).length) { setErrors(all); setMsg(tx.fix); go(Math.max(0, stepWithError(all))); return }
    setBusy(true); setMsg('')
    const r = await fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'submit', answers, lang }) }).catch(() => null)
    const d = await r?.json().catch(() => ({})) as { error?: string; code?: string; fields?: Record<string, string> } | undefined
    if (!r?.ok) {
      setBusy(false)
      if (d?.fields) { setErrors(d.fields); go(Math.max(0, stepWithError(d.fields))) }
      setMsg(d?.code === 'locked' ? tx.locked : d?.code === 'invalid' ? tx.fix : tx.fail)
      return
    }
    await refreshCompany()
    setBusy(false); setReview(true); top.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Formulário único da empresa (07/12 (3)): grava a ficha e leva para "O que você quer criar?".
  const saveBrief = async () => {
    if (!session) return
    const { errors: all } = validateAnswers(answers, assetPrefix)
    const bad = companyErrors(all)
    if (Object.keys(bad).length) { setErrors(bad); setMsg(tx.fix); go(Math.max(0, stepWithError(bad))); return }
    setBusy(true); setMsg('')
    const r = await fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'brief', answers }) }).catch(() => null)
    const d = await r?.json().catch(() => ({})) as { fields?: Record<string, string> } | undefined
    setBusy(false)
    if (!r?.ok) { if (d?.fields) { setErrors(d.fields); go(Math.max(0, stepWithError(d.fields))) } setMsg(d?.fields ? tx.fix : tx.fail); return }
    await refreshCompany()
    navigate('/dashboard/criar')
  }

  const pay = async () => {
    if (!session) return
    setBusy(true); setMsg('')
    const r = await fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'checkout', package: pkg, lang }) }).catch(() => null)
    const d = await r?.json().catch(() => ({})) as { url?: string; error?: string } | undefined
    if (!r?.ok || !d?.url) { setBusy(false); setMsg(d?.error ?? tx.fail); return }
    try { localStorage.removeItem(draftKey) } catch { /* sem storage */ }
    window.location.href = d.url
  }

  // Product Showcase (09/12): o produto vem da aba Produtos — aqui só se escolhe; nome, fotos e especificações vêm do cadastro.
  const [products, setProducts] = useState<(Product & { id: string })[] | null>(null)
  useEffect(() => {
    if (mode !== 'video' || line !== 'showcase' || !session || products) return
    void fetch(`${SUPABASE_URL}/functions/v1/products`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'list' }) })
      .then(r => r.json()).then((d: { ok?: boolean; products?: (Product & { id: string })[] }) => setProducts(d.ok ? d.products ?? [] : [])).catch(() => setProducts([]))
  }, [mode, line, session, products])
  const pickProduct = (p: Product & { id: string }) => setAnswers(a => { const n: typeof a = { ...a, ...showcaseAnswers(p) }; if (p.kind !== 'material') { delete n.product_kind; delete n.applications } else if (a.product_id !== p.id) n.applications = []; return n })
  // Material (11/12 (21)): "Em qual ambiente?" — só os ambientes que o material permite (até 3); nenhum = "Deixe com a gente".
  const ficha = useMaterialsFicha()
  const picked = products?.find(p => p.id === answers.product_id)
  const pickedMat = picked?.kind === 'material' ? picked : null
  const envs = Array.isArray(answers.applications) ? answers.applications as string[] : []
  const toggleEnv = (k: string) => setAnswers(a => { const cur = Array.isArray(a.applications) ? a.applications as string[] : []; return { ...a, applications: cur.includes(k) ? cur.filter(x => x !== k) : [...cur, k].slice(0, 3) } })
  const envPicker = () => pickedMat && (
    <div key="env-picker" style={{ marginTop: 16 }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: 'white', marginBottom: 4 }}>{lang === 'pt' ? 'Em qual ambiente?' : 'In which room?'}</div>
      <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 8 }}>{lang === 'pt' ? 'Escolha até 3 (com mais de um, a mesma pedra aparece nos ambientes escolhidos). Sem escolher, a gente decide e varia de um vídeo para outro.' : 'Pick up to 3 (with more than one, the same material appears in each room). If you skip, we choose and vary between videos.'}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
        <button type="button" aria-pressed={envs.length === 0} onClick={() => setAnswers(a => ({ ...a, applications: [] }))} style={envBtn(envs.length === 0)}>{envs.length === 0 ? '✓ ' : ''}{lang === 'pt' ? 'Deixe com a gente' : 'Leave it to us'}</button>
        {(pickedMat.applications ?? []).map(k => { const on = envs.includes(k); const lab = ficha?.applications.find(a => a.key === k)?.[lang] ?? k; return (
          <button key={k} type="button" aria-pressed={on} disabled={!on && envs.length >= 3} onClick={() => toggleEnv(k)} style={envBtn(on)}>{on ? '✓ ' : ''}{lab}</button>) })}
      </div>
    </div>)
  const productPicker = () => (
    <div key="product-picker" style={{ marginBottom: 22 }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: 'white', marginBottom: 8 }}>{lang === 'pt' ? 'Qual produto?' : 'Which product?'}<span style={{ color: ORANGE }}> *</span></div>
      {products === null ? <div style={{ color: MUTED, fontSize: 13 }}>{tx.loading}</div> : products.length === 0 ? (
        <div style={{ color: MUTED, fontSize: 13.5 }}>{lang === 'pt' ? 'Você ainda não cadastrou produtos.' : 'You have no products yet.'} <Link to={PRODUCTS_PATH} style={{ color: ORANGE, fontWeight: 800 }}>{lang === 'pt' ? 'Cadastrar produto →' : 'Add a product →'}</Link></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8 }}>
          {products.map(p => { const on = answers.product_id === p.id; return (
            <button key={p.id} type="button" aria-pressed={on} onClick={() => pickProduct(p)} style={{ textAlign: 'left', padding: 0, borderRadius: 11, overflow: 'hidden', cursor: 'pointer', border: `2px solid ${on ? ORANGE : errors.product_name ? '#f87171' : BORDER}`, background: 'transparent', color: 'white' }}>
              {p.photos[0] && <img src={p.photos[0].url} alt="" style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', display: 'block' }} />}
              <div style={{ padding: '8px 10px', fontSize: 13, fontWeight: 800 }}>{on ? '✓ ' : ''}{p.name}<div style={{ color: MUTED, fontWeight: 500, fontSize: 11.5 }}>{p.photos.length} {lang === 'pt' ? 'fotos' : 'photos'}</div></div>
            </button>) })}
        </div>)}
      {errors.product_name && <div role="alert" style={{ fontSize: 12, color: '#f87171', marginTop: 6 }}>{lang === 'pt' ? 'Escolha um produto.' : 'Pick a product.'}</div>}
      {envPicker()}
    </div>
  )

  const field = (f: FieldDef) => {
    if (line === 'showcase' && f.key === 'product_name') return productPicker()
    if (line === 'showcase' && (f.key === 'product_photos' || f.key === 'product_specs')) return null
    if (line === 'showcase' && pickedMat && (f.key === 'scene' || f.key === 'scene_note')) return null
    const v = answers[f.key]
    const err = errors[f.key]
    const label = <label htmlFor={`f-${f.key}`} style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'white', marginBottom: 6 }}>{f.label[lang]}{f.required && <span style={{ color: ORANGE }}> *</span>}</label>
    const hint = f.hint && <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 8 }}>{f.hint[lang]}</div>
    const errEl = err && <div role="alert" style={{ fontSize: 12, color: '#f87171', marginTop: 6 }}>{err === 'obrigatório' ? tx.required : err}</div>
    const box = (el: React.ReactNode) => <div key={f.key} style={{ marginBottom: 22 }}>{f.type !== 'confirm' && label}{hint}{el}{errEl}</div>
    const st = { ...input, borderColor: err ? '#f87171' : BORDER }
    if (f.type === 'textarea') return box(<textarea id={`f-${f.key}`} rows={4} maxLength={f.max} value={(v as string) ?? ''} onChange={e => set(f.key, e.target.value)} style={st} />)
    if (f.type === 'list') return box(<textarea id={`f-${f.key}`} rows={5} placeholder={tx.listHint} value={Array.isArray(v) ? v.join('\n') : ''} onChange={e => set(f.key, e.target.value.split('\n').slice(0, f.items ?? 5))} style={st} />)
    if (f.key === 'video_type') return box(
      // Tipo de vídeo (07/12 (2)): só os que combinam com a duração do pacote, com a explicação de cada um.
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
        {typesFor(pkg, line).map(t => { const on = v === t.key; return (
          <button key={t.key} type="button" aria-pressed={on} onClick={() => set(f.key, t.key)} style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 11, cursor: 'pointer', border: `1px solid ${on ? ORANGE : err ? '#f87171' : BORDER}`, background: on ? 'rgba(255,109,41,0.15)' : 'transparent', color: 'white' }}>
            <div style={{ fontSize: 14, fontWeight: 800 }}>{on ? '✓ ' : ''}{t.name[lang]}</div>
            <div style={{ fontSize: 12.5, color: MUTED, lineHeight: 1.4, marginTop: 3 }}>{t.desc[lang]}</div>
          </button>) })}
      </div>)
    if (f.type === 'select') return box(
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {f.options!.map(o => { const on = (v ?? f.default) === o.value; return <button key={o.value} type="button" aria-pressed={on} onClick={() => set(f.key, o.value)} style={{ padding: '10px 14px', borderRadius: 10, fontSize: 14, cursor: 'pointer', border: `1px solid ${on ? ORANGE : BORDER}`, background: on ? 'rgba(255,109,41,0.15)' : 'transparent', color: 'white', fontWeight: on ? 700 : 500 }}>{o.label[lang]}</button> })}
      </div>)
    if (f.type === 'multi') { const cur = Array.isArray(v) ? v as string[] : []; return box(
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {f.options!.map(o => { const on = cur.includes(o.value); return <button key={o.value} type="button" aria-pressed={on} onClick={() => set(f.key, on ? cur.filter(x => x !== o.value) : [...cur, o.value])} style={{ padding: '10px 14px', borderRadius: 10, fontSize: 14, cursor: 'pointer', border: `1px solid ${on ? ORANGE : BORDER}`, background: on ? 'rgba(255,109,41,0.15)' : 'transparent', color: 'white', fontWeight: on ? 700 : 500 }}>{on ? '✓ ' : ''}{o.label[lang]}</button> })}
      </div>) }
    if (f.type === 'confirm') return box(
      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14, color: 'white', cursor: 'pointer' }}>
        <input type="checkbox" checked={v === true} onChange={e => set(f.key, e.target.checked ? true : undefined)} style={{ marginTop: 3, accentColor: ORANGE }} />{f.label[lang]}
      </label>)
    if (f.type === 'image' || f.type === 'images') { const list = f.type === 'image' ? (v ? [v as string] : []) : ((v as string[] | undefined) ?? []); const full = list.length >= (f.type === 'image' ? 1 : f.items ?? 8); return box(
      <div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: list.length ? 10 : 0 }}>
          {list.map(u => (
            <div key={u} style={{ position: 'relative' }}>
              <img src={u} alt="" style={{ width: 92, height: 92, objectFit: 'cover', borderRadius: 10, border: `1px solid ${BORDER}`, background: '#111' }} />
              <button type="button" aria-label={tx.remove} onClick={() => set(f.key, f.type === 'image' ? undefined : list.filter(x => x !== u))} style={{ position: 'absolute', top: -8, right: -8, width: 24, height: 24, borderRadius: 99, border: 'none', background: '#000', color: 'white', cursor: 'pointer' }}>×</button>
            </div>
          ))}
        </div>
        {!full && <label style={{ display: 'inline-block', padding: '10px 14px', borderRadius: 10, border: `1px dashed ${BORDER}`, color: 'white', fontSize: 14, cursor: 'pointer' }}>
          {uploading === f.key ? tx.uploading : `＋ ${tx.upload}`}
          <input type="file" accept="image/*" multiple={f.type === 'images'} hidden disabled={!!uploading} onChange={e => { void upload(f, e.target.files); e.target.value = '' }} />
        </label>}
      </div>) }
    return box(<input id={`f-${f.key}`} type={f.type === 'url' ? 'url' : 'text'} maxLength={f.max} value={(v as string) ?? ''} onChange={e => set(f.key, e.target.value)} style={st} />)
  }

  const n = STEPS.length
  const last = step === n - 1
  const cur = currencyFor(lang)
  const header = (
    // Espaço à direita para o seletor de idioma flutuante (PT/EN) não cobrir os botões no celular.
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '14px 112px 14px 18px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'white', fontWeight: 800 }}><img src={logo} alt="" style={{ width: 30, height: 30, borderRadius: 8 }} />SalesBoost</Link>
      {user && <div style={{ display: 'flex', gap: 8 }}>
        {company && <Link to="/dashboard" style={{ padding: '8px 12px', border: `1px solid ${BORDER}`, borderRadius: 8, color: MUTED, fontSize: 13, textDecoration: 'none' }}>{tx.panel}</Link>}
        <button onClick={async () => { await signOut(); navigate('/') }} style={{ padding: '8px 12px', background: 'transparent', border: `1px solid ${BORDER}`, borderRadius: 8, color: MUTED, fontSize: 13, cursor: 'pointer' }}>{tx.exit}</button>
      </div>}
    </header>
  )
  // Sem login: o cadastro curto. Entrou (conta nova) → recarrega a empresa e segue para o briefing.
  if (!user) return (
    <div ref={top} style={{ minHeight: '100vh', background: '#0E0B0A', color: 'white' }}>
      {header}
      <main style={{ maxWidth: 680, margin: '0 auto', padding: '32px 16px 80px' }}><StartForm onReady={() => { void refreshCompany() }} /></main>
    </div>
  )
  if (tourPick) return (
    <div ref={top} style={{ minHeight: '100vh', background: '#0E0B0A', color: 'white' }}>
      {header}
      <main style={{ maxWidth: 680, margin: '0 auto', padding: '32px 16px 80px' }}><TourSpacePicker lang={lang} /></main>
    </div>
  )
  return (
    <div ref={top} style={{ minHeight: '100vh', background: '#0E0B0A', color: 'white' }}>
      {header}
      <main style={{ maxWidth: 680, margin: '0 auto', padding: '32px 16px 80px' }}>
        {review ? (
          <>
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#4ade80' }}>● {tx.pct(pct)}</div>
            <h1 style={{ fontFamily: D, fontSize: 'clamp(1.8rem,5vw,2.6rem)', fontWeight: 900, letterSpacing: '-0.03em', margin: '8px 0 10px' }}>{tx.reviewTitle}</h1>
            <p style={{ color: MUTED, fontSize: 14.5, lineHeight: 1.55, margin: '0 0 20px' }}>{tx.reviewSub}</p>
            {cancelledPay && <div role="status" style={{ padding: 12, borderRadius: 10, border: '1px solid rgba(251,191,36,0.4)', color: '#FBBF24', fontSize: 14, marginBottom: 16 }}>{tx.cancelled}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginBottom: 18 }}>
              {PACKAGE_KEYS.map(k => { const q = PACKAGES[k]; const on = pkg === k; return (
                <button key={k} type="button" aria-pressed={on} onClick={() => setPkg(k)} style={{ textAlign: 'left', padding: '14px 16px', borderRadius: 12, cursor: 'pointer', border: `1.5px solid ${on ? ORANGE : BORDER}`, background: on ? 'rgba(255,109,41,0.12)' : 'transparent', color: 'white' }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{q.name[lang]}</div>
                  <div style={{ fontFamily: D, fontSize: 24, fontWeight: 900, margin: '4px 0' }}>{money(priceOf(line, k, cur), cur)}</div>
                  <div style={{ fontSize: 12, color: MUTED, lineHeight: 1.4 }}>{q.scope[lang]}</div>
                </button>) })}
            </div>
            <div style={{ padding: 18, borderRadius: 14, border: `1px solid ${BORDER}`, background: 'rgba(255,255,255,0.03)', marginBottom: 18 }}>
              <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>{tx.includes}</div>
              {tx.inc.map(x => <div key={x} style={{ fontSize: 14, color: 'white', padding: '3px 0' }}>✓ {x}</div>)}
              <div style={{ fontSize: 14, color: 'white', padding: '3px 0' }}>✓ {PACKAGES[pkg].name[lang]} · {PACKAGES[pkg].scope[lang]}</div>
            </div>
            {msg && <div role="alert" style={{ color: '#f87171', fontSize: 14, marginBottom: 14 }}>{msg}</div>}
            <button type="button" onClick={pay} disabled={busy} style={{ width: '100%', padding: '15px', borderRadius: 12, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, fontSize: 16, cursor: busy ? 'default' : 'pointer' }}>{busy ? tx.paying : tx.payBtn(money(priceOf(line, pkg, cur), cur))}</button>
            <button type="button" onClick={() => { setReview(false); setStep(0) }} disabled={busy} style={{ marginTop: 12, background: 'none', border: 'none', color: MUTED, fontSize: 14, cursor: 'pointer' }}>{tx.editBrief}</button>
          </>
        ) : (
          <>
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#4ade80' }}>● {mode === 'video' ? tx.pct(pct) : tx.badgeCo(pct)}{savedAt && <span style={{ color: MUTED, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}> · {tx.saved}</span>}</div>
            <h1 style={{ fontFamily: D, fontSize: 'clamp(1.8rem,5vw,2.6rem)', fontWeight: 900, letterSpacing: '-0.03em', margin: '8px 0 18px' }}>{mode === 'video' ? (line === 'showcase' ? tx.titleShow : line === 'comercial' ? tx.titleAd : tx.title) : tx.titleCo}</h1>
            <div style={{ display: 'flex', gap: 5, marginBottom: 8 }} aria-hidden>
              {STEPS.map((x, i) => <button key={x.key} type="button" onClick={() => i < step && go(i)} title={x.title[lang]} style={{ flex: 1, height: 5, borderRadius: 4, border: 'none', padding: 0, cursor: i < step ? 'pointer' : 'default', background: i <= step ? ORANGE : 'rgba(255,255,255,0.1)' }} />)}
            </div>
            <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 26 }}>{tx.step(step + 1, n)}</div>
            {!loaded ? <div style={{ color: MUTED }}>{tx.loading}</div> : (
              <>
                <h2 style={{ fontFamily: D, fontSize: 24, fontWeight: 800, margin: 0 }}>{s.title[lang]}</h2>
                <p style={{ color: MUTED, fontSize: 14, margin: '4px 0 22px' }}>{s.intro[lang]}</p>
                {mode === 'video' && step === 0 && (
                  <div style={{ marginBottom: 22 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'white', marginBottom: 8 }}>{tx.pickPkg}<span style={{ color: ORANGE }}> *</span></div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {PACKAGE_KEYS.map(k => <button key={k} type="button" aria-pressed={pkg === k} onClick={() => setPkg(k)} style={{ padding: '10px 16px', borderRadius: 10, fontSize: 15, fontWeight: 800, cursor: 'pointer', border: `1.5px solid ${pkg === k ? ORANGE : BORDER}`, background: pkg === k ? 'rgba(255,109,41,0.15)' : 'transparent', color: 'white' }}>{PACKAGES[k].seconds} s</button>)}
                    </div>
                  </div>)}
                {s.fields.filter(f => f.key !== 'duration' && (!f.onlyFor || f.onlyFor.includes(String(answers.video_type ?? '')))).map(field)}
                {msg && <div role="alert" style={{ color: '#f87171', fontSize: 14, marginBottom: 14 }}>{msg}</div>}
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 10 }}>
                  <button type="button" onClick={() => go(step - 1)} disabled={step === 0 || busy} style={{ padding: '13px 18px', borderRadius: 10, border: `1px solid ${BORDER}`, background: 'transparent', color: step === 0 ? 'rgba(255,255,255,0.3)' : 'white', fontSize: 15, cursor: step === 0 ? 'default' : 'pointer' }}>{tx.back}</button>
                  <button type="button" onClick={last ? (mode === 'video' ? submit : saveBrief) : next} disabled={busy || !!uploading} style={{ padding: '13px 22px', borderRadius: 10, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, fontSize: 15, cursor: busy ? 'default' : 'pointer', minWidth: 150 }}>{last ? (busy ? tx.sending : mode === 'video' ? tx.send : tx.saveBrief) : `${tx.next} →`}</button>
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}
const envBtn = (on: boolean): React.CSSProperties => ({ textAlign: 'left', padding: '10px 12px', borderRadius: 10, cursor: 'pointer', fontSize: 13, fontWeight: 700, border: `2px solid ${on ? '#FF6D29' : 'rgba(255,255,255,0.1)'}`, background: on ? 'rgba(255,109,41,0.12)' : 'transparent', color: 'white' })
