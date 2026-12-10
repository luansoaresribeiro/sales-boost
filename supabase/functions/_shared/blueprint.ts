// Production Blueprint (dono, 09/12 (7)): o storyboard ganha direção de arte. Primeiro as regras GLOBAIS do vídeo (conceito,
// emoção, direção visual escolhida e por quê, referências aprovadas, paleta, luz, contraste, câmera, motion e som); depois
// cada CENA herda essas regras e diz o propósito, o plano, a câmera, a luz, a composição, a transição e a deixa de som.
// Não há aprovação humana (09/12 (3)): o blueprint inválido NÃO gera — esta checagem é a trava. Continua lendo o storyboard
// antigo (version ausente). Puro; cópia idêntica em supabase/functions/_shared/.
import { type Scene, type Storyboard, storyboardIssues } from './motionLibrary.ts'
import { directionOf, type DirectionKey, type FamilyKey } from './visualDirections.ts'

export type ProductView = 'frente' | 'lado' | 'costas' | 'detalhe' | 'uso' | 'extra'
/** Nível de produção do produto (09/12 (7)): 1 preso às fotos (padrão) · 2 reconstrução por várias vistas · 3 CAD do fabricante. */
export type ProductLevel = 1 | 2 | 3
export interface ProductIdentity { silhouette: string; geometry: string; material: string; texture: string; color: string; details: string; branding: string; scale: string }
export interface BlueprintGlobal {
  concept: string; emotion: string; direction: DirectionKey; direction_why: string; refs: string[]
  palette: string[]; light: string; contrast: string; camera: string; motion: string; sound: string
}
export interface BlueprintScene extends Scene {
  purpose: string; shot: string; camera: string; light: string; composition: string
  hierarchy?: string; typography?: string; background?: string   // apresentação (Higgsedit)
  ref_photo?: string; view?: ProductView; prompt?: string; high_risk?: boolean   // Showcase e tour
}
export interface Blueprint extends Storyboard {
  version: 2; family: FamilyKey; global: BlueprintGlobal; scenes: BlueprintScene[]
  level?: ProductLevel; product?: ProductIdentity
}
export interface BlueprintContext { photos: string[]; views?: ProductView[]; approvedRefs: string[] }

export const isBlueprint = (x: unknown): x is Blueprint => !!x && typeof x === 'object' && (x as { version?: unknown }).version === 2
const filled = (v: unknown) => typeof v === 'string' && v.trim().length >= 2
const NARRATION = /narra[çc][ãa]o|narrador|voice[- ]?over|locu[çc][ãa]o|\bnarrat/i
const ROTATION = /\b(orbit|órbita|orbita|360|rotat|gira|giro|turntable|spin)\b/i

/** Problemas do blueprint (vazio = pode gerar). Inclui as regras do storyboard (tempo, modo, regra de ouro). */
export function blueprintIssues(bp: Blueprint, ctx: BlueprintContext): string[] {
  const out = storyboardIssues(bp)
  const g = bp.global
  const dir = directionOf(g?.direction ?? '')
  if (!g) return [...out, 'sem regras globais']
  for (const k of ['concept', 'emotion', 'direction_why', 'light', 'contrast', 'camera', 'motion', 'sound'] as const) if (!filled(g[k])) out.push(`global: falta ${k}`)
  if (!dir) out.push('global: direção visual fora das 8')
  else {
    if (!dir.families.includes(bp.family)) out.push(`global: ${dir.name} não serve para esta família`)
    if (bp.style !== dir.motionStyle) out.push(`global: o estilo de motion deve ser o da direção (${dir.motionStyle})`)
  }
  if (!Array.isArray(g.palette) || !g.palette.length) out.push('global: falta a paleta')
  for (const r of g.refs ?? []) if (!ctx.approvedRefs.includes(r)) out.push(`global: referência não aprovada (${r})`)
  if (NARRATION.test(JSON.stringify(bp))) out.push('sem narração (dono, 09/12 (7)): o som é música, ambiente e efeitos')
  const views = new Set(ctx.views ?? [])
  const canTurn = (bp.level ?? 1) >= 2 || (views.has('lado') && views.has('costas'))
  ;(bp.scenes ?? []).forEach((s, i) => {
    const n = i + 1
    for (const k of ['purpose', 'shot', 'camera', 'light', 'composition', 'transition', 'sound'] as const) if (!filled(s[k])) out.push(`cena ${n}: falta ${k}`)
    if (s.mode !== 'higgsedit' && !/no text/i.test(s.prompt ?? '')) out.push(`cena ${n}: prompt de IA precisa dizer "no text" (texto só no Higgsedit)`)
    if (bp.family === 'apresentacao' && s.mode === 'higgsedit') for (const k of ['hierarchy', 'typography', 'background'] as const) if (!filled(s[k])) out.push(`cena ${n}: falta ${k}`)
    if (bp.family !== 'apresentacao' && s.mode !== 'higgsedit') {
      if (!s.ref_photo || !ctx.photos.includes(s.ref_photo)) out.push(`cena ${n}: precisa de uma foto real de referência do pedido`)
      if (bp.family === 'showcase' && !s.view) out.push(`cena ${n}: diga qual vista do produto a foto mostra`)
    }
    if (bp.family === 'showcase' && s.mode !== 'higgsedit' && ROTATION.test(`${s.camera} ${s.prompt ?? ''} ${s.visual}`)) {
      if (!canTurn) out.push(`cena ${n}: giro/órbita fora das vistas que existem — use plano parado ou deslize curto (ou fotos de lado e de trás)`)
      if (!s.high_risk) out.push(`cena ${n}: produto girando é cena de alto risco (marque high_risk)`)
    }
    if (bp.family === 'showcase' && (bp.level ?? 1) >= 2 && s.mode !== 'higgsedit' && !s.high_risk) out.push(`cena ${n}: nível ${bp.level} é alto risco (marque high_risk)`)
  })
  if (bp.family === 'showcase') {
    if (!bp.product) out.push('falta a ficha de identidade do produto')
    else for (const k of ['silhouette', 'geometry', 'material', 'texture', 'color', 'details', 'scale'] as const) if (!filled(bp.product[k])) out.push(`produto: falta ${k}`)
    if ((bp.level ?? 1) === 2 && views.size < 4) out.push('nível 2 (reconstrução) precisa de 4+ fotos de ângulos diferentes')
  }
  return out
}

/** Cenas que precisam do olhar do dono antes de entregar (alto risco). */
export const highRiskScenes = (bp: Blueprint) => bp.scenes.filter(s => s.high_risk).map(s => s.title)

/** O que o blueprint de cada família traz (mostrado no Fluxo como "Blueprint modelo"). */
export const BLUEPRINT_FIELDS: { global: string[]; scene: Record<FamilyKey, string[]> } = {
  global: ['Conceito', 'Emoção', 'Direção visual + por quê', 'Referências aprovadas', 'Paleta', 'Luz', 'Contraste', 'Câmera', 'Motion', 'Som (sem narração)'],
  scene: {
    apresentacao: ['Propósito', 'Plano', 'Câmera', 'Luz', 'Composição', 'Hierarquia visual (o que se vê primeiro)', 'Tipografia', 'Fundo', 'Transição', 'Deixa de som', 'Modo (Higgsedit / IA)'],
    showcase: ['Propósito', 'Plano', 'Câmera', 'Luz', 'Composição', 'Foto real de referência + vista (frente, lado, costas, detalhe, uso)', 'Prompt (sempre "no text")', 'Transição', 'Deixa de som', 'Alto risco (giro, nível 2/3)'],
    tour: ['Propósito', 'Plano', 'Câmera', 'Luz', 'Composição', 'Foto real de referência', 'Prompt em 7 partes', 'Transição', 'Deixa de som'],
    comercial: ['Propósito (gancho, desejo, prova, oferta ou chamada)', 'Plano', 'Câmera', 'Luz', 'Composição', 'Foto real de referência', 'Texto na tela (curto, legível sem som)', 'Corte seco no tempo', 'Deixa de som'],
  },
}
