// Arquitetura 2.0 — os 3 cérebros de ETAPA do estúdio (dono, 10/12 (12): "vocês estão construindo uma boa máquina de
// produção, mas precisam transformá-la em um verdadeiro estúdio de comerciais… Cada cérebro deve receber informações
// estruturadas do anterior e ter responsabilidades claras").
//   1. Diretor Criativo   → CreativeBrief: o que mostrar, por quê, em que ordem (arco de 4 batidas) e com que sensação.
//   2. Diretor de Fotografia → ShotSpec por plano: câmera aprovada, lente, design de luz, composição, foto-base, pedidos.
//   3. Diretor de Pós-Produção → PostSpec: ritmo, cortes, color grading nomeado, logo e plano de som (desenhado).
// Valem para todos os tipos de vídeo; o cérebro de cada tipo (brains.ts, 01–04) é o manual que o Diretor Criativo segue.
// Começa pelo vídeo do produto. PURO; cópia idêntica em supabase/functions/_shared/studioBrains.ts.
import { type Shot, type ShotScale, shotListIssues, SHOT_RULES } from './showcaseEdit.ts'
import { type Look, type PlannedFilm, type ApproachKey, type Grade, type Setting, type EnvKey, APPROACHES, ENVIRONMENTS, planShots, sameDaypart, varietyIssues, describeShot, lookPt } from './showcaseVariety.ts'
import { CAMERA, type BaseAngle, takeIssues, takePrompt } from './showcaseCamera.ts'
import { stillPrompt, materialStillPrompt, LENSES, type SceneKey } from './showcasePrompt.ts'
import { type SoundDesign, sfxTimeline, soundIssues } from './soundDesign.ts'

// ───────────────────────────── 1. Diretor Criativo ─────────────────────────────
export type Beat = 'abertura' | 'desenvolvimento' | 'valorizacao' | 'fechamento'
export const BEATS_PT: Record<Beat, string> = {
  abertura: 'Abertura — prende o olhar e apresenta o mundo do produto',
  desenvolvimento: 'Desenvolvimento — mostra forma, material e construção',
  valorizacao: 'Valorização — o hero shot: o plano que faz o produto parecer caro',
  fechamento: 'Fechamento — o desejo: o produto no espaço, pausa para a marca',
}
export interface CreativeBrief {
  manual: { family: 'showcase'; brain: '01' }
  product: string
  concept: string
  feeling: string
  objective: string
  approach: ApproachKey
  look: Look
  palette: string
  lightIntent: string
  beats: { beat: Beat; shots: string[] }[]
  functions: Record<string, string>
}

const FEELING: Record<ApproachKey, string> = {
  revelacao: 'curiosidade que vira desejo', material: 'toque, peso e qualidade da matéria', ritual: 'calma do uso diário',
  arquitetura: 'precisão e proporção', luz_do_dia: 'serenidade, o tempo passando', ambiente: 'pertencer àquele espaço',
}
const PALETTE: Record<Grade, string> = {
  quente_natural: 'bege, mel e latão, sombras quentes', fria_limpa: 'branco, cinza-pedra e azul suave',
  ambar_contraste: 'âmbar profundo, preto e brilho de latão', neutra_suave: 'tons de areia e cinza claros, contraste baixo',
}

// ─────────────────────────── 2. Diretor de Fotografia ───────────────────────────
export interface LightDesign {
  key: { side: 'esquerda' | 'direita'; height: 'alta' | 'media' | 'baixa'; quality: 'dura' | 'suave'; kelvin: number }
  fill: 'nenhum' | 'leve' | 'aberto'
  rim: boolean
  contrast: 'baixo' | 'medio' | 'alto'
  reflections: string
}
export interface ShotSpec extends Shot {
  beat: Beat
  function: string
  hero: boolean
  lens: Look['lens']
  light: LightDesign
  composition: string
  depth: 'rasa' | 'media' | 'profunda'
  base: BaseAngle
  model: string
  still: string
  take: string
  /** Material: ambiente deste plano (no filme "Versatilidade" a mesma pedra passa por 2 ou 3 ambientes). */
  env?: EnvKey
}

const SETTING_SCENE: Record<Setting, { scene: SceneKey; text: string }> = {
  banheiro_dia: { scene: 'luxury', text: 'a luxury bathroom by day, warm stone walls, soft daylight from a side window' },
  banheiro_noite: { scene: 'night_bathroom', text: 'a luxury bathroom at night, dark smoked-stone walls, backlit mirror glowing amber, brass sconces, dark window with city lights' },
  manha_natural: { scene: 'lifestyle', text: 'a bright bathroom in early morning, large window, cool natural light, a plant casting soft shadows' },
  spa_concreto: { scene: 'minimalist', text: 'a calm spa bathroom with grey concrete walls, green plants, soft diffused light' },
  marmore_escuro: { scene: 'luxury', text: 'a bathroom with dark veined marble walls and brushed gold fixtures, rich and elegant' },
  estudio_escuro: { scene: 'dark_studio', text: 'a dark cinematic studio, seamless deep-grey background, controlled pools of light' },
  // Ambientes de aplicação de material (11/12 (21)).
  cozinha_dia: { scene: 'lifestyle', text: 'a refined contemporary kitchen by day, large island, warm wood cabinetry, soft daylight from tall windows' },
  cozinha_noite: { scene: 'luxury', text: 'a luxury kitchen in the evening, pendant lights over the island, warm under-cabinet lighting, dark windows' },
  backsplash_dia: { scene: 'lifestyle', text: 'a bright kitchen wall by day, open shelves, a few real objects, daylight raking across the wall' },
  backsplash_noite: { scene: 'luxury', text: 'a kitchen wall in the evening, warm LED strip light grazing the wall from above the counter' },
  mesa_dia: { scene: 'lifestyle', text: 'an elegant dining room by day, natural light, simple chairs, a vase with branches' },
  mesa_noite: { scene: 'luxury', text: 'a dining room at night, a warm pendant above the table, candles, deep shadows' },
  lareira_dia: { scene: 'lifestyle', text: 'a calm living room by day with a fireplace, soft daylight, linen sofa' },
  lareira_noite: { scene: 'luxury', text: 'a living room at night, the fireplace lit with a warm flickering glow, low lamps' },
  externa_dia: { scene: 'lifestyle', text: 'an outdoor gourmet kitchen by day, pergola shade, plants, bright natural light' },
  externa_tarde: { scene: 'luxury', text: 'an outdoor gourmet kitchen at golden hour, warm low sun, string lights starting to glow' },
  piso_dia: { scene: 'lifestyle', text: 'a spacious living area by day, minimal furniture, daylight across the floor' },
  piso_noite: { scene: 'luxury', text: 'a spacious living area at night, warm lamps reflecting on the floor' },
  escada_dia: { scene: 'lifestyle', text: 'a modern staircase by day, light from a tall window, clean walls' },
  escada_noite: { scene: 'luxury', text: 'a modern staircase at night, warm step lights along the wall' },
}
const ANGLE_EN: Record<Shot['angle'], string> = {
  frente: 'straight-on frontal view at counter height', tres_quartos: 'three-quarter view from the left front corner',
  cima: 'high top-down view looking straight down', baixo: 'low angle near the floor looking up at the thick edge',
  perfil: 'side profile along the front edge',
}
const SCALE_EN: Record<ShotScale, string> = { geral: 'wide shot of the whole product in its space', medio: 'medium shot of the product', close: 'close-up of a key detail', macro: 'extreme macro of the material texture' }
const TARGET_EN: Record<ShotScale, string> = { geral: 'the whole product in its space', medio: 'the main body of the product', close: 'a key detail of the product', macro: 'the texture of the material' }

function lightFor(look: Look, beat: Beat, i: number): LightDesign {
  const hard = look.light === 'dura'
  const kelvin = look.setting === 'banheiro_noite' ? 2700 : look.light === 'fria' || look.grade === 'fria_limpa' ? 5400 : look.light === 'quente' || look.grade === 'quente_natural' || look.grade === 'ambar_contraste' ? 3200 : 4300
  return {
    key: { side: i % 2 ? 'direita' : 'esquerda', height: beat === 'valorizacao' ? 'baixa' : beat === 'abertura' ? 'alta' : 'media', quality: hard ? 'dura' : 'suave', kelvin },
    fill: hard ? 'nenhum' : look.light === 'suave' ? 'aberto' : 'leve',
    rim: hard || beat === 'valorizacao' || look.setting === 'estudio_escuro',
    contrast: hard ? 'alto' : look.light === 'suave' ? 'baixo' : 'medio',
    reflections: beat === 'valorizacao' ? 'um brilho controlado correndo pela borda polida' : 'reflexos suaves e coerentes com a fonte de luz',
  }
}
const CONTRAST_EN = { baixo: 'low', medio: 'medium', alto: 'high' } as const
const lightEn = (l: LightDesign) => `LIGHT DESIGN: ${l.key.quality === 'dura' ? 'hard' : 'soft'} key light from the ${l.key.side === 'esquerda' ? 'left' : 'right'}, ${l.key.height === 'alta' ? 'placed high' : l.key.height === 'baixa' ? 'placed low and raking across the surface' : 'at mid height'}, about ${l.key.kelvin}K; fill ${l.fill === 'nenhum' ? 'none, deep shadows' : l.fill === 'leve' ? 'subtle' : 'open and gentle'}; ${l.rim ? 'a thin rim light separating the product from the background; ' : ''}${CONTRAST_EN[l.contrast]} contrast; reflections physically coherent with the key light.`

function compositionFor(beat: Beat, scale: ShotScale, i: number) {
  if (beat === 'fechamento') return 'produto no terço de baixo, espaço livre em cima para a marca'
  if (beat === 'valorizacao') return 'produto dominante, linha forte em diagonal, fundo simples e sem distração'
  if (scale === 'macro' || scale === 'close') return 'detalhe ocupando o quadro, foco raso, primeiro plano desfocado'
  return i % 2 ? 'produto no terço direito, espaço negativo à esquerda' : 'produto no terço esquerdo, profundidade do ambiente à direita'
}
const compositionEn = (c: string) => `COMPOSITION: ${c.includes('terço de baixo') ? 'product in the lower third, clean space above for the brand' : c.includes('dominante') ? 'product dominant in frame, strong diagonal line, simple uncluttered background' : c.includes('detalhe') ? 'detail fills the frame, shallow focus, soft blurred foreground' : c.includes('direito') ? 'product on the right third, negative space on the left' : 'product on the left third, depth of the room on the right'}.`

/** Foto-base do plano: o próprio ângulo, ou "detalhe" no close/macro. O planejador só escolhe combinações que cabem. */
function baseFor(s: Shot): BaseAngle {
  const bases = CAMERA[s.move].bases
  if (bases.includes(s.angle)) return s.angle
  return (s.scale === 'macro' || s.scale === 'close') && bases.includes('detalhe') ? 'detalhe' : s.angle
}

// ────────────────────────── 3. Diretor de Pós-Produção ──────────────────────────
export interface GradeRecipe { pt: string; temperature: string; contrast: string; saturation: string; highlights: string; ffmpeg: string }
/** Receitas de cor do estúdio (mesmo filme = mesma receita em todos os planos). */
export const GRADES: Record<Grade, GradeRecipe> = {
  quente_natural: { pt: 'quente natural', temperature: 'quente leve', contrast: 'médio', saturation: 'natural', highlights: 'suaves, sem estourar',
    ffmpeg: 'eq=contrast=1.05:saturation=1.03,colorbalance=rs=0.03:bs=-0.03:rh=0.02:bh=-0.02' },
  fria_limpa: { pt: 'fria e limpa', temperature: 'fria leve', contrast: 'médio', saturation: 'contida', highlights: 'limpos e brancos',
    ffmpeg: 'eq=contrast=1.06:saturation=0.95,colorbalance=rs=-0.03:bs=0.03:rh=-0.02:bh=0.02' },
  ambar_contraste: { pt: 'âmbar com contraste', temperature: 'âmbar', contrast: 'alto', saturation: 'rica', highlights: 'quentes, rolando suave',
    ffmpeg: 'eq=contrast=1.12:saturation=1.06:gamma=0.97,colorbalance=rs=0.04:gs=0.01:bs=-0.04:rh=0.03:bh=-0.03' },
  neutra_suave: { pt: 'neutra e suave', temperature: 'neutra', contrast: 'baixo', saturation: 'suave', highlights: 'leitosos',
    ffmpeg: 'eq=contrast=0.96:saturation=0.92:gamma=1.03' },
}
/** Som (dono, 10/12 (14)): sem música (o cliente põe no Instagram), efeitos sincronizados com a câmera em todo vídeo. */
export interface SoundPlan extends SoundDesign { ambience: string }
export interface PostSpec { bpm: number; cuts: 'seco'; durations: number[]; grade: Grade; gradeRecipe: GradeRecipe; brand: { corner: 'simbolo'; end: 'logo_completo' }; sound: SoundPlan }

const AMBIENCE: Record<Setting, string> = {
  banheiro_dia: 'ar calmo de um banheiro de dia, pássaros bem longe', banheiro_noite: 'silêncio noturno, cidade muito distante',
  manha_natural: 'manhã tranquila, brisa leve', spa_concreto: 'água correndo bem ao fundo', marmore_escuro: 'sala silenciosa, eco curto de pedra',
  estudio_escuro: 'silêncio de estúdio',
  cozinha_dia: 'cozinha calma de dia, rua bem longe', cozinha_noite: 'cozinha silenciosa à noite, geladeira bem baixa',
  backsplash_dia: 'cozinha calma de dia', backsplash_noite: 'cozinha silenciosa à noite',
  mesa_dia: 'sala de jantar tranquila de dia', mesa_noite: 'jantar silencioso, vela crepitando bem baixo',
  lareira_dia: 'sala calma de dia', lareira_noite: 'fogo da lareira crepitando baixo',
  externa_dia: 'área externa com pássaros e brisa', externa_tarde: 'fim de tarde ao ar livre, brisa e grilos ao longe',
  piso_dia: 'casa calma de dia', piso_noite: 'casa silenciosa à noite', escada_dia: 'casa calma de dia', escada_noite: 'casa silenciosa à noite',
}

// ──────────────────────────────── Ligação das 3 etapas ────────────────────────────────
export interface FilmPlan { brief: CreativeBrief; shots: ShotSpec[]; post: PostSpec }

/** Hero shot: o plano mais longo entre o 3º e o penúltimo (empate: movimento premium, depois o mais tardio). */
function heroIndex(shots: Shot[]): number {
  let best = 2
  for (let i = 2; i <= shots.length - 2; i++) {
    const prem = (s: Shot) => ['descendo', 'rente', 'luz_varrendo'].includes(s.move) ? 1 : 0
    const a = shots[i], b = shots[best]
    if (a.seconds > b.seconds || (a.seconds === b.seconds && prem(a) >= prem(b))) best = i
  }
  return best
}
/** Arco: abertura (1º) → desenvolvimento → valorização (do hero até o penúltimo) → fechamento (último). */
function beatOf(i: number, n: number, hero: number): Beat {
  if (i === 0) return 'abertura'
  if (i === n - 1) return 'fechamento'
  return i >= hero ? 'valorizacao' : 'desenvolvimento'
}

/** O filme inteiro: Diretor Criativo → Diretor de Fotografia → Pós-Produção, cada um usando a ficha do anterior. */
/** Material aplicado (11/12 (21)): o que é, acabamento e espessura informados, e os ambientes (1 a 3) onde aparece. */
export interface MaterialSpec { material: string; finish?: string; thickness?: string; envs: EnvKey[] }

export function planFilm(opts: { seed: number; product: string; history?: PlannedFilm[]; approach?: ApproachKey; look?: Partial<Look>; material?: MaterialSpec }): FilmPlan {
  const film = planShots({ seed: opts.seed, history: opts.history, approach: opts.approach, look: opts.look })
  const look = film.look!, ap = APPROACHES.find(a => a.key === film.approach)!, n = film.shots.length
  // 1) Diretor Criativo
  const heroIdx = heroIndex(film.shots)
  const beatsOf = film.shots.map((_, i) => beatOf(i, n, heroIdx))
  const functions: Record<string, string> = {}
  film.shots.forEach((s, i) => { functions[s.id] = `${BEATS_PT[beatsOf[i]].split(' — ')[0]}: ${describeShot(s)}${i === heroIdx ? ' (hero shot)' : ''}` })
  const brief: CreativeBrief = {
    manual: { family: 'showcase', brain: '01' }, product: opts.product,
    concept: `${ap.pt}: ${ap.idea}.`, feeling: FEELING[ap.key], objective: 'fazer o produto real parecer desejável e caro, sem mudar nada nele',
    approach: ap.key, look, palette: PALETTE[look.grade],
    lightIntent: `${lookPt(look)}; a luz conduz o olhar até o hero shot`,
    beats: (['abertura', 'desenvolvimento', 'valorizacao', 'fechamento'] as Beat[]).map(b => ({ beat: b, shots: film.shots.filter((_, i) => beatsOf[i] === b).map(s => s.id) })),
    functions,
  }
  // 2) Diretor de Fotografia
  const set = SETTING_SCENE[look.setting]
  const mat = opts.material && opts.material.envs.length ? opts.material : null
  // Versatilidade: com 2 ou 3 ambientes, abertura e desenvolvimento no 1º, valorização no 2º, fechamento no último.
  const envFor = (beat: Beat): EnvKey | undefined => {
    if (!mat) return undefined
    const e = mat.envs
    return beat === 'abertura' || beat === 'desenvolvimento' ? e[0] : beat === 'valorizacao' ? e[Math.min(1, e.length - 1)] : e[e.length - 1]
  }
  const shots: ShotSpec[] = film.shots.map((s, i) => {
    const beat = beatsOf[i], light = lightFor(look, beat, i), composition = compositionFor(beat, s.scale, i), base = baseFor(s)
    const view = `${SCALE_EN[s.scale]}, ${ANGLE_EN[s.angle]}`
    const env = envFor(beat)
    const sset = env ? SETTING_SCENE[env === mat!.envs[0] ? look.setting : sameDaypart(env, look.setting)] : set
    const camera = `CAMERA VIEW: ${view}, ${LENSES[look.lens]} ${lightEn(light)} ${compositionEn(composition)}`
    const still = env
      ? materialStillPrompt(sset.scene, { material: mat!.material, surface: `${ENVIRONMENTS[env].surface} in ${sset.text},`, finish: mat!.finish, thickness: mat!.thickness, view: camera })
      : stillPrompt(set.scene, `${opts.product} in ${set.text}. ${camera}`)
    return {
      ...s, beat, function: functions[s.id], hero: i === heroIdx, lens: look.lens, light, composition,
      depth: s.scale === 'macro' || s.scale === 'close' ? 'rasa' : s.scale === 'medio' ? 'media' : 'profunda',
      base, model: CAMERA[s.move].model, still, take: takePrompt(s.move, { target: env ? `the ${ENVIRONMENTS[env].surface.replace(/^the /, '')}` : TARGET_EN[s.scale], lens: look.lens }),
      ...(env ? { env } : {}),
    }
  })
  if (mat && mat.envs.length > 1) brief.concept = `Versatilidade: o mesmo material em ${mat.envs.map(e => ENVIRONMENTS[e].pt).join(', ')}. ${brief.concept}`
  // 3) Pós-Produção
  const heroId = shots[heroIdx].id
  const post: PostSpec = {
    bpm: SHOT_RULES.bpm, cuts: 'seco', durations: shots.map(s => s.seconds), grade: look.grade, gradeRecipe: GRADES[look.grade],
    brand: { corner: 'simbolo', end: 'logo_completo' },
    sound: { ...sfxTimeline(shots, { seed: opts.seed, heroId, setting: look.setting, cutHits: look.rhythm !== 'constante' }), ambience: AMBIENCE[look.setting] },

  }
  return { brief, shots, post }
}

/** O que impede o filme de ir para a geração (lista vazia = pode gerar). */
export function filmIssues(plan: FilmPlan, history: PlannedFilm[] = []): string[] {
  const out: string[] = []
  for (const b of ['abertura', 'desenvolvimento', 'valorizacao', 'fechamento'] as Beat[]) if (!plan.brief.beats.find(x => x.beat === b)?.shots.length) out.push(`falta a batida "${b}"`)
  const heroes = plan.shots.filter(s => s.hero)
  if (heroes.length !== 1 || heroes[0].beat !== 'valorizacao') out.push('precisa de exatamente 1 hero shot, na valorização')
  plan.shots.forEach(s => {
    if (!s.function) out.push(`plano ${s.id} sem função narrativa`)
    if (!s.light?.key || !s.light.contrast) out.push(`plano ${s.id} sem design de luz`)
    takeIssues({ move: s.move, model: s.model, base: s.base, seconds: s.seconds }).forEach(x => out.push(`plano ${s.id}: ${x}`))
  })
  if (plan.post.grade !== plan.brief.look.grade) out.push('a cor da pós não é a do look do Diretor Criativo')
  shotListIssues(plan.shots).forEach(x => out.push(x))
  varietyIssues({ approach: plan.brief.approach, shots: plan.shots, look: plan.brief.look }, history).forEach(x => out.push(x))
  montageIssues(plan.shots).forEach(x => out.push(x))
  soundIssues(plan.post.sound, plan.shots).forEach(x => out.push(`som: ${x}`))
  return out
}

// ──────────────────────────────────── Controle de qualidade ────────────────────────────────────
/** Visual QC (o Motion QC é scripts/motion-check.mjs): notas de 1 a 5 dadas olhando os quadros. */
export const VISUAL_QC = {
  composicao: 'Composição: o olhar vai para o produto; enquadramento com intenção',
  luz: 'Luz: key, fill e rim como desenhado; sombras e reflexos coerentes',
  realismo: 'Realismo: não parece IA (lente, luz e material de verdade)',
  fidelidade: 'Fidelidade: produto idêntico à foto real (forma, peças, cor, material, marca)',
  artefatos: 'Artefatos: nada deformado, piscando ou reflexo impossível',
  continuidade: 'Continuidade: mesma luz, cor e espaço entre os planos',
  valor: 'Valor comercial: parece comercial de agência e faz querer o produto',
} as const
export type VisualKey = keyof typeof VISUAL_QC
export const QC_RULES = { minAvg: 4, minEach: 3, fidelityMin: 5 } as const

/** Grade objetiva do Visual QC (dono, 10/12 (13)): o que vale 5, 3 e 1 em cada critério. */
export const VISUAL_GRID: Record<VisualKey, { 5: string; 3: string; 1: string }> = {
  composicao: { 5: 'o olhar vai direto ao produto; enquadramento da ficha', 3: 'produto visível, mas o quadro dispersa', 1: 'produto cortado ou perdido no quadro' },
  luz: { 5: 'key, fill e rim como desenhados; sombras e reflexos batem com a fonte', 3: 'luz correta, mas plana ou sem a intenção da ficha', 1: 'produto escuro, estourado ou luz sem lógica' },
  realismo: { 5: 'parece filmado com câmera e lente reais', 3: 'bonito, mas com cara de render em algum momento', 1: 'evidentemente gerado por IA' },
  fidelidade: { 5: 'idêntico à foto real em forma, peças, cor, material e marca', 3: '— (fidelidade não aceita meio-termo)', 1: 'qualquer mudança no produto' },
  artefatos: { 5: 'nenhum defeito em nenhum quadro', 3: 'defeito mínimo fora do produto, invisível na velocidade normal', 1: 'deformação, piscar ou reflexo impossível' },
  continuidade: { 5: 'mesma luz, cor e espaço entre os planos', 3: 'pequena diferença de cor ou luz entre planos', 1: 'planos parecem de filmes diferentes' },
  valor: { 5: 'parece comercial de agência e faz querer o produto', 3: 'correto, mas comum', 1: 'não valoriza o produto' },
}

/** Reprovação automática: qualquer item reprova o filme, mesmo com média alta. */
export const AUTO_FAIL = {
  geometria: 'Fidelidade: forma ou proporção do produto mudou',
  pecas: 'Fidelidade: peça a mais, a menos ou fora do lugar',
  cor_material: 'Fidelidade: cor, textura ou material diferente da foto real',
  marca: 'Fidelidade: marca ou logo do produto alterado, sumido ou inventado',
  deformacao: 'Artefatos: produto ou cenário deformando, derretendo ou piscando',
  reflexo: 'Artefatos: reflexo ou sombra impossível',
  texto_ia: 'Artefatos: letra ou texto escrito pela IA no quadro',
  plastico: 'Realismo: brilho de plástico ou nitidez artificial',
  camera_impossivel: 'Realismo: movimento que nenhuma câmera real faria',
  // Material aplicado (11/12 (21)): a pedra/porcelanato precisa ser a mesma das fotos da chapa.
  veio: 'Material: veio ou desenho inventado, sumido, fora de escala ou repetido como papel de parede',
  acabamento: 'Material: acabamento diferente (polido × levigado × leather × flameado)',
  espessura: 'Material: espessura visivelmente diferente da informada',
} as const
export type AutoFailKey = keyof typeof AUTO_FAIL

export function visualVerdict(scores: Record<VisualKey, number>, autoFail: AutoFailKey[] = []) {
  const vals = Object.values(scores), avg = vals.reduce((s, x) => s + x, 0) / vals.length
  const low = (Object.keys(scores) as VisualKey[]).filter(k => scores[k] < QC_RULES.minEach)
  const ok = !autoFail.length && avg >= QC_RULES.minAvg && !low.length && scores.fidelidade >= QC_RULES.fidelityMin
  const reason = ok ? 'aprovado' : autoFail.length ? `reprovação automática: ${autoFail.map(k => AUTO_FAIL[k]).join('; ')}` : scores.fidelidade < QC_RULES.fidelityMin ? 'fidelidade abaixo de 5 — o produto mudou' : low.length ? `nota baixa em ${low.join(', ')}` : `média ${avg.toFixed(1)} abaixo de ${QC_RULES.minAvg}`
  return { ok, avg: Math.round(avg * 10) / 10, low, autoFail, reason }
}

/** Motion QC (scripts/motion-check.mjs) em palavras — mesmos números do script. Métrica: 1 − SSIM (0 = imagem igual, 1 = totalmente diferente). */
export const MOTION_QC_PT = [
  'Movimento total (do começo ao fim da tomada) de pelo menos 0,12 — senão "quase parada".',
  'Média por janela de 0,5 s de pelo menos 0,07 — senão "lenta demais, flutuando".',
  'Nenhuma janela de 0,5 s maior que 1,45× a média — senão "aos trancos".',
  'Tomada de câmera parada (luz varrendo, quadro fixo): total de no máximo 0,06.',
]

// ─────────────────────── Portões (dono, 10/12 (13)) ───────────────────────
/** O que o agente viu na foto-base aprovada (checagem de fidelidade e ângulo, antes de gastar com vídeo). */
export interface BaseCheck { fidelityOk: boolean; angleSeen: BaseAngle; lightOk: boolean }
/** Portão A — nenhuma tomada (US$ 0,72) começa sem a foto-base aprovada no ângulo e na luz pedidos pelo Diretor de Fotografia. */
export function preTakeIssues(shot: Pick<ShotSpec, 'id' | 'base'>, check?: BaseCheck): string[] {
  if (!check) return [`plano ${shot.id}: foto-base ainda não conferida`]
  const out: string[] = []
  if (!check.fidelityOk) out.push(`plano ${shot.id}: foto-base reprovada na fidelidade`)
  if (check.angleSeen !== shot.base) out.push(`plano ${shot.id}: foto-base saiu ${check.angleSeen}, o plano pede ${shot.base}`)
  if (!check.lightOk) out.push(`plano ${shot.id}: luz da foto-base diferente do desenho de luz`)
  return out
}

/** Duração mínima na montagem por movimento: quadro parado e luz varrendo precisam de tempo para acontecer. */
export const MIN_SECONDS: Record<Shot['move'], number> = { parado: 1.8, luz_varrendo: 1.8, foco: 1.8, orbita: 1.2, aproximacao: 0.6, lateral: 0.6, descendo: 0.6, rente: 0.6, afastamento: 0.6 }
export const HERO_MIN_SECONDS = 1.8
export interface TakeUse { shot: string; take: string; start: number; takeSeconds: number }
/** Portão da montagem (etapa 5): duração mínima, hero com tempo, tomada nunca 2×, trecho dentro da tomada. */
export function montageIssues(shots: Pick<ShotSpec, 'id' | 'move' | 'seconds' | 'hero'>[], uses: TakeUse[] = []): string[] {
  const out: string[] = []
  shots.forEach(s => {
    if (s.seconds < MIN_SECONDS[s.move]) out.push(`plano ${s.id}: ${s.seconds} s é curto demais para "${CAMERA[s.move].pt}" (mín. ${MIN_SECONDS[s.move]} s)`)
    if (s.hero && s.seconds < HERO_MIN_SECONDS) out.push(`plano ${s.id}: hero shot com ${s.seconds} s (mín. ${HERO_MIN_SECONDS} s)`)
  })
  const seen = new Map<string, string>()
  uses.forEach(u => {
    if (seen.has(u.take)) out.push(`tomada ${u.take} usada 2 vezes (planos ${seen.get(u.take)} e ${u.shot})`)
    seen.set(u.take, u.shot)
    const sec = shots.find(s => s.id === u.shot)?.seconds ?? 0
    if (u.start < 0 || u.start + sec > u.takeSeconds + 1e-6) out.push(`plano ${u.shot}: trecho ${u.start}–${(u.start + sec).toFixed(1)} s passa da tomada (${u.takeSeconds} s)`)
  })
  return out
}

/** Resumo em português (Fluxo). */
export const STUDIO_PT = [
  { who: 'Diretor Criativo', gives: 'conceito, sensação, arco em 4 batidas (abertura, desenvolvimento, valorização com hero shot, fechamento), look e função de cada plano', follows: 'o cérebro do tipo de vídeo (aqui, o 01)' },
  { who: 'Diretor de Fotografia', gives: 'para cada plano: movimento aprovado, lente, design de luz (key, fill, rim, contraste, reflexos), composição, profundidade e os dois pedidos (foto-base e vídeo)', follows: 'a ficha do Diretor Criativo e a lista de movimentos aprovados' },
  { who: 'Diretor de Pós-Produção', gives: 'ritmo na batida, cortes secos, receita de cor única no filme, símbolo no canto, logo no fim e os efeitos sonoros sincronizados com a câmera (sem música: o cliente põe a dele)', follows: 'a ficha do Diretor de Fotografia' },
]
