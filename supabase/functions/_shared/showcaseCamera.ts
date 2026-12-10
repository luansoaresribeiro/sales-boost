// Biblioteca de movimentos de câmera APROVADOS do Product Showcase (dono, 10/12 (11): "adorei o terceiro vídeo, o
// cenário… mas os movimentos de câmera estão horrorosos… A gente precisa garantir, controlar o resultado").
// Regra: o CENÁRIO varia à vontade (é foto: barato e conferido antes); a CÂMERA só varia dentro do que está aprovado
// aqui — o texto exato que funcionou, no modelo que funcionou, sobre a foto-base do ângulo certo, um movimento por pedido.
// Movimento novo entra como 'a_testar' e só vira 'aprovado' depois de visto bom (e de passar em scripts/motion-check.mjs).
// PURO; cópia idêntica em supabase/functions/_shared/showcaseCamera.ts (conferida em scripts/test-showcase-camera.mjs).
import type { ShotMove } from './showcaseEdit.ts'
import { NEGATIVE, LENSES, type LensKey } from './showcasePrompt.ts'

export type CameraStatus = 'aprovado' | 'a_testar' | 'ruim'
/** Ângulo que a foto-base precisa ter (conferido pelo agente antes de gerar o vídeo). */
export type BaseAngle = 'frente' | 'tres_quartos' | 'cima' | 'baixo' | 'perfil' | 'detalhe'

export interface CameraMove {
  move: ShotMove
  pt: string
  status: CameraStatus
  /** Modelo de vídeo permitido. Movimento = só Kling 3.0 Pro (no MiniMax o movimento sai parado ou flutuando). */
  model: 'kling-video/v3.0/pro/image-to-video'
  /** Ângulos de foto-base que funcionam com este movimento. */
  bases: BaseAngle[]
  /** Texto exato que funcionou (vai para o Higgsfield sem mudar). */
  text: string
  /** Para a checagem de movimento: a câmera anda ou fica parada (só a luz muda). */
  motion: 'movimento' | 'parado'
  /** Serve para corte curto (≤ 1,2 s)? Só movimento que se vê rápido. */
  shortCut: boolean
  /** Onde foi visto bom (ou ruim). */
  proof: string
}

const KLING = 'kling-video/v3.0/pro/image-to-video' as const

export const CAMERA: Record<ShotMove, CameraMove> = {
  aproximacao: { move: 'aproximacao', pt: 'aproximação lenta em trilho', status: 'aprovado', model: KLING, bases: ['frente', 'tres_quartos', 'detalhe'],
    text: 'SLOW DOLLY-IN: the camera physically travels forward on a dolly track, smoothly and slowly, toward the product. Constant speed, no rotation, no zoom.',
    motion: 'movimento', shortCut: true, proof: 'filme 1 (entrada no banheiro)' },
  lateral: { move: 'lateral', pt: 'truck lateral em trilho', status: 'aprovado', model: KLING, bases: ['frente', 'tres_quartos', 'perfil'],
    text: 'TRUCK RIGHT: the camera body physically slides to the right on a dolly track at the same height, revealing the thickness of the front edge in perspective. Constant smooth speed, no rotation, no zoom.',
    motion: 'movimento', shortCut: true, proof: 'filme 1 (3/4 mostrando a espessura)' },
  descendo: { move: 'descendo', pt: 'grua descendo do alto', status: 'aprovado', model: KLING, bases: ['cima'],
    text: 'CRANE DOWN: the camera physically descends slowly from above toward the product, looking down, as on a crane arm. No rotation, no zoom.',
    motion: 'movimento', shortCut: true, proof: 'filmes 1 e 2 (sobre as cubas)' },
  rente: { move: 'rente', pt: 'slider rente à superfície', status: 'aprovado', model: KLING, bases: ['baixo', 'perfil', 'detalhe'],
    text: 'SLIDER: the camera glides very close and parallel to the surface, sliding slowly along it at low height, like a slider rig. Constant speed, no rotation, no zoom.',
    motion: 'movimento', shortCut: true, proof: 'filmes 1 e 2 (borda grossa e macro da pedra)' },
  luz_varrendo: { move: 'luz_varrendo', pt: 'câmera parada, luz varrendo', status: 'aprovado', model: KLING, bases: ['frente', 'tres_quartos', 'detalhe'],
    text: 'LOCKED-OFF: the camera does not move. LIGHT: a soft band of warm light slowly sweeps across the product from left to right, raking across the material, shadows moving naturally. The product itself never moves or changes.',
    motion: 'parado', shortCut: false, proof: 'filmes 1 e 2 (textura e acabamento)' },
  afastamento: { move: 'afastamento', pt: 'afastamento lento em trilho', status: 'aprovado', model: KLING, bases: ['frente', 'tres_quartos'],
    text: 'SLOW DOLLY-OUT: the camera physically pulls back on a dolly track at the same height, revealing the whole product and the space around it, ending on a calm, balanced frame and holding still. No rotation, no zoom.',
    motion: 'movimento', shortCut: true, proof: 'filmes 1 e 2 (plano final de desejo)' },
  parado: { move: 'parado', pt: 'quadro fixo, só a luz respira', status: 'aprovado', model: KLING, bases: ['frente', 'tres_quartos', 'cima', 'detalhe'],
    text: 'LOCKED-OFF: the camera does not move at all; only the practical lights breathe very softly. The product itself never moves or changes.',
    motion: 'parado', shortCut: false, proof: 'filme 2 (quadros fixos no Kling); no MiniMax o quadro "parado" flutuou (filme 3)' },
  foco: { move: 'foco', pt: 'foco passando de um ponto a outro', status: 'ruim', model: KLING, bases: ['detalhe'],
    text: 'RACK FOCUS: the focus shifts smoothly from one detail to another; the camera stays still.',
    motion: 'parado', shortCut: false, proof: 'rodada 4: o Kling não muda o foco, mexe a câmera' },
  orbita: { move: 'orbita', pt: 'órbita curta', status: 'a_testar', model: KLING, bases: ['tres_quartos'],
    text: 'CONTROLLED ORBIT: a subtle, slow camera arc around the product on a track. No zoom.',
    motion: 'movimento', shortCut: false, proof: 'só testada no MiniMax (filme 3), onde saiu ruim; no Kling ainda não' },
}

/** Receitas que já se provaram ruins (filme 3) — nunca entram num pedido. */
export const REJECTED = [
  'Câmera "decidida" com arrancada (quick start / fast push-in): sai aos trancos.',
  'Dois movimentos no mesmo pedido ("desce e empurra"): o modelo mistura e treme.',
  'Movimento no MiniMax H3 (deslizar, órbita, quadro parado): sai parado, flutuando ou aos trancos.',
  'Movimento que não combina com a foto-base (descer do alto sobre foto em 3/4).',
  'Corte de 0,6 s com tomada lenta ou parada, ou a mesma tomada duas vezes no filme.',
]

export const approvedMoves = () => (Object.values(CAMERA) as CameraMove[]).filter(c => c.status === 'aprovado').map(c => c.move)
export const isApproved = (m: ShotMove) => CAMERA[m].status === 'aprovado'

/** O que impede um pedido de câmera (lista vazia = pode gerar). */
export function takeIssues(t: { move: ShotMove; model: string; base: BaseAngle; seconds?: number }): string[] {
  const c = CAMERA[t.move], out: string[] = []
  if (c.status !== 'aprovado') out.push(`movimento "${c.pt}" está ${c.status === 'ruim' ? 'reprovado' : 'ainda sem teste'}`)
  if (t.model !== c.model) out.push(`movimento só no ${c.model.split('/')[0]} (pedido no ${t.model.split('/')[0]})`)
  if (!c.bases.includes(t.base)) out.push(`foto-base ${t.base} não serve para "${c.pt}" (precisa de ${c.bases.join(' ou ')})`)
  if (t.seconds !== undefined && t.seconds <= 1.2 && !c.shortCut) out.push(`"${c.pt}" é lento demais para corte de ${t.seconds} s`)
  return out
}

/**
 * Receita do pedido ao Higgsfield (uma linha por parte, sempre nesta ordem): 1) preservação do produto · 2) UM movimento
 * aprovado com o texto exato (+ o alvo do plano) · 3) lente da foto-base · 4) luz do cenário igual à foto · 5) não parece
 * IA · 6) proibições.
 */
export function takePrompt(move: ShotMove, opts: { target?: string; lens?: LensKey } = {}): string {
  const c = CAMERA[move]
  if (c.status !== 'aprovado') throw new Error(`movimento não aprovado: ${move}`)
  return [
    'Premium cinematic product commercial shot. The product in the image must stay physically identical and structurally stable in every frame.',
    `CAMERA: ${c.text}${opts.target ? ` Target: ${opts.target.trim().replace(/[.!]?$/, '.')}` : ''} One single camera move, professionally operated, physically realistic. No camera shake, no digital zoom.`,
    opts.lens ? `LENS: ${LENSES[opts.lens]}` : '',
    'LIGHT: keep the lighting, color and atmosphere exactly as in the image.',
    'LOOK: real lens depth of field, natural motivated light, subtle film grain, no plastic sheen, no over-sharpening.',
    NEGATIVE,
  ].filter(Boolean).join('\n')
}

/** Resumo em português (Fluxo). */
export const CAMERA_RULES_PT = [
  'O cenário varia à vontade; a câmera só usa movimentos aprovados (texto exato que já funcionou).',
  'Um movimento por pedido, velocidade controlada, sempre no Kling 3.0 Pro; o modelo barato só para nada.',
  'A foto-base precisa ter o ângulo que o movimento pede (ex.: "descer do alto" só sobre foto de cima).',
  'Toda tomada passa pela checagem de movimento antes da montagem: parada, lenta demais ou aos trancos volta.',
  'Ritmo e energia mudam na montagem (duração dos cortes), nunca acelerando a câmera.',
]
