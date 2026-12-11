// Prompt-mestre do Product Showcase (dono, 09/12 (11): "SALES BOOST — CINEMATIC PRODUCT SHOWCASE"). PURO; cópia idêntica
// em supabase/functions/_shared/showcasePrompt.ts (conferida em scripts/test-showcase-prompt.mjs).
// Produção em 2 passos (rodada 1 do benchmark): 1) a IA de IMAGEM troca o fundo e mantém o produto (stillPrompt) — a foto
// passa pela checagem de fidelidade; 2) só a foto aprovada vira vídeo com o movimento de câmera (motionPrompt).
// Regra do dono: "CINEMATIC BEAUTY WITH ABSOLUTE PRODUCT FIDELITY" — o fundo pode ser criado, o produto nunca.

export const SCENES = {
  luxury: { label: 'Ambiente de luxo', style: 'LUXURY ENVIRONMENT' },
  dark_studio: { label: 'Estúdio escuro', style: 'DARK CINEMATIC STUDIO' },
  minimalist: { label: 'Estúdio minimalista', style: 'MINIMALIST STUDIO' },
  industrial: { label: 'Showroom industrial', style: 'INDUSTRIAL SHOWCASE' },
  lifestyle: { label: 'Ambiente de uso', style: 'LIFESTYLE ENVIRONMENT' },
  night_bathroom: { label: 'Banheiro à noite', style: 'LUXURY BATHROOM AT NIGHT' },
} as const
export type SceneKey = keyof typeof SCENES

export const MOVES = {
  A: { label: 'Aproximação lenta', text: 'SLOW DOLLY-IN: a smooth, controlled forward camera movement toward the product. Gradually reveal material quality, craftsmanship and distinctive details. Maintain stable framing and natural perspective.' },
  B: { label: 'Lateral', text: 'LATERAL TRACKING: a smooth horizontal camera movement across the product, revealing its length, shape, materials and construction. Maintain consistent product proportions and spatial continuity.' },
  C: { label: 'Macro no detalhe', text: 'MACRO PUSH-IN: a slow cinematic approach toward a specific product detail, highlighting textures, finishes, patterns and craftsmanship. Preserve realistic surface details without inventing new ones.' },
  D: { label: 'Órbita curta', text: 'CONTROLLED ORBIT: a subtle, controlled camera arc around the product, creating natural parallax and dimensional depth. Keep the product geometry and component arrangement consistent. Avoid excessive rotation or unsupported views.' },
  E: { label: 'Revelação', text: 'CINEMATIC REVEAL: begin with a partially obscured or wider environmental composition and smoothly reveal the product through a deliberate camera movement. The product remains the visual focal point.' },
  F: { label: 'Baixo, acompanhando', text: 'LOW-ANGLE TRACKING: a smooth camera movement from a slightly lower perspective, emphasizing scale, structure and premium presence.' },
} as const
export type MoveKey = keyof typeof MOVES

// 1. Preservação — sempre primeiro e nunca cortado.
export const PRESERVE = 'PRODUCT PRESERVATION — ABSOLUTE PRIORITY. Use the provided original product photograph as the authoritative visual reference. The product must remain physically and visually identical to the reference: same geometry, proportions, dimensions and silhouette; exact number, shape, position and color of all components; original materials, textures, patterns, finishes and surface details; all distinctive edges, openings and structural elements. Do not redesign, reinterpret, regenerate, replace, simplify or invent any product detail.'
// 7. Proibições — sempre presentes (versão curta nos modelos com limite).
export const NEGATIVE = 'NEVER: change the product design or geometry; add, remove or replace components; alter the number, shape or position of any component; change material, color or texture; invent details not visible in the reference; distort the product during camera movement; floating objects, impossible reflections, morphing or flickering; sacrifice product accuracy for aesthetics. No text, no letters, no watermarks.'
export const NEGATIVE_SHORT = 'Never change, add or remove any product part, shape, color or texture. No morphing, no text.'

const LIGHT: Record<SceneKey, string> = {
  luxury: 'Believable architectural lighting with warm practical lights, soft key light, natural highlights and shadows.',
  dark_studio: 'Dramatic directional key light, subtle rim light separating the product from the background, controlled reflections and elegant negative space.',
  minimalist: 'Soft, controlled illumination and a clean visual composition.',
  industrial: 'Directional daylight and practical lights on concrete and metal, controlled contrast.',
  lifestyle: 'Natural daylight that integrates the product into the scene.',
  night_bathroom: 'Night: low warm amber practical lights — backlit mirror glow, wall sconces, a narrow downlight — deep shadows and rich contrast, dark window reflecting the room; the product stays clearly lit and readable.',
}

// HDR (dono, 10/12 (4)): Showcase e Tour — janela com sol e reflexo no vidro visíveis, sem estourar nem escurecer.
export const HDR = 'HDR look: balanced exposure with detail in both highlights and shadows; windows, sunlight and reflections on glass stay visible and readable without blowing out; the product never goes dark.'

/** Passo 1 (IA de imagem): tira o fundo original e põe o produto, idêntico, no cenário novo. */
export function stillPrompt(scene: SceneKey, description: string): string {
  return [
    'ROLE: elite commercial cinematographer and luxury product photographer creating a premium advertising still.',
    PRESERVE,
    `BACKGROUND REPLACEMENT: completely remove the original background (workshop, equipment, walls, distracting objects). New scene style: ${SCENES[scene].style}. ${description.trim()}`,
    'Integrate the original product naturally: realistic contact shadows and ambient occlusion, physically coherent lighting and reflections, correct perspective, scale and position, consistent light direction and color temperature, no visible cutout edges. The background may be creatively generated; the product may not be redesigned.',
    `LIGHTING: ${LIGHT[scene]} Realistic material response, cinematic depth. ${HDR} Photorealistic, premium international commercial.`,
    NEGATIVE,
  ].join('\n')
}

// Material aplicado (dono, 11/12 (21): "uma pedra não é uma bancada"): para pedra, porcelanato, madeira… as fotos mostram a
// MATÉRIA (chapa, detalhe, luz rasante), não uma peça. A IA cria a peça no ambiente e reveste com o material, idêntico.
export const MATERIAL_PRESERVE = 'MATERIAL FIDELITY: the surface must be made of EXACTLY the material in the reference photos — same base color and tone, same vein or pattern design, direction and scale, same finish and sheen, natural continuous slab layout. Do not invent veins, do not tile or repeat the pattern like wallpaper, do not change the finish.'
export const MATERIAL_NEGATIVE = 'NEVER: change the material color or tone; invent, remove or repaint veins or pattern; repeat the pattern as a visible tile; change the finish (polished, honed, leathered or flamed); change the stated thickness; add text, letters or watermarks.'
const FINISH_EN: Record<string, string> = {
  polido: 'polished, mirror-like reflections', levigado: 'honed, soft matte with no mirror reflections', leather: 'leathered, softly textured satin surface',
  flameado: 'flamed, rough textured matte surface', acetinado: 'satin, low sheen', natural: 'natural matte',
}
/** Passo 1 para MATERIAL: cria o ambiente e reveste a superfície com o material das fotos, idêntico. */
export function materialStillPrompt(scene: SceneKey, o: { material: string; surface: string; finish?: string; thickness?: string; view: string }): string {
  const finish = o.finish ? ` Finish: ${FINISH_EN[o.finish] ?? o.finish}.` : ''
  const thick = o.thickness ? ` Edge thickness: ${o.thickness.replace(/[^\p{L}\p{N} ,.-]/gu, '').slice(0, 20)}, shown on the visible edge.` : ''
  return [
    'ROLE: elite architectural and interior photographer creating a premium advertising still for a surfaces company.',
    MATERIAL_PRESERVE,
    `SCENE: ${SCENES[scene].style}. ${o.surface.trim()} made of ${o.material.trim()}.${finish}${thick} ${o.view.trim()}`,
    'Believable real interior: correct scale and perspective, realistic contact shadows, natural reflections coherent with the finish, no visible seams except real slab joints. The room may be creatively generated; the material may not be redesigned.',
    `LIGHTING: ${LIGHT[scene]} ${HDR} Photorealistic, premium international commercial.`,
    MATERIAL_NEGATIVE,
  ].join('\n')
}

// Lente e energia da câmera (dono, 10/12 (9): "os vídeos ficaram muito parecidos… o movimento da câmera") — variam entre
// filmes do mesmo produto (showcaseVariety.ts).
export const LENSES = {
  wide: '24mm wide-angle lens very close to the product, strong perspective and depth.',
  normal: '50mm lens, natural perspective.',
  tele: '85mm telephoto from a distance, compressed perspective, very shallow depth of field.',
} as const
// A energia muda a MONTAGEM (duração dos cortes), nunca a velocidade da câmera: a câmera "decidida" saiu aos trancos no
// filme 3 (dono, 10/12 (11)). O pedido de vídeo é sempre de velocidade controlada.
export const ENERGIES = {
  calm: 'Slow, controlled, constant speed. No abrupt movement.',
  decisive: 'Slow, controlled, constant speed. No abrupt movement.',
} as const
export type LensKey = keyof typeof LENSES
export type EnergyKey = keyof typeof ENERGIES

/** Passo 2 (vídeo a partir da foto aprovada): só o movimento de câmera e o ambiente; o produto fica parado e igual. */
export function motionPrompt(move: MoveKey, detail = '', opts: { lens?: LensKey; energy?: EnergyKey } = {}): string {
  const lens = opts.lens ? ` LENS: ${LENSES[opts.lens]}` : ''
  const energy = ENERGIES[opts.energy ?? 'calm']
  return [
    'Premium cinematic product commercial shot. The product in the image must stay physically identical and structurally stable in every frame.',
    `CAMERA: ${MOVES[move].text}${detail ? ` Focus: ${detail.trim()}` : ''}${lens} ${energy} Intentional, physically realistic, professionally operated. No digital zoom, no camera shake.`,
    'ENVIRONMENT: only subtle motion — light shifting gently, atmospheric depth, reflections changing naturally with the camera.',
    NEGATIVE,
  ].join('\n')
}

/** Versão curta para modelos com limite de texto: preservação primeiro, proibição curta sempre no fim. */
export function compact(prompt: string, max: number): string {
  if (prompt.length <= max) return prompt
  const tail = ` ${NEGATIVE_SHORT}`
  const head = 'Keep the product identical to the reference: same shape, proportions, components, colors, materials and textures.'
  const body = prompt.split('\n').filter(l => !l.startsWith('NEVER') && !l.startsWith('PRODUCT PRESERVATION') && !l.startsWith('ROLE')).join(' ')
  const room = max - head.length - tail.length - 1
  if (room <= 0) return (head + tail).slice(0, max)
  return `${head} ${body.slice(0, room).replace(/\s+\S*$/, '')}${tail}`.slice(0, max)
}
