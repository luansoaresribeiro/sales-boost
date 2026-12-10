// Direções visuais (dono, 09/12 (7)): a direção de arte vem ANTES das cenas. São 8 direções, cada uma com uma linguagem de
// câmera, luz, cor, composição, ritmo, motion e som. O SISTEMA escolhe e justifica (o cliente não vê); o Diretor Criativo
// pode trocar, sempre dizendo por quê. As referências de cada direção (clima, composição, câmera, cor e luz, motion) são
// propostas pelo agente e aprovadas pelo dono (tabela direction_refs). Puro; cópia idêntica em supabase/functions/_shared/.
export type FamilyKey = 'apresentacao' | 'showcase' | 'tour' | 'comercial'
export type DirectionKey = 'luxury-editorial' | 'cinematic-commercial' | 'modern-minimal' | 'futuristic' | 'industrial-premium' | 'lifestyle' | 'bold-advertising' | 'architectural-film'
export type MotionStyle = 'tipografia-cinetica' | '2d-flat' | 'premium-minimalista'
export const REF_TYPES = ['clima', 'composicao', 'camera', 'cor_luz', 'motion'] as const
export type RefType = typeof REF_TYPES[number]
export const REF_LABEL: Record<RefType, string> = { clima: 'Clima', composicao: 'Composição', camera: 'Movimento de câmera', cor_luz: 'Cor e luz', motion: 'Motion graphics' }

export interface Direction {
  key: DirectionKey; name: string; feel: string
  camera: string; light: string; color: string; composition: string; pacing: string; motion: string; sound: string
  families: FamilyKey[]; motionStyle: MotionStyle
}
const d = (key: DirectionKey, name: string, feel: string, families: FamilyKey[], motionStyle: MotionStyle, x: Omit<Direction, 'key' | 'name' | 'feel' | 'families' | 'motionStyle'>): Direction => ({ key, name, feel, families, motionStyle, ...x })

export const DIRECTIONS: Direction[] = [
  d('luxury-editorial', 'Luxury Editorial', 'Elegante, contido, alto contraste', ['apresentacao', 'showcase', 'tour', 'comercial'], 'premium-minimalista', {
    camera: 'Movimentos muito lentos, push-in e deslize; nada brusco', light: 'Luz direcional suave, sombras profundas, brilhos controlados',
    color: 'Paleta reduzida, pretos ricos, tons quentes discretos', composition: 'Muito espaço vazio, sujeito descentralizado, simetria pontual',
    pacing: 'Lento; cortes longos', motion: 'Tipografia fina, entradas por máscara, pouca animação', sound: 'Piano ou cordas, impactos contidos, silêncio como recurso' }),
  d('cinematic-commercial', 'Cinematic Commercial', 'Dramático, profundidade, movimento', ['apresentacao', 'showcase', 'tour', 'comercial'], 'tipografia-cinetica', {
    camera: 'Órbita, push-in, travelling lateral com paralaxe', light: 'Contraluz e luz de recorte; volume e profundidade',
    color: 'Contraste médio-alto, gradação de cinema, pele e materiais naturais', composition: 'Planos heroicos, primeiro plano desfocado, regra dos terços',
    pacing: 'Cresce até a revelação', motion: 'Revelações com luz, tipografia cinética forte na chamada', sound: 'Trilha épica que cresce, whooshes e impacto na revelação' }),
  d('modern-minimal', 'Modern Minimal', 'Limpo, composições claras, animação sutil', ['apresentacao', 'showcase', 'tour'], 'premium-minimalista', {
    camera: 'Câmera estável, quase parada, deslizes curtos', light: 'Luz difusa e uniforme, sombras suaves',
    color: 'Neutros + uma cor da marca', composition: 'Grade, alinhamentos precisos, muito respiro',
    pacing: 'Constante, sem pressa', motion: 'Formas simples, transições por deslize, ícones de traço', sound: 'Eletrônica leve, cliques sutis' }),
  d('futuristic', 'Futuristic', 'Tecnologia, reflexos, precisão', ['apresentacao', 'showcase'], 'tipografia-cinetica', {
    camera: 'Movimentos precisos e mecânicos, macro em superfícies', light: 'Luz fria, reflexos, linhas de luz',
    color: 'Azuis e cianos, pretos profundos, brilho controlado', composition: 'Simetria, linhas guia, interfaces',
    pacing: 'Rápido e exato', motion: 'Linhas que se desenham, números e interfaces animadas', sound: 'Sintetizadores, pulsos, glitches sutis' }),
  d('industrial-premium', 'Industrial Premium', 'Materiais, máquinas, textura', ['apresentacao', 'showcase', 'comercial'], 'tipografia-cinetica', {
    camera: 'Macro de textura, deslizes pesados, órbitas curtas', light: 'Luz rasante que mostra textura; faíscas só se reais',
    color: 'Aço, concreto, couro; contraste alto', composition: 'Detalhes grandes na tela, diagonais fortes',
    pacing: 'Ritmo de máquina, cortes no compasso', motion: 'Tipografia pesada, etiquetas técnicas', sound: 'Som mecânico real (catraca, corrente, metal), percussão' }),
  d('lifestyle', 'Lifestyle', 'Luz natural, experiências humanas', ['apresentacao', 'showcase', 'tour', 'comercial'], '2d-flat', {
    camera: 'Câmera na mão suave, acompanhando o uso', light: 'Luz natural do dia, quente, janelas',
    color: 'Cores naturais e quentes, saturação moderada', composition: 'Produto ou espaço no contexto de uso, cenas abertas',
    pacing: 'Leve e fluido', motion: 'Textos curtos e amigáveis, ícones simples', sound: 'Violão ou indie leve, ambiente real (café, rua, natureza)' }),
  d('bold-advertising', 'Bold Advertising', 'Cores fortes, ritmo rápido', ['apresentacao', 'showcase', 'comercial'], '2d-flat', {
    camera: 'Cortes rápidos, zooms, câmera dinâmica', light: 'Luz chapada e brilhante',
    color: 'Cores da marca saturadas, alto contraste', composition: 'Texto grande, elementos ocupando a tela',
    pacing: 'Rápido, cortes na batida', motion: 'Palavra a palavra, contadores, formas que pulsam', sound: 'Batida forte, cortes no beat, efeitos pop' }),
  d('architectural-film', 'Architectural Film', 'Espaço, geometria, atmosfera', ['tour', 'apresentacao'], 'premium-minimalista', {
    camera: 'Dolly lento, travelling lateral, planos parados com ambiente vivo; perspectiva da foto', light: 'Luz real das janelas, sombras naturais, horário dourado quando é real',
    color: 'Materiais fiéis, contraste refinado', composition: 'Linhas retas, simetria, profundidade de cômodos',
    pacing: 'Calmo, com respiro', motion: 'Tipografia fina, mínima', sound: 'Ambiente do espaço (vento, cidade ao longe), música calma por baixo' }),
]
export const directionOf = (k: string) => DIRECTIONS.find(x => x.key === k) ?? null

const has = (s: string, re: RegExp) => re.test(s.toLowerCase())
/** Sugestão determinística (o Diretor Criativo pode trocar, justificando). Usa só o que o cliente informou. */
export function pickDirection(i: { family: FamilyKey; video_type?: string; tone?: string; music_mood?: string; segment?: string; style?: string }): { key: DirectionKey; why: string } {
  const seg = `${i.segment ?? ''}`
  const lux = i.music_mood === 'elegante' || i.style === 'luxo' || has(seg, /luxo|joia|joalher|perfum|mármore|marmor|moda|alta costura|premium/)
  const tech = has(seg, /tecnolog|software|app|fintech|eletr[oô]nic|startup|saas|ia\b/)
  const ind = has(seg, /indústr|industri|metal|máquina|maquina|ferrament|bicicleta|bike|auto|moto|oficina|constru/)
  if (i.family === 'tour') return lux ? { key: 'luxury-editorial', why: 'tour com estilo ou clima elegante' } : { key: 'architectural-film', why: 'tour: o espaço é o protagonista' }
  if (i.family === 'showcase') {
    if (i.video_type === 'showcase_lifestyle') return { key: 'lifestyle', why: 'Lifestyle: o produto em uso, com luz natural' }
    if (ind) return { key: 'industrial-premium', why: 'segmento de material, máquina ou mecânica' }
    if (tech) return { key: 'futuristic', why: 'produto de tecnologia' }
    if (lux) return { key: 'luxury-editorial', why: 'produto de alto padrão ou clima elegante' }
    return { key: 'cinematic-commercial', why: 'padrão do Showcase: luz, volume e revelação' }
  }
  // Comercial (10/12 (4)): anúncio para vender — oferta pede ritmo e cor; o resto segue o segmento; padrão cinematográfico.
  if (i.family === 'comercial') {
    if (i.video_type === 'comercial_oferta') return { key: 'bold-advertising', why: 'anúncio de oferta: ritmo rápido e cor' }
    if (ind) return { key: 'industrial-premium', why: 'segmento de material, máquina ou mecânica' }
    if (lux) return { key: 'luxury-editorial', why: 'marca ou produto de alto padrão' }
    if (i.tone === 'proximo') return { key: 'lifestyle', why: 'tom próximo: gente e uso real' }
    return { key: 'cinematic-commercial', why: 'padrão do Comercial: gancho, volume e revelação' }
  }
  if (lux) return { key: 'luxury-editorial', why: 'clima elegante ou segmento de alto padrão' }
  if (tech) return { key: 'futuristic', why: 'empresa de tecnologia' }
  if (i.tone === 'divertido') return { key: 'bold-advertising', why: 'tom descontraído' }
  if (i.tone === 'inspirador' || i.music_mood === 'impactante') return { key: 'cinematic-commercial', why: 'tom inspirador ou música impactante' }
  if (i.tone === 'proximo') return { key: 'lifestyle', why: 'tom próximo' }
  return { key: 'modern-minimal', why: 'tom profissional: limpo e claro' }
}

export type RefStatus = 'proposto' | 'aprovado' | 'descartado'
export interface DirectionRef { id: string; direction: DirectionKey; ref_type: RefType; url: string; note: string; status: RefStatus; created_at: string }
/** Só o dono decide: proposto → aprovado | descartado; e pode desfazer (volta a proposto). */
export function canDecideRef(from: RefStatus, to: RefStatus): boolean {
  if (from === 'proposto') return to === 'aprovado' || to === 'descartado'
  return to === 'proposto'
}
