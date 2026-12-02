// Os 5 agentes da aba Inteligência (nomes novos, dono 02/12: Radar do Mercado → Oportunidades → Pauta de Vendas →
// Diretor de Criação → Aprendizado). Os 5 componentes do fluxo do Growth OS (textos dos cartões). Saiu do hub (MarketingAiHubPage) na aba Agentes (C.2, 2026-11-07)
// pra que a tela Agentes e o hub leiam do mesmo lugar. 1 Inteligência de Mercado (observa) → 2 Motor de Oportunidades (prioriza)
// → 3 Estratégia (direciona) → 4 Ativação (produz) → 5 Resultados e Aprendizado (mede e volta pra estratégia).
// As seções (dados / estrategia / content / conversao) são as mesmas de antes; a 2 abre a tela Oportunidades.
import type { AgentKey } from './HubAgentCards'

export interface ModuleDef { section: string; title: string; desc: string; icon: string; path?: string }

export const AGENT_ORDER: AgentKey[] = ['data', 'opportunities', 'strategy', 'content', 'conversion']

export const MODULES: Record<'pt' | 'en', Record<AgentKey, ModuleDef>> = {
  pt: {
    data: { section: 'dados', title: 'Radar do Mercado', desc: 'Lê o mercado sozinho, todo dia: notícias, lançamentos, obras e turismo dos bairros dos seus imóveis e da cidade, sempre com a fonte e a data. É daqui que sai o motivo de cada vídeo. Para cadastrar um imóvel: botão + laranja → Adicionar imóvel.', icon: '📡' },
    opportunities: { section: '', path: '/dashboard/opportunities', title: 'Oportunidades', desc: 'Cruza o mercado com os seus imóveis e aponta onde há negócio: imóvel parado, procura no bairro, mudança perto. Você aprova ou descarta.', icon: '💡' },
    strategy: { section: 'estrategia', title: 'Pauta de Vendas', desc: 'Decide o foco da semana: quais 3 imóveis empurrar, por quê e com qual vídeo ou criativo.', icon: '🧭' },
    content: { section: 'content', title: 'Diretor de Criação', desc: 'Escolhe o formato certo para cada imóvel (tour, cômodo mobiliado, criativo de oferta) e manda gerar no Estúdio, só com as fotos reais. Você gera, baixa e usa onde quiser.', icon: '🎬' },
    conversion: { section: 'conversao', title: 'Aprendizado', desc: 'Acompanha o que você baixou, refez ou descartou e os interessados que chegaram, e usa isso para o próximo vídeo sair melhor.', icon: '🔀' },
  },
  en: {
    data: { section: 'dados', title: 'Market Radar', desc: 'Reads the market on its own, every day: news, launches, works and tourism in your listings\' neighborhoods and the city, always with source and date. This is where the reason for each video comes from. To add a listing: orange + button → Add listing.', icon: '📡' },
    opportunities: { section: '', path: '/dashboard/opportunities', title: 'Opportunities', desc: 'Crosses the market with your listings and points to where the business is: stale listings, demand in the neighborhood, changes nearby. You approve or dismiss.', icon: '💡' },
    strategy: { section: 'estrategia', title: 'Sales Agenda', desc: 'Sets the week\'s focus: which 3 listings to push, why and with which video or creative.', icon: '🧭' },
    content: { section: 'content', title: 'Creative Director', desc: 'Picks the right format for each listing (tour, furnished room, offer creative) and has it generated in the Studio, only from real photos. You generate, download and use it anywhere.', icon: '🎬' },
    conversion: { section: 'conversao', title: 'Learning', desc: 'Tracks what you downloaded, redid or discarded and the leads that came in, and uses it to make the next video better.', icon: '🔀' },
  },
}

/** Nome de cada agente num lugar só (dono, 02/12): telas, fábrica, feedback e demo leem daqui. */
export const AGENT_NAMES = {
  pt: { data: 'Radar do Mercado', opportunities: 'Oportunidades', strategy: 'Pauta de Vendas', content: 'Diretor de Criação', conversion: 'Aprendizado' },
  en: { data: 'Market Radar', opportunities: 'Opportunities', strategy: 'Sales Agenda', content: 'Creative Director', conversion: 'Learning' },
} as const

export const BADGES = {
  pt: { data: '1 · Observa', opportunities: '2 · Prioriza', strategy: '3 · Direciona', content: '4 · Ativa', conversion: '5 · Mede e aprende' },
  en: { data: '1 · Observes', opportunities: '2 · Prioritizes', strategy: '3 · Directs', content: '4 · Activates', conversion: '5 · Measures & learns' },
} as const

export const modulePath = (m: ModuleDef) => m.path ?? `/dashboard/marketing-ai/${m.section}`
