// Biblioteca do motion (dono, 07/12): ESTILOS e MOTIONS (animações prontas por estilo, montadas no Higgsedit) — pagos uma
// vez, reaproveitados em todo vídeo. O storyboard é de cada pedido e vive na Produção (dono, 07/12): as regras dele ficam
// aqui porque a Produção e a Biblioteca usam o mesmo formato. Regras puras para o servidor (motion-library) e a tela; cópia idêntica em src/lib/motionLibrary.ts.
// Regra de ouro (MOTION §2): texto, logo, ícones e gráficos SEMPRE no Higgsedit; IA de imagem/vídeo só em cena ilustrada
// ou realista — a validação do storyboard confere isso. PURO (sem Deno/rede).

// 'storyboard' e 'element' ficam aceitos no banco só por compatibilidade (nada é apagado); a tela usa style e motion.
export type LibKind = 'style' | 'motion' | 'storyboard' | 'element'
export type LibStatus = 'draft' | 'proposed' | 'approved' | 'archived'
export type StyleKey = 'tipografia-cinetica' | '2d-flat' | 'premium-minimalista'
export const STYLES: Record<StyleKey, string> = { 'tipografia-cinetica': 'Tipografia cinética', '2d-flat': '2D flat', 'premium-minimalista': 'Premium minimalista' }
export const KIND_LABEL: Record<LibKind, string> = { style: 'Estilos', motion: 'Motions', storyboard: 'Storyboards (antigo)', element: 'Elementos (antigo)' }

// ── Motions (dono, 07/12): os tipos que a Sales Boost tem de ter, em cada um dos 3 estilos ────────────────────────────
// Montados por código no Higgsedit (sem IA de vídeo); por cliente só troca texto, logo e cores.
export type MotionGroup = 'texto' | 'logo' | 'transicao' | 'icone' | 'fundo' | 'midia' | 'chamada'
export const MOTION_GROUPS: Record<MotionGroup, string> = { texto: 'Texto', logo: 'Logo', transicao: 'Transições', icone: 'Ícones e formas', fundo: 'Fundos', midia: 'Foto e produto', chamada: 'Chamada' }
export interface MotionType { key: string; group: MotionGroup; name: string; desc: string; core?: boolean }
const mt = (key: string, group: MotionGroup, name: string, desc: string): MotionType => ({ key, group, name, desc })
export const MOTION_TYPES: MotionType[] = [
  mt('texto-palavra', 'texto', 'Palavra a palavra', 'cada palavra entra no tempo da batida'),
  mt('texto-mascara', 'texto', 'Revelação com máscara', 'o texto aparece por trás de uma forma'),
  mt('texto-destaque', 'texto', 'Destaque', 'marca-texto ou sublinhado que se desenha'),
  mt('texto-riscar', 'texto', 'Riscar', 'palavra riscada (o problema, o "antes")'),
  mt('texto-troca', 'texto', 'Troca de palavra', 'uma palavra gira e vira outra'),
  mt('texto-contador', 'texto', 'Contador numérico', 'número que sobe até o valor (só número real do cliente)'),
  mt('logo-revelacao', 'logo', 'Revelação do logo', 'o logo se monta ou aparece com máscara'),
  mt('logo-assinatura', 'logo', 'Assinatura final', 'logo + chamada + contato, fechamento do vídeo'),
  mt('trans-varredura', 'transicao', 'Varredura de cor', 'faixa da cor da marca varre a tela'),
  mt('trans-zoom', 'transicao', 'Zoom através', 'a câmera entra numa letra ou ícone'),
  mt('trans-circulo', 'transicao', 'Máscara circular', 'a próxima cena abre num círculo'),
  mt('trans-deslize', 'transicao', 'Deslize / corte na batida', 'troca de cena deslizando ou no corte da música'),
  mt('icone-traco', 'icone', 'Ícone que se desenha', 'o ícone aparece traço a traço'),
  mt('icone-formas', 'icone', 'Formas e setas', 'formas que entram, pulsam e apontam'),
  mt('fundo-loop', 'fundo', 'Fundo animado', 'gradiente ou textura suave em loop'),
  mt('midia-zoom', 'midia', 'Zoom com profundidade', 'foto/produto com zoom lento e camadas (2.5D)'),
  mt('midia-moldura', 'midia', 'Moldura de celular ou tela', 'imagem/vídeo dentro de um celular ou monitor'),
  mt('chamada-whats', 'chamada', 'Botão e WhatsApp', 'botão de chamada e ícone do WhatsApp com número'),
]
/** Os 10 essenciais (dono, 07/12): gerados primeiro, em cada estilo (30 no total); os outros só quando um storyboard pedir. */
export const CORE_MOTIONS = ['texto-palavra', 'texto-mascara', 'texto-destaque', 'logo-revelacao', 'logo-assinatura', 'trans-varredura', 'trans-deslize', 'icone-traco', 'fundo-loop', 'chamada-whats']
for (const m of MOTION_TYPES) m.core = CORE_MOTIONS.includes(m.key)
export const motionType = (k: unknown) => MOTION_TYPES.find(m => m.key === k) ?? null
export const STATUS_LABEL: Record<LibStatus, string> = { draft: 'em teste', proposed: 'esperando você', approved: 'pronto', archived: 'arquivado' }
const VIDEO_TYPES = ['produto', 'oferta', 'convite', 'empresa', 'comercial', 'pitch']

/** Mudanças de situação: rascunho → proposto (para o dono) → aprovado; qualquer um → arquivado; arquivado → rascunho. */
const NEXT: Record<LibStatus, LibStatus[]> = { draft: ['proposed', 'approved', 'archived'], proposed: ['approved', 'draft', 'archived'], approved: ['archived', 'draft'], archived: ['draft'] }
export const canMove = (from: LibStatus, to: LibStatus) => NEXT[from]?.includes(to) ?? false

// ── Storyboard ──────────────────────────────────────────────────────────────────────────────────────────────────
/** higgsedit = montado por código (texto, logo, formas, ícones); image/video = IA (só cena ilustrada/realista). */
export type SceneMode = 'higgsedit' | 'image' | 'video'
export const SCENE_MODE: Record<SceneMode, string> = { higgsedit: 'Higgsedit (código)', image: 'Imagem IA + animação Higgsedit', video: 'Vídeo IA' }
/** Custo de referência consultado em 07/12 (sem gastar): imagem 0,75 crédito; cena de vídeo de 5 s, 35 créditos. */
export const MODE_CREDITS: Record<SceneMode, number> = { higgsedit: 0, image: 0.75, video: 35 }
export interface Scene { from: number; to: number; title: string; text: string; visual: string; motion: string; transition: string; sound: string; mode: SceneMode }
export interface Storyboard { client: string; video_type: string; seconds: number; format: string; style: StyleKey; style_why: string; alt_style?: StyleKey; scenes: Scene[]; music: string; notes?: string }

/** Problemas do storyboard (lista vazia = ok): cenas cobrindo o vídeo sem buraco, modo válido e a regra de ouro. */
export function storyboardIssues(sb: Storyboard): string[] {
  const out: string[] = []
  if (!(sb.style in STYLES)) out.push('estilo fora do catálogo')
  if (!sb.scenes?.length) return [...out, 'sem cenas']
  let at = 0
  sb.scenes.forEach((s, i) => {
    const n = i + 1
    if (s.from !== at) out.push(`cena ${n}: começa em ${s.from} s, devia começar em ${at} s`)
    if (!(s.to > s.from)) out.push(`cena ${n}: duração inválida`)
    if (!(s.mode in SCENE_MODE)) out.push(`cena ${n}: modo inválido`)
    if (s.mode === 'video' && s.to - s.from > 10) out.push(`cena ${n}: vídeo de IA acima de 10 s (caro); quebre ou use Higgsedit`)
    if (!s.title?.trim() || !s.visual?.trim()) out.push(`cena ${n}: falta título ou visual`)
    if (s.mode !== 'higgsedit' && /(?<!sem )\b(texto|logo|letreiro|escrito)\b/i.test(s.visual)) out.push(`cena ${n}: texto/logo pedido à IA — tem de ser no Higgsedit (regra de ouro)`)
    at = s.to
  })
  if (at !== sb.seconds) out.push(`as cenas somam ${at} s, o vídeo tem ${sb.seconds} s`)
  return out
}
/** Créditos estimados do storyboard (por modo de cada cena; vídeo IA cobra por bloco de 5 s). Render do Higgsedit: medido no M0. */
export function storyboardCredits(sb: Storyboard): number {
  return Math.round(sb.scenes.reduce((a, s) => a + (s.mode === 'video' ? Math.ceil((s.to - s.from) / 5) * MODE_CREDITS.video : MODE_CREDITS[s.mode]), 0) * 100) / 100
}

// ── Validação de item (servidor) ────────────────────────────────────────────────────────────────────────────────
export interface LibItemInput { kind: LibKind; name: string; style_key: StyleKey | null; video_type: string | null; data: Record<string, unknown>; media_url: string | null; preview_url: string | null; tags: string[]; credits: number }
const https = (v: unknown) => typeof v === 'string' && /^https:\/\/\S+$/.test(v) && v.length <= 1000
export function validateItem(raw: unknown): { item: LibItemInput | null; errors: Record<string, string> } {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const e: Record<string, string> = {}
  const kind = b.kind as LibKind
  if (!['style', 'motion'].includes(kind)) e.kind = 'tipo inválido'
  const name = typeof b.name === 'string' ? b.name.trim().slice(0, 120) : ''
  if (name.length < 2) e.name = 'dê um nome'
  const style_key = b.style_key ? String(b.style_key) as StyleKey : null
  if (style_key && !(style_key in STYLES)) e.style_key = 'estilo fora do catálogo'
  const video_type = b.video_type ? String(b.video_type) : null
  if (video_type && !VIDEO_TYPES.includes(video_type)) e.video_type = 'tipo de vídeo inválido'
  const data = b.data && typeof b.data === 'object' && !Array.isArray(b.data) ? b.data as Record<string, unknown> : {}
  if (JSON.stringify(data).length > 60000) e.data = 'conteúdo grande demais'
  if (kind === 'motion') { if (!style_key) e.style_key = 'escolha o estilo'; if (!motionType(data.motion_type)) e.motion_type = 'escolha o tipo de motion' }
  for (const k of ['media_url', 'preview_url'] as const) if (b[k] && !https(b[k])) e[k] = 'o link precisa começar com https://'
  const tags = Array.isArray(b.tags) ? [...new Set(b.tags.filter((t): t is string => typeof t === 'string').map(t => t.trim().toLowerCase().slice(0, 30)).filter(Boolean))].slice(0, 12) : []
  const c = Number(b.credits ?? 0)
  if (!Number.isFinite(c) || c < 0 || c > 10000) e.credits = 'créditos inválidos'
  if (Object.keys(e).length) return { item: null, errors: e }
  return { item: { kind, name, style_key, video_type, data, media_url: (b.media_url as string) || null, preview_url: (b.preview_url as string) || null, tags, credits: Math.round(c * 100) / 100 }, errors: {} }
}
