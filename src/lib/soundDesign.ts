// Desenho de som do estúdio (dono, 10/12 (14)): "eu não quero que você escolha a música… A música pode ser colocada pela
// pessoa depois no Instagram… efeitos sonoros conectados com todo o fluxo da câmera e todo o vídeo em si, a gente
// precisa ter, mesmo que a pessoa bote música depois".
// → Todo vídeo sai SEM música e COM efeitos sincronizados a cada movimento de câmera e a cada corte, numa mixagem baixa
//   que deixa espaço para a música do cliente.
// Efeitos: catálogo Epidemic Sound pelo Higgsfield (search_sound_effects → download_sound_effect). Licença: "One download
// covers one track in one video" — guardamos só os IDs escolhidos; cada vídeo baixa de novo o que usa.
// PURO; cópia idêntica em supabase/functions/_shared/soundDesign.ts (conferida em scripts/test-sound-design.mjs).
import type { Shot, ShotMove } from './showcaseEdit.ts'
import type { Setting } from './showcaseVariety.ts'

export type SfxKind = 'whoosh' | 'ar_lateral' | 'swell_grave' | 'atrito_pedra' | 'shimmer' | 'ar_abre' | 'ambiente' | 'hit' | 'realce' | 'sting' | 'ui_swish' | 'ui_pop'

/** IDs escolhidos no catálogo (busca de 10/12; ouvir a prévia antes do 1º uso de cada um). */
export const SFX_CATALOG: Record<SfxKind, { pt: string; ids: string[]; search: string }> = {
  whoosh: { pt: 'whoosh suave que cresce', search: 'soft cinematic whoosh camera move, subtle air',
    ids: ['epidemic_sound:f8576ec3-e1ec-4d36-992e-06f8e5574837', 'epidemic_sound:f040a2a4-0570-4a43-bcdb-d0afee3ccdc5', 'epidemic_sound:eea3c962-a5d6-4ae6-bb24-514ffb4dc2c7'] },
  ar_lateral: { pt: 'deslize de ar, da esquerda para a direita', search: 'air whoosh pan left to right, smooth',
    ids: ['epidemic_sound:347eaeb7-2b2b-4a5e-a521-872c9cc75881', 'epidemic_sound:e785167c-c09d-42db-8fe1-8acddd8fae9f', 'epidemic_sound:393ee980-2c49-45f0-8ed8-025c0efa81ff'] },
  swell_grave: { pt: 'swell grave que desce', search: 'deep low cinematic swell descending, subtle',
    ids: ['epidemic_sound:db949871-29c2-421a-b6ff-553dd58e6ee7', 'epidemic_sound:0dbe9542-4350-47f1-b130-4eeaceec808c'] },
  atrito_pedra: { pt: 'atrito leve na pedra', search: 'stone surface slide, soft friction on marble',
    ids: ['epidemic_sound:5e7a5f95-ac25-4cfd-bf78-6ec40f356b53', 'epidemic_sound:ffb1504d-9e97-4f10-a6f8-e7a5f12bb21c'] },
  shimmer: { pt: 'brilho suave da luz', search: 'soft shimmer sparkle light sweep, elegant',
    ids: ['epidemic_sound:bf4716be-4f43-4a79-8c21-f3325bc3f8cf', 'epidemic_sound:bc357c47-531b-483d-bf8f-af5bc48ce822'] },
  ar_abre: { pt: 'ar que se abre (afastamento)', search: 'soft airy whoosh breeze opening',
    ids: ['epidemic_sound:393ee980-2c49-45f0-8ed8-025c0efa81ff', 'epidemic_sound:2e40fd2e-bd1e-416a-86d3-7ddc40cc26a9'] },
  ambiente: { pt: 'ar do ambiente', search: 'quiet room tone, luxury bathroom ambience',
    ids: ['epidemic_sound:9ed8bbd8-14ee-4d54-abe9-ee863e5f0f33', 'epidemic_sound:3c038b50-75ed-4a2e-ab94-8bff2a8528e8', 'epidemic_sound:c259f183-661a-4af7-b3dc-6a262c275756'] },
  hit: { pt: 'impacto seco e leve no corte', search: 'subtle cinematic hit, soft low impact for cut',
    ids: ['epidemic_sound:06860678-b9af-4d53-9d7b-90bdf5470a2d', 'epidemic_sound:3213749c-a4f6-4828-870e-ceb29d9ddb39'] },
  realce: { pt: 'realce no hero shot', search: 'subtle cinematic hit, soft low impact for cut',
    ids: ['epidemic_sound:240e5b47-f13f-49e8-a66a-75720e0a2428', 'epidemic_sound:06860678-b9af-4d53-9d7b-90bdf5470a2d'] },
  sting: { pt: 'fechamento curto na entrada do logo', search: 'elegant logo reveal sting, short, minimal',
    ids: ['epidemic_sound:38ef658b-17c1-48eb-b993-52b8b0b88976', 'epidemic_sound:1c99c851-aa09-412b-9dc8-539ed55593ae'] },
  ui_swish: { pt: 'swish de texto (motion graphics)', search: 'ui text swish pop, motion graphics',
    ids: ['epidemic_sound:55b18ad5-feed-47e7-ae40-e0be78dc4f71', 'epidemic_sound:33c031ff-653e-4842-b145-e2830616b1eb'] },
  ui_pop: { pt: 'pop de ícone (motion graphics)', search: 'ui text swish pop, motion graphics',
    ids: ['epidemic_sound:9da883ac-6b03-4df0-b8e6-cd85c7c926a5'] },
}

/** Efeito de cada movimento de câmera aprovado (o som acompanha o que a câmera faz). */
export const MOVE_SFX: Record<ShotMove, SfxKind | null> = {
  aproximacao: 'whoosh', lateral: 'ar_lateral', descendo: 'swell_grave', rente: 'atrito_pedra',
  luz_varrendo: 'shimmer', afastamento: 'ar_abre', parado: null, foco: null, orbita: 'ar_lateral',
}

/** Mixagem "pronta para música": efeitos baixos, nada contínuo alto, espaço para a música do cliente no Instagram. */
export const MIX = {
  sfxDb: -16,          // efeito de movimento
  hitDb: -20,          // impacto de corte (só ritmo pulsado/acelerando)
  realceDb: -17,       // hero shot
  stingDb: -13,        // logo
  ambienceDb: -32,     // ar do ambiente, o filme todo
  maxDb: -12,          // nenhum evento acima disso
  fadeIn: 0.08, fadeOut: 0.25,
  leadIn: 0.1,         // o efeito começa um instante antes do corte, como num comercial
  maxSpill: 0.35,      // quanto um efeito pode passar do fim do seu plano
  variationSemitones: 1.5,
} as const

export interface SfxEvent { kind: SfxKind; id: string; shot?: string; start: number; duration: number; db: number; pan: number; pitch: number }
export interface SoundDesign { music: 'cliente (Instagram)'; events: SfxEvent[]; total: number; logoAt: number }

function rng(seed: number) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296 } }
const round = (x: number) => Math.round(x * 100) / 100

/**
 * Linha do tempo dos efeitos de um filme: um efeito por plano com movimento (no começo do plano), impacto nos cortes
 * rápidos, realce no hero, sting no logo, ambiente por baixo. `logoHold` = segundos que o último plano segura para o logo.
 */
export function sfxTimeline(shots: Pick<Shot, 'id' | 'move' | 'seconds'>[], opts: { seed: number; heroId?: string; setting?: Setting; logoHold?: number; cutHits?: boolean }): SoundDesign {
  const r = rng(opts.seed), pick = (k: SfxKind) => SFX_CATALOG[k].ids[Math.floor(r() * SFX_CATALOG[k].ids.length)]
  const pitch = () => round((r() * 2 - 1) * MIX.variationSemitones)
  const events: SfxEvent[] = []
  let t = 0
  shots.forEach((s, i) => {
    const k = MOVE_SFX[s.move]
    if (k) events.push({ kind: k, id: pick(k), shot: s.id, start: round(Math.max(0, t - (i ? MIX.leadIn : 0))), duration: round(Math.min(s.seconds + MIX.maxSpill * 0.5, 4)), db: MIX.sfxDb, pan: k === 'ar_lateral' ? -0.6 : 0, pitch: pitch() })
    if (opts.cutHits && i > 0 && s.seconds <= 1.2) events.push({ kind: 'hit', id: pick('hit'), shot: s.id, start: round(t), duration: 0.6, db: MIX.hitDb, pan: 0, pitch: pitch() })
    if (s.id === opts.heroId) events.push({ kind: 'realce', id: pick('realce'), shot: s.id, start: round(t + Math.min(0.4, s.seconds / 3)), duration: 1.2, db: MIX.realceDb, pan: 0, pitch: pitch() })
    t += s.seconds
  })
  const total = round(t + (opts.logoHold ?? 1.8))
  const logoAt = round(t - 0.2)
  events.push({ kind: 'sting', id: pick('sting'), start: logoAt, duration: round(total - logoAt), db: MIX.stingDb, pan: 0, pitch: 0 })
  events.unshift({ kind: 'ambiente', id: pick('ambiente'), start: 0, duration: total, db: MIX.ambienceDb, pan: 0, pitch: 0 })
  return { music: 'cliente (Instagram)', events, total, logoAt }
}

/** O que está errado no som (lista vazia = pode mixar). */
export function soundIssues(sd: SoundDesign, shots: Pick<Shot, 'id' | 'move' | 'seconds'>[]): string[] {
  const out: string[] = []
  let t = 0
  for (const s of shots) {
    const end = t + s.seconds
    if (MOVE_SFX[s.move]) {
      const ev = sd.events.find(e => e.shot === s.id && e.kind === MOVE_SFX[s.move])
      if (!ev) out.push(`plano ${s.id}: movimento sem efeito sonoro`)
      else if (ev.start < t - MIX.leadIn - 1e-6 || ev.start > t + 0.3) out.push(`plano ${s.id}: efeito fora de sincronia com o começo do movimento`)
      else if (ev.start + ev.duration > end + MIX.maxSpill + 1e-6) out.push(`plano ${s.id}: efeito passa muito do corte`)
    }
    t = end
  }
  if (sd.events.some(e => e.db > MIX.maxDb)) out.push(`efeito acima de ${MIX.maxDb} dB (precisa deixar espaço para a música)`)
  if (!sd.events.some(e => e.kind === 'ambiente' && e.start === 0)) out.push('falta o ar do ambiente por baixo')
  const st = sd.events.filter(e => e.kind === 'sting')
  if (st.length !== 1 || Math.abs(st[0].start - sd.logoAt) > 0.3) out.push('o fechamento sonoro precisa estar na entrada do logo')
  if (sd.events.some(e => !SFX_CATALOG[e.kind].ids.includes(e.id))) out.push('efeito fora do catálogo escolhido')
  return out
}

/** Montagem no estúdio (ffmpeg): os arquivos baixados para ESTE vídeo, na ordem de `events`, viram um filtro de mixagem. */
export function ffmpegMix(sd: SoundDesign, firstInput = 1): string {
  const parts = sd.events.map((e, i) => {
    const n = firstInput + i, ms = Math.round(e.start * 1000)
    const rate = e.pitch ? `,asetrate=44100*${Math.pow(2, e.pitch / 12).toFixed(4)},aresample=44100` : ''
    const pan = e.pan ? `,pan=stereo|c0=${(1 - Math.max(0, e.pan)).toFixed(2)}*c0|c1=${(1 + Math.min(0, e.pan)).toFixed(2)}*c1` : ''
    return `[${n}:a]aformat=channel_layouts=stereo,atrim=0:${e.duration}${rate}${pan},volume=${e.db}dB,afade=t=in:d=${MIX.fadeIn},afade=t=out:st=${Math.max(0, e.duration - MIX.fadeOut)}:d=${MIX.fadeOut},adelay=${ms}|${ms}[s${i}]`
  })
  return `${parts.join(';')};${sd.events.map((_, i) => `[s${i}]`).join('')}amix=inputs=${sd.events.length}:normalize=0,alimiter=limit=0.5,atrim=0:${sd.total}[aout]`
}

/** Efeitos do vídeo da empresa (motion graphics): texto entra com swish, ícone com pop, logo com sting. */
export const MOTION_SFX_PT = 'Vídeo da empresa (motion graphics): swish quando o texto entra, pop quando um ícone aparece, sting no logo — sem música.'

/** Resumo em português (Fluxo e página). */
export const SOUND_PT = [
  'A música é do cliente: o vídeo sai sem música, e ele escolhe a dele no Instagram.',
  'Todo vídeo sai com efeitos sonoros: um por movimento de câmera, no começo do movimento, e um fechamento na entrada do logo.',
  'Cortes rápidos ganham um impacto seco e leve; o hero shot ganha um realce; o ar do ambiente fica bem baixo por baixo de tudo.',
  `Mixagem baixa (efeitos em ${MIX.sfxDb} dB, nada acima de ${MIX.maxDb} dB) para a música do cliente caber por cima.`,
  'Os efeitos vêm do catálogo da Epidemic Sound pelo Higgsfield; a licença vale para um vídeo, então cada vídeo baixa os seus.',
]
