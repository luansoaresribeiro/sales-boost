// "O que você quer criar?" (dono, 07/12 (3)): a porta de entrada da plataforma. A ficha da empresa (formulário único) é a
// base de tudo; aqui o cliente escolhe o produto: vídeo de apresentação (fluxo atual) ou tour virtual de qualquer espaço
// (chega na etapa P3 da frente "Plataforma"; até lá aparece como "em breve", sem venda).
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useLang } from '../../contexts/LanguageContext'
import { type Answers, companyErrors, validateAnswers } from '../../lib/presentationForm'
import { BONUS_TEXT, currencyFor, isOpenStage, onSale, isPaidStage, money, priceLineText, STAGING_PRICE, type Stage, TOUR_PRICES } from '../../lib/presentationFlow'
import { PRESENTATION_PATH, PRODUCTS_PATH } from '../../lib/productMode'
import GuideOverlay from '../../components/GuideOverlay'
import { CREATE_GUIDE, GUIDE_KEY, shouldShowGuide, visibleSteps, type GuideStep } from '../../lib/guideSteps'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.08)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
// Exemplos (dono, 09/12): vídeo de apresentação = o motion da Sales Boost (o mesmo do site), inteiro na caixa (bordas pretas);
// tour = o da Tespon (exemplo público autorizado em 20/11), cortado antes da tela final azul com a marca (dono, 09/12 (6)).
// Product Showcase ainda sem exemplo.
// Exemplo (dono, 10/12): toca sozinho, sem som e em loop, sem botões — é só demonstração. Pausar, som e tela cheia ficam
// dentro do vídeo de verdade, depois de clicar em gerar.
type Demo = { src: string; poster?: string; fit?: 'cover' | 'contain' }
const DEMO: Record<'video' | 'tour' | 'showcase', Demo> = {
  video: { src: '/videos/salesboost-motion.mp4', poster: '/videos/salesboost-motion.jpg', fit: 'contain' },
  tour: { src: '/videos/tour-exemplo.mp4', poster: '/videos/tour-exemplo.jpg' },
  // Bancada de pedra (rodada 4 do teste, filme v3) — exemplo autorizado pelo dono em 10/12 (5), só dentro da plataforma.
  showcase: { src: '/videos/produto-exemplo.mp4', poster: '/videos/produto-exemplo.jpg', fit: 'contain' },
}

const TX = {
  pt: {
    demo: 'Exemplo', demoSoon: 'Exemplo em breve', hi: 'Gerar meus vídeos', sub: 'A ficha da sua empresa já guia tudo. Escolha o vídeo, responda poucas perguntas e pronto.',
    brief: 'Ficha da empresa', briefOk: 'completa', briefTodo: 'falta completar', edit: 'Editar', complete: 'Completar a ficha →',
    videoT: '🎬 Vídeo da sua empresa', videoTech: 'Motion Graphics', videoD: 'Texto, ícones e a sua marca animados para apresentar a empresa, um produto ou uma oferta. Pronto em até 5 dias úteis.',
    videoGo: 'Gerar meus vídeos', videoOpen: 'Gerar meus vídeos', videoSee: 'Ver meus vídeos →',
    showT: '📦 Vídeo do seu produto', showTech: 'Product Showcase · HDR', showD: 'O seu produto como protagonista, feito a partir das fotos reais dele.', showL: ['Hero Product Film — close-ups, textura, luz e movimento', 'Lifestyle Product Film — o produto aplicado no ambiente', 'Features & Details — acabamento, espessura, textura e tonalidade', 'Product Reveal — revelação cinematográfica de lançamento'], showGo: 'Gerar meus vídeos', showAdd: 'Cadastrar meus produtos →', showNone: 'Primeiro cadastre o produto (fotos reais) na aba Produtos.',
    tourT: '🏠 Passeio pelo seu espaço', tourTech: 'Tour virtual · HDR', tourD: 'Para qualquer espaço — imóvel, Airbnb, hotel, restaurante, loja ou clínica — feito com as fotos reais dos ambientes.', tourOpts: ['🎬 Tour em vídeo — um passeio em vídeo pelo espaço', '🧭 Tour interativo — a pessoa navega pelos ambientes; com foto 360° o ambiente gira por completo'],
    tourP: `A partir de ${money(TOUR_PRICES[0].price.brl, 'brl')} · mobiliar um ambiente ${money(STAGING_PRICE.brl, 'brl')}`, adT: '📣 Comercial', adTech: 'Anúncio cinematográfico', adD: 'Um anúncio para vender, feito com as suas fotos reais e direção de cinema: gancho forte, uma mensagem e chamada para comprar.', adL: ['Produto ou serviço', 'Oferta ou promoção', 'A sua marca'], adGo: 'Gerar meus vídeos', soon: 'Em breve', spacesGo: 'Gerar meus vídeos', guide: 'Rever o guia', needBrief: 'Complete a ficha da empresa para criar.',
  },
  en: {
    demo: 'Example', demoSoon: 'Example coming soon', hi: 'Create my videos', sub: 'Your business profile guides everything. Pick a video, answer a few questions and that is it.',
    brief: 'Business profile', briefOk: 'complete', briefTodo: 'needs completing', edit: 'Edit', complete: 'Complete the profile →',
    videoT: '🎬 Your business video', videoTech: 'Motion Graphics', videoD: 'Text, icons and your brand in motion to present your business, a product or an offer. Ready within 5 business days.',
    videoGo: 'Create my videos', videoOpen: 'Create my videos', videoSee: 'See my videos →',
    showT: '📦 Your product video', showTech: 'Product Showcase · HDR', showD: 'Your product as the star, made from its real photos.', showL: ['Hero Product Film — close-ups, texture, light and motion', 'Lifestyle Product Film — the product in a real-life setting', 'Features & Details — finish, thickness, texture and tone', 'Product Reveal — a cinematic launch reveal'], showGo: 'Create my videos', showAdd: 'Add my products →', showNone: 'First add the product (real photos) in the Products tab.',
    tourT: '🏠 Walk through your space', tourTech: 'Virtual tour · HDR', tourD: 'For any space — property, Airbnb, hotel, restaurant, store or clinic — made from real photos of each room.', tourOpts: ['🎬 Video tour — a video walk through the space', '🧭 Interactive tour — people navigate the rooms; with a 360° photo the room spins all the way around'],
    tourP: `From ${money(TOUR_PRICES[0].price.usd, 'usd')} · furnish a room ${money(STAGING_PRICE.usd, 'usd')}`, adT: '📣 Commercial', adTech: 'Cinematic ad', adD: 'An ad that sells, made from your real photos with cinematic direction: a strong hook, one message and a call to buy.', adL: ['Product or service', 'Offer or promotion', 'Your brand'], adGo: 'Create my videos', soon: 'Coming soon', spacesGo: 'Create my videos', guide: 'Replay the guide', needBrief: 'Complete your business profile to create.',
  },
} as const

export default function CreateHubPage() {
  const { session, user } = useAuth()
  const { lang } = useLang()
  const tx = TX[lang]
  const cur = currencyFor(lang)
  const [state, setState] = useState<{ briefDone: boolean; stage: Stage | null; hasPaid: boolean } | null>(null)

  useEffect(() => {
    if (!session) return
    void fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'get' }) })
      .then(r => r.json()).then((d: { company?: { brief?: Answers | null } | null; request?: { answers: Answers; status: Stage } | null; requests?: { status: Stage }[] }) => {
        const prefix = `${SUPABASE_URL}/storage/v1/object/public/post-images/references/pedido/${user?.id}/`
        const src = d.company?.brief ?? d.request?.answers ?? {}
        setState({ briefDone: Object.keys(companyErrors(validateAnswers(src, prefix).errors)).length === 0, stage: d.request?.status ?? null, hasPaid: (d.requests ?? (d.request ? [d.request] : [])).some(r => isPaidStage(r.status)) })
      }).catch(() => setState({ briefDone: false, stage: null, hasPaid: false }))
  }, [session, user?.id])

  // Guia na tela (P5): na 1ª vez, depois que a página carrega; "Rever o guia" mostra de novo.
  const [guide, setGuide] = useState<GuideStep[] | null>(null)
  const startGuide = (forced: boolean) => {
    let seen: string | null = null
    try { seen = localStorage.getItem(GUIDE_KEY) } catch { /* sem armazenamento: mostra */ }
    if (!shouldShowGuide(seen, forced)) return
    const steps = visibleSteps(CREATE_GUIDE, t => !!document.querySelector(`[data-guide="${t}"]`))
    if (!steps.length) return
    setGuide(steps)
    // marca como visto já ao abrir: se a pessoa tocar no ponto destacado e sair da página, não volta sozinho
    try { localStorage.setItem(GUIDE_KEY, '1') } catch { /* ok */ }
  }
  useEffect(() => {
    if (!state) return
    const t = window.setTimeout(() => startGuide(false), 400)
    return () => window.clearTimeout(t)
  }, [state])
  const endGuide = () => setGuide(null)

  // Product Showcase só com produto cadastrado (09/12): sem produto, o botão leva à aba Produtos.
  const [nProducts, setNProducts] = useState<number | null>(null)
  useEffect(() => {
    if (!session) return
    void fetch(`${SUPABASE_URL}/functions/v1/products`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'list' }) })
      .then(r => r.json()).then((d: { ok?: boolean; products?: unknown[] }) => setNProducts(d.ok ? d.products?.length ?? 0 : 0)).catch(() => setNProducts(0))
  }, [session])

  // Cartões do mesmo tamanho (dono, 09/12): exemplo em vídeo no topo, texto no meio, botão sempre embaixo.
  const card = (children: React.ReactNode, on = true, demo?: Demo | null) => (
    <div style={{ background: CARD, border: `1px solid ${on ? 'rgba(255,109,41,0.35)' : BORDER}`, borderRadius: 16, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ aspectRatio: '4 / 3', background: demo?.fit === 'contain' ? '#000' : '#0B0704', position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
        {demo
          ? <video src={demo.src} poster={demo.poster} autoPlay muted loop playsInline preload="metadata" disablePictureInPicture aria-label={tx.demo} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: demo.fit ?? 'cover', display: 'block' }} />
          : <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: MUTED, fontSize: 13 }}>{tx.demoSoon}</div>}
        {demo && <span style={{ position: 'absolute', top: 8, left: 8, fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 99, background: 'rgba(0,0,0,.6)', color: 'white' }}>{tx.demo}</span>}
      </div>
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10, flex: 1, opacity: on ? 1 : 0.85 }}>{children}</div>
    </div>
  )
  // Nome simples em cima e o técnico embaixo, menor (dono, 10/12 (4)).
  const title = (main: string, tech: string) => <div><div style={{ fontFamily: D, fontSize: 20, fontWeight: 900, color: 'white' }}>{main}</div><div style={{ color: ORANGE, fontSize: 12, fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase', marginTop: 2 }}>{tech}</div></div>
  const btn = (to: string, label: string) => <Link to={to} style={{ alignSelf: 'flex-start', marginTop: 'auto', padding: '11px 16px', borderRadius: 10, background: ORANGE, color: '#000', fontWeight: 800, fontSize: 14, textDecoration: 'none' }}>{label}</Link>
  const st = state?.stage
  const videoOpen = st && isOpenStage(st) && !isPaidStage(st)
  // Vários vídeos por empresa (dono, 11/12 (23)): "Gerar meus vídeos" sempre abre o pedido; quem já tem vídeo pago vê o atalho.
  const seeLink = state?.hasPaid ? <Link to={PRESENTATION_PATH} style={{ color: ORANGE, fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>{tx.videoSee}</Link> : null

  return (
    <div style={{ padding: '28px 20px 60px', maxWidth: 900, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
      <h1 style={{ fontFamily: D, fontSize: '1.9rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', margin: 0 }}>{tx.hi}</h1>
      <p style={{ color: MUTED, fontSize: 14, margin: '6px 0 18px' }}>{tx.sub} <button onClick={() => startGuide(true)} style={{ background: 'none', border: 'none', padding: 0, color: ORANGE, fontWeight: 700, fontSize: 13, cursor: 'pointer', textDecoration: 'underline' }}>{tx.guide}</button></p>
      {guide && <GuideOverlay steps={guide} lang={lang} onDone={endGuide} />}
      {state && (
        <div data-guide="brief" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '12px 16px', borderRadius: 12, border: `1px solid ${state.briefDone ? BORDER : ORANGE}`, marginBottom: 16 }}>
          <span style={{ color: 'white', fontSize: 14, fontWeight: 700 }}>📋 {tx.brief} · <span style={{ color: state.briefDone ? '#4ade80' : ORANGE }}>{state.briefDone ? tx.briefOk : tx.briefTodo}</span></span>
          <Link to="/comecar" style={{ color: ORANGE, fontWeight: 800, fontSize: 13.5, textDecoration: 'none' }}>{state.briefDone ? tx.edit : tx.complete}</Link>
        </div>)}
      {/* Bônus (dono, 11/12 (26)): mais de 3 vídeos ou plano mensal = vídeo de apresentação da empresa de graça. */}
      <div role="note" data-guide="bonus" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 12, border: `1px solid ${ORANGE}`, background: 'rgba(255,109,41,0.10)', color: 'white', fontSize: 14, lineHeight: 1.5, marginBottom: 14 }}>
        <span aria-hidden="true">🎁</span><span>{BONUS_TEXT[lang]}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(250px, 100%), 1fr))', gap: 14, alignItems: 'stretch' }}>
        {onSale('apresentacao') &&         <div data-guide="video" style={{ height: '100%' }}>{card(<>
          {title(tx.videoT, tx.videoTech)}
          <div style={{ color: MUTED, fontSize: 14, lineHeight: 1.5 }}>{tx.videoD}</div>
          <div style={{ color: 'white', fontSize: 13, fontWeight: 700 }}>{priceLineText('apresentacao', cur)}</div>
          {!state ? null : !state.briefDone ? <div style={{ color: MUTED, fontSize: 13 }}>{tx.needBrief}</div>
            : <>{btn('/comecar/video', videoOpen ? tx.videoOpen : tx.videoGo)}{seeLink}</>}
        </>, true, DEMO.video)}</div>}
        <div data-guide="showcase" style={{ height: '100%' }}>{card(<>
          {title(tx.showT, tx.showTech)}
          <div style={{ color: MUTED, fontSize: 14, lineHeight: 1.5 }}>{tx.showD}</div>
          <ul style={{ margin: 0, paddingLeft: 18, color: MUTED, fontSize: 13, lineHeight: 1.6 }}>{tx.showL.map(x => <li key={x}>{x}</li>)}</ul>
          <div style={{ color: 'white', fontSize: 13, fontWeight: 700 }}>{priceLineText('showcase', cur)}</div>
          {!state ? null : !state.briefDone ? <div style={{ color: MUTED, fontSize: 13 }}>{tx.needBrief}</div>
            : nProducts === 0 ? <><div style={{ color: MUTED, fontSize: 13 }}>{tx.showNone}</div>{btn(PRODUCTS_PATH, tx.showAdd)}</> : <>{btn('/comecar/video?linha=showcase', tx.showGo)}{seeLink}</>}
        </>, true, DEMO.showcase)}</div>
        {onSale('comercial') &&         <div data-guide="comercial" style={{ height: '100%' }}>{card(<>
          {title(tx.adT, tx.adTech)}
          <div style={{ color: MUTED, fontSize: 14, lineHeight: 1.5 }}>{tx.adD}</div>
          <ul style={{ margin: 0, paddingLeft: 18, color: MUTED, fontSize: 13, lineHeight: 1.6 }}>{tx.adL.map(x => <li key={x}>{x}</li>)}</ul>
          <div style={{ color: 'white', fontSize: 13, fontWeight: 700 }}>{priceLineText('comercial', cur)}</div>
          {!state ? null : !state.briefDone ? <div style={{ color: MUTED, fontSize: 13 }}>{tx.needBrief}</div>
            : <>{btn('/comecar/video?linha=comercial', tx.adGo)}{seeLink}</>}
        </>, true, null)}</div>}
        <div data-guide="tour" style={{ height: '100%' }}>{card(<>
          {title(tx.tourT, tx.tourTech)}
          <div style={{ color: MUTED, fontSize: 14, lineHeight: 1.5 }}>{tx.tourD}</div>
          <ul style={{ margin: 0, paddingLeft: 18, color: MUTED, fontSize: 13, lineHeight: 1.6 }}>{tx.tourOpts.map(x => <li key={x}>{x}</li>)}</ul>
          <div style={{ color: 'white', fontSize: 13, fontWeight: 700 }}>{tx.tourP}</div>
          {btn('/comecar/video?linha=tour', tx.spacesGo)}
        </>, true, DEMO.tour)}</div>
      </div>
    </div>
  )
}
