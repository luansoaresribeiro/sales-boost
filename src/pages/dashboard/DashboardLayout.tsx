import { Suspense, useEffect, useState } from 'react'
import { useContentPostsOn, useMetaOn } from '../../lib/useAiPaused'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useCompany } from '../../contexts/CompanyContext'
import { useLang } from '../../contexts/LanguageContext'
import { d } from '../../i18n-dash'
import SmartPopup from './SmartPopup'
import TrialStartModal from './TrialStartModal'
import TrialStatusWidget from './TrialStatusWidget'
import BusinessContextButton from './BusinessContextButton'
import PendenciasBell from './PendenciasBell'
import { ShowcaseProvider, useShowcase } from '../../contexts/ShowcaseContext'
import { ShowcaseBanner } from './ShowcaseUi'
import { AiPausedBanner } from './AiPausedBanner'
import { usePendencias } from '../../lib/usePendencias'
import { importDiagnosisAnswers } from '../../lib/onboardingV2'
import { useSetupStatus } from '../../lib/useSetupStatus'
import { supabase } from '../../lib/supabase'
import { fetchCatalogSchema } from '../../lib/verticalPlaybook'
import { CATALOG_PATH } from './plusOptions'
import logo from '../../assets/logo.png'
import BrandLoader from '../../components/BrandLoader'
import { prefetchGroup } from '../../lib/lazyPage'
import { CREATE_PATH, LEGACY_DASHBOARD, PRESENTATION_PATH, PRODUCTS_PATH, SPACES_PATH } from '../../lib/productMode'

const ORANGE = '#FF6D29'
const SIDEBAR_BG = '#0D0A07'
const BORDER = 'rgba(255,255,255,0.06)'
const MUTED = '#7A6A5A'
const MUTED_BRIGHT = '#BABABA'

const iconStroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

type NavItem = { to: string; label: string; icon: React.ReactNode; end?: boolean; badge?: number }
type NavSection = { section?: string; accent?: boolean; items: NavItem[] }

function makeNavSections(T: typeof d[keyof typeof d], flags: { agentesMenu: boolean; marketingAi: boolean }, businessName: string | null, approvalsCount = 0, catalogLabel: string | null = null, postsOn = true, metaOn = true): NavSection[] {
  // Virada 06/12: só a apresentação comercial. O menu antigo fica guardado abaixo (LEGACY_DASHBOARD).
  // 07/12 (3): "Criar" (o que você quer criar) + "Espaços" (P2) + "Meus vídeos".
  if (!LEGACY_DASHBOARD) return [{
    items: [{
      to: CREATE_PATH, label: T.layout.nav.create,
      icon: <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, ...iconStroke }}><path d="M12 4.5v15m7.5-7.5h-15" /></svg>,
    }, {
      to: SPACES_PATH, label: T.layout.nav.spaces,
      icon: <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, ...iconStroke }}><path d="m2.25 12 8.954-8.955a1.126 1.126 0 0 1 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75" /></svg>,
    }, {
      to: PRODUCTS_PATH, label: T.layout.nav.products,
      icon: <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, ...iconStroke }}><path d="m21 7.5-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" /></svg>,
    }, {
      to: PRESENTATION_PATH, label: T.layout.nav.presentation,
      icon: <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, ...iconStroke }}><path d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" /></svg>,
    }],
  }]
  return [
    // O nome cadastrado da empresa aparece aqui no lugar de "Marketing AI" —
    // é a porta de entrada do Growth OS dessa empresa.
    ...(flags.marketingAi ? [{
      section: T.layout.sections.marketingAi, accent: true,
      items: [{
        to: '/dashboard/marketing-ai', label: businessName ?? T.layout.nav.marketingAi,
        icon: <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, ...iconStroke }}><path d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456Z" /></svg>,
      }, {
        // Aba Agentes (C.2, 2026-11-07): fábrica 3D + os 5 cartões dos agentes.
        to: '/dashboard/agentes', label: T.layout.nav.agents,
        icon: <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, ...iconStroke }}><circle cx="6" cy="7" r="2.2" /><circle cx="18" cy="7" r="2.2" /><circle cx="12" cy="18" r="2.2" /><path d="M8.2 7h7.6M7.2 9l3.8 7M16.8 9 13 16" /></svg>,
      }, ...(catalogLabel ? [{
        // Aba do catálogo (07/11): mesma página do "+" → Adicionar item. Rótulo vem da ficha do setor (vocabulary.catalog).
        to: CATALOG_PATH, label: catalogLabel,
        icon: <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, ...iconStroke }}><path d="M21 8.5 12 4 3 8.5v7L12 20l9-4.5v-7Z" /><path d="m3 8.5 9 4.5 9-4.5M12 13v7" /></svg>,
      }] : [])],
    }] : []),
    // Oportunidades saiu do menu (2026-11-01, pedido do dono): já é o card 2 do fluxo do Marketing AI.
    // Serviços adicionais (dono, 30/11 — antes "Pro"): Tour virtual e Campanha, só com o plano pago, cobrados à parte.
    // Business Progress foi para a Central do dono.
    {
      section: T.layout.sections.pro, accent: true,
      items: [...(flags.marketingAi ? [{
        // Tour virtual (2026-11-10, pedido do dono): tour completo do imóvel, fora do plano da semana.
        to: '/dashboard/tour-virtual', label: T.layout.nav.tour,
        icon: <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, ...iconStroke }}><path d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" /></svg>
      }, ...(metaOn ? [{
        // Campanha (dono, 13/11 noite): sai de dentro do agente de conteúdo e vira item próprio no grupo Pro.
        // Some com a Meta desligada (dono, 30/11 (6)).
        to: '/dashboard/marketing-ai/content?tab=campanha', label: T.layout.nav.campaign,
        icon: <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, ...iconStroke }}><path d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 1 1 0-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 0 1-1.44-4.282m3.102.069a18.03 18.03 0 0 1-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 0 1 8.835 2.535M10.34 6.66a23.847 23.847 0 0 0 8.835-2.535m0 0A23.74 23.74 0 0 0 18.795 3m.38 1.125a23.91 23.91 0 0 1 1.014 5.395m-1.014 8.855c-.118.38-.245.754-.38 1.125m.38-1.125a23.91 23.91 0 0 0 1.014-5.395m0-3.46c.495.413.811 1.035.811 1.73 0 .695-.316 1.317-.811 1.73m0-3.46a24.347 24.347 0 0 1 0 3.46" /></svg>,
      }] : [])] : [])],
    },
    // Central do dono (2026-11-10, pedido do dono): Aprovações + Relatórios juntos num menu só (Relatórios saiu do topo).
    {
      section: T.layout.sections.owner, accent: true,
      // Virada 30/11 (5): posts e publicação desligados → Aprovações sai do menu (a página continua existindo).
      items: [...(postsOn ? [{
        to: '/dashboard/aprovacoes', label: T.layout.nav.approvals, badge: approvalsCount,
        icon: <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, ...iconStroke }}><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>,
      }] : []), {
        // Relatórios saiu do menu (dono, 30/11 (7)); os dados ficam guardados.
        to: '/dashboard/progresso', label: T.layout.nav.progress,
        icon: <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, ...iconStroke }}><path d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" /></svg>,
      }],
    },
  ]
}

function makeBottomItems(T: typeof d[keyof typeof d]): NavItem[] {
  return [
    {
      to: '/dashboard/settings', label: T.layout.nav.settings,
      icon: <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, ...iconStroke }}><path d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 0 1 0 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 0 1 0-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281Z" /><path d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>,
    },
  ]
}

const TX = {
  pt: { close: 'Fechar menu', open: 'Abrir menu' },
  en: { close: 'Close menu', open: 'Open menu' },
} as const

function LangToggle() {
  const { lang, setLang } = useLang()
  return (
    <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: '8px', padding: '3px', gap: '2px' }}>
      {(['pt', 'en'] as const).map(l => (
        <button key={l} onClick={() => setLang(l)}
          style={{ padding: '3px 9px', borderRadius: '5px', border: 'none', cursor: 'pointer', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', background: lang === l ? ORANGE : 'transparent', color: lang === l ? '#000' : MUTED, transition: 'all 0.15s' }}>
          {l}
        </button>
      ))}
    </div>
  )
}

// Breakpoint da sidebar: abaixo disso ela vira "gaveta" (off-canvas), já
// que é toda em inline style (convenção do projeto) — sem media query CSS,
// então o mobile é detectado em JS via largura da janela.
const MOBILE_BREAKPOINT = 900

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= MOBILE_BREAKPOINT)
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= MOBILE_BREAKPOINT)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return isMobile
}

function NavItemLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  return (
    <NavLink to={item.to} end={item.end} onClick={onNavigate}
      style={({ isActive }) => ({
        display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderRadius: '9px', marginBottom: '2px',
        textDecoration: 'none', fontSize: '13.5px', fontWeight: isActive ? 600 : 400,
        color: isActive ? ORANGE : MUTED_BRIGHT, background: isActive ? 'rgba(255,109,41,0.1)' : 'transparent', transition: 'all 0.15s',
      })}>
      {item.icon}<span style={{ flex: 1 }}>{item.label}</span>
      {!!item.badge && item.badge > 0 && (
        <span style={{ minWidth: '16px', height: '16px', padding: '0 4px', boxSizing: 'border-box', borderRadius: '8px', background: '#EF4444', color: 'white', fontSize: '9.5px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>{item.badge > 99 ? '99+' : item.badge}</span>
      )}
    </NavLink>
  )
}

function SidebarInner({ isMobile, open, onNavigate, onClose, approvalsCount }: { isMobile: boolean; open: boolean; onNavigate: () => void; onClose: () => void; approvalsCount: number }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const { lang } = useLang()
  const T = d[lang]
  const { company } = useCompany()
  // Três níveis (30/11): selo do nível no lugar do antigo "Plano Free". Conta antiga sem plano: sem selo.
  const { readOnly: freeTier } = useShowcase()
  const paidTier = !!company?.stripe_subscription_id || company?.manual_access === true
  const planLabel = freeTier ? (lang === 'en' ? 'Free plan' : 'Plano grátis') : paidTier ? (lang === 'en' ? 'Paid plan' : 'Plano pago') : null
  const flags = { agentesMenu: company?.agent_enabled ?? false, marketingAi: company?.marketing_ai_enabled ?? true }

  // Rótulo da aba do catálogo: vem da ficha do setor (vocabulary.catalog); ficha sem catálogo = "Catálogo"/"Catalog" genérico.
  // Só aparece depois de resolvido (evita piscar o nome errado).
  const [catalogSchema, setCatalogSchema] = useState<Awaited<ReturnType<typeof fetchCatalogSchema>> | undefined>(undefined)
  const cVertical = company?.vertical_key ?? 'generico'
  useEffect(() => {
    let alive = true
    void fetchCatalogSchema(cVertical).then(sc => { if (alive) setCatalogSchema(sc) })
    return () => { alive = false }
  }, [cVertical])
  // Lido a cada desenho: segue o idioma da tela (PT/EN).
  const catalogLabel = catalogSchema === undefined ? null : (catalogSchema?.catalogLabel ?? T.layout.nav.catalog)
  const postsOn = useContentPostsOn()
  const metaOn = useMetaOn()
  const navSections = makeNavSections(T, flags, company?.business_name ?? null, approvalsCount, catalogLabel, postsOn, metaOn).filter(s => s.items.length > 0)
  const bottomItems = makeBottomItems(T)

  const handleSignOut = async () => { await signOut(); navigate('/') }
  const userEmail = user?.email ?? ''
  const userInitial = userEmail[0]?.toUpperCase() ?? 'U'

  return (
    <aside style={{
      width: '240px', flexShrink: 0, background: SIDEBAR_BG, borderRight: `1px solid ${BORDER}`, display: 'flex', flexDirection: 'column',
      position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 40,
      transform: isMobile ? (open ? 'translateX(0)' : 'translateX(-100%)') : 'translateX(0)',
      transition: 'transform 0.25s ease', boxShadow: isMobile && open ? '0 0 28px rgba(0,0,0,0.55)' : 'none',
      // Sem isso o cabeçalho (logo + idioma + ×) vazava pra fora do menu fechado no celular.
      overflowX: 'hidden',
    }}>
      <div style={{ padding: '20px 20px 16px', borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', overflow: 'hidden', flexShrink: 0 }}>
            <img src={logo} alt="Sales Boost" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: 'white', fontWeight: 700, fontSize: '14px', lineHeight: 1.2 }}>SalesBoost</div>
            <div style={{ color: MUTED, fontSize: '10px', marginTop: '1px' }}>{T.layout.subtitle}</div>
          </div>
          <LangToggle />
          {isMobile && (
            <button onClick={onClose} aria-label={TX[lang].close}
              style={{ width: '30px', height: '30px', flexShrink: 0, background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: '8px', color: MUTED_BRIGHT, fontSize: '15px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              ×
            </button>
          )}
        </div>
      </div>
      <nav style={{ flex: 1, padding: '12px 10px', overflowY: 'auto' }}>
        {navSections.map((sec, si) => (
          <div key={si} style={{ marginBottom: sec.section ? '4px' : '8px' }}>
            {sec.section && (
              <div style={{ fontSize: '9.5px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', padding: '10px 12px 5px', color: sec.accent ? 'rgba(255,109,41,0.55)' : MUTED }}>
                {sec.section}
              </div>
            )}
            {sec.items.map(item => <NavItemLink key={item.to} item={item} onNavigate={onNavigate} />)}
          </div>
        ))}
        <div style={{ height: '1px', background: BORDER, margin: '8px 0 12px' }} />
        {bottomItems.map(item => <NavItemLink key={item.to} item={item} onNavigate={onNavigate} />)}
      </nav>
      <div style={{ padding: '12px 10px', borderTop: `1px solid ${BORDER}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '9px', marginBottom: '4px' }}>
          <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'rgba(255,109,41,0.18)', border: '1px solid rgba(255,109,41,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, color: ORANGE, flexShrink: 0 }}>{userInitial}</div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ fontSize: '12px', color: 'white', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{userEmail}</div>
            {planLabel && <div style={{ fontSize: '10px', color: MUTED, marginTop: '1px' }}>{planLabel}</div>}
          </div>
        </div>
        <button onClick={handleSignOut}
          style={{ width: '100%', padding: '8px 12px', background: 'transparent', border: `1px solid ${BORDER}`, borderRadius: '8px', color: MUTED_BRIGHT, fontSize: '12px', cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.15s' }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(239,68,68,0.3)'; e.currentTarget.style.color = '#f87171' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = BORDER; e.currentTarget.style.color = MUTED_BRIGHT }}>
          <svg viewBox="0 0 24 24" style={{ width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }}><path d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" /></svg>
          {T.layout.signOut}
        </button>
      </div>
    </aside>
  )
}

// O LanguageProvider fica na raiz (main.tsx), pra login, cadastro e /setup
// também seguirem o idioma escolhido.
// Cliente não precisa clicar em nada (pedido do dono, 2026-10-14): com plano
// (não é vitrine) E os requisitos principais preenchidos — os mesmos do sino
// de pendências (dados, perguntas da ficha, catálogo com fotos; Instagram se a
// ficha pedir) — a 1ª estratégia nasce sozinha em QUALQUER tela do painel.
// Pagar não basta (decisão do dono 2026-10-14: "a estratégia, mesmo após o
// pagamento, é criada somente após os requisitos principais serem
// preenchidos"); o strategy-generate recusa do mesmo jeito (setupReady.ts). O
// status é "ao vivo": assim que o dono completa o último requisito, dispara.
function useFirstStrategy(companyId: string | null, readOnly: boolean) {
  const { session } = useAuth()
  const token = session?.access_token ?? ''
  const setup = useSetupStatus(companyId, { key: 'setup-first' })
  const ready = !setup.loading && !setup.error && setup.readyForStrategy
  useEffect(() => {
    if (!companyId || !token || readOnly || !ready) return
    const key = `sb_first_strategy_${companyId}`
    try { if (sessionStorage.getItem(key)) return } catch { /* sem storage: segue */ }
    let alive = true
    supabase.from('marketing_ai_strategies').select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('kind', 'main')
      .then(({ count, error }) => {
        if (!alive || error || (count ?? 0) > 0) return
        try { sessionStorage.setItem(key, '1') } catch { /* sem storage */ }
        fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/strategy-generate`, {
          method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'generate', kind: 'main' }),
        }).catch(() => { /* silencioso: a aba Estratégia tenta de novo ao abrir */ })
      })
    return () => { alive = false }
  }, [companyId, token, readOnly, ready])
}

export default function DashboardLayout() {
  // ShowcaseProvider: "modo vitrine" (conta nova sem pagamento = somente visualização).
  return <ShowcaseProvider><DashboardShell /></ShowcaseProvider>
}

function DashboardShell() {
  const { lang } = useLang()
  const { company } = useCompany()
  const isMobile = useIsMobile()
  const pend = usePendencias()
  // Em vitrine o teste de 7 dias não vale (decisão 2026-10-10): sem boas-vindas/contador de trial.
  const { readOnly } = useShowcase()
  // Só quem PAGOU de verdade (assinatura) ou teve acesso liberado à mão —
  // conta antiga sem assinatura (ex.: cliente de antes do fluxo novo) não
  // ganha estratégia/calendário sozinha (regra do dono: "liga quando pagar").
  const paid = !!company?.stripe_subscription_id || company?.manual_access === true
  // Três níveis (30/11): a conta nova grátis (readOnly = ainda não pagou) também ganha a 1ª estratégia — estratégia é
  // do grátis. Conta antiga sem plano continua sem estratégia automática (regra "liga quando pagar").
  // Virada 06/12: com o painel antigo guardado, nenhuma estratégia nasce sozinha (zero custo de IA na conta nova).
  useFirstStrategy(LEGACY_DASHBOARD && (paid || readOnly) ? company?.id ?? null : null, false)
  const [mobileOpen, setMobileOpen] = useState(false)
  useEffect(() => { if (!isMobile) setMobileOpen(false) }, [isMobile])
  // Painel aberto → baixa as outras páginas em segundo plano (navegador ocioso): trocar de aba fica instantâneo.
  useEffect(() => { if (LEGACY_DASHBOARD) prefetchGroup('dashboard') }, [])
  // Respostas do diagnóstico → empresa (antes era o /setup; saiu em 2026-10-19).
  const companyId = company?.id ?? null, verticalKey = company?.vertical_key ?? 'generico'
  useEffect(() => { if (LEGACY_DASHBOARD && companyId) void importDiagnosisAnswers(companyId, verticalKey) }, [companyId, verticalKey])
  const legacy = LEGACY_DASHBOARD

  return (
    <>
      <div style={{ display: 'flex', minHeight: '100vh', background: '#0E0B0A' }}>
        {isMobile && mobileOpen && (
          <div onClick={() => setMobileOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 39 }} />
        )}
        <SidebarInner isMobile={isMobile} open={!isMobile || mobileOpen} onNavigate={() => setMobileOpen(false)} onClose={() => setMobileOpen(false)} approvalsCount={pend.approvalsCount} />
        <main style={{ flex: 1, marginLeft: isMobile ? 0 : '240px', display: 'flex', flexDirection: 'column', minHeight: '100vh', minWidth: 0, overflowX: 'hidden' }}>
          {/* Faixa do modo vitrine + barra do celular grudadas no topo juntas. */}
          <div style={{ position: 'sticky', top: 0, zIndex: 30 }}>
            {legacy && <ShowcaseBanner />}
            {legacy && <AiPausedBanner />}
            {isMobile && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', background: '#0E0B0A', borderBottom: `1px solid ${BORDER}` }}>
                <button onClick={() => setMobileOpen(true)} aria-label={TX[lang].open}
                  style={{ width: '38px', height: '38px', background: SIDEBAR_BG, border: `1px solid ${BORDER}`, borderRadius: '9px', color: 'white', fontSize: '17px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  ☰
                </button>
                {legacy && <PendenciasBell items={pend.items} count={pend.count} isMobile onOpen={() => setMobileOpen(false)} />}
              </div>
            )}
          </div>
          {legacy && !isMobile && (
            <div style={{ position: 'fixed', top: '14px', right: '20px', zIndex: 55 }}>
              <PendenciasBell items={pend.items} count={pend.count} isMobile={false} />
            </div>
          )}
          {legacy && !readOnly && <TrialStatusWidget />}
          {/* Trocar de página: o menu fica, só o conteúdo mostra o logo enquanto a página baixa. */}
          <Suspense fallback={<BrandLoader />}><Outlet /></Suspense>
        </main>
      </div>
      {legacy && !readOnly && <TrialStartModal />}
      {/* Pop-up inteligente (30/11 (7)) no lugar do ProgressPopup diário de posts/leads. Também na conta grátis. */}
      {legacy && <SmartPopup />}
      {legacy && company && <BusinessContextButton />}
    </>
  )
}
