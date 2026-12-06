// Tipos de vídeo (dono, 07/12 (2)): o preço continua pela duração; o cliente escolhe PARA QUE serve o vídeo. Cada tipo
// tem perguntas próprias no briefing (presentationForm.ts, `onlyFor`), uma estrutura de cenas pronta (ponto de partida do
// Diretor Criativo) e os estilos recomendados do catálogo. 30 s: produto · oferta · convite. 60 s e 90 s (versão
// completa): empresa · comercial · pitch. Em todas: "Outro", com texto livre (dono, 07/12). A cópia da tela (src/lib/videoTypes.ts) tem de ser IDÊNTICA.
// `styles` usa a sugestão dos 3 estilos do piloto (MOTION §7), ainda a confirmar pelo dono.
// PURO (sem Deno/rede). Nada aqui promete número: os tempos das cenas são divisão do vídeo, não resultado.

export type VLang = 'pt' | 'en'
export type VideoTypeKey = 'produto' | 'oferta' | 'convite' | 'empresa' | 'comercial' | 'pitch' | 'outro'
export type Duration = '30' | '60' | '90'
export interface Beat { share: number; title: Record<VLang, string>; what: Record<VLang, string> }
export interface VideoType { key: VideoTypeKey; durations: Duration[]; name: Record<VLang, string>; desc: Record<VLang, string>; styles: string[]; beats: Beat[] }

const b = (share: number, pt: string, en: string, wpt: string, wen: string): Beat => ({ share, title: { pt, en }, what: { pt: wpt, en: wen } })

export const VIDEO_TYPES: VideoType[] = [
  {
    key: 'produto', durations: ['30'], styles: ['tipografia cinética', 'premium minimalista'],
    name: { pt: 'Produto ou serviço em destaque', en: 'Product or service spotlight' },
    desc: { pt: 'Um produto ou serviço, direto ao ponto. Ótimo para anúncio e redes sociais.', en: 'One product or service, straight to the point. Great for ads and social media.' },
    beats: [
      b(0.1, 'Gancho', 'Hook', 'frase curta que para o dedo', 'a short line that stops the scroll'),
      b(0.17, 'Desejo ou problema', 'Desire or problem', 'o que o cliente quer ou o que incomoda', 'what the customer wants or what bothers them'),
      b(0.4, 'Produto em ação', 'Product in action', 'o produto/serviço resolvendo, com o nome', 'the product/service solving it, with its name'),
      b(0.16, 'Benefício principal', 'Main benefit', 'o motivo nº 1 para escolher', 'the #1 reason to choose it'),
      b(0.17, 'Chamada + contato', 'Call to action + contact', 'o que fazer agora, com o contato', 'what to do now, with the contact'),
    ],
  },
  {
    key: 'oferta', durations: ['30'], styles: ['tipografia cinética', '2D flat'],
    name: { pt: 'Oferta ou lançamento', en: 'Offer or launch' },
    desc: { pt: 'Promoção, condição especial ou novidade, com prazo e chamada clara.', en: 'Promotion, special deal or launch, with a deadline and a clear call to action.' },
    beats: [
      b(0.13, 'Anúncio', 'Announcement', '"Chegou" / "Só esta semana"', '"It\'s here" / "This week only"'),
      b(0.3, 'A oferta', 'The offer', 'o que é e a condição (só a real)', 'what it is and the deal (real terms only)'),
      b(0.24, 'Por que vale', 'Why it is worth it', '1 ou 2 benefícios', '1 or 2 benefits'),
      b(0.13, 'Prazo', 'Deadline', 'até quando vale, se houver', 'when it ends, if it does'),
      b(0.2, 'Chamada + contato', 'Call to action + contact', 'como aproveitar', 'how to get it'),
    ],
  },
  {
    key: 'convite', durations: ['30'], styles: ['2D flat', 'premium minimalista'],
    name: { pt: 'Convite (evento ou inauguração)', en: 'Invitation (event or opening)' },
    desc: { pt: 'Chama as pessoas para um evento, inauguração ou data especial.', en: 'Invites people to an event, opening or special date.' },
    beats: [
      b(0.13, 'Chamada', 'Hook', '"Você está convidado"', '"You are invited"'),
      b(0.3, 'O que é', 'What it is', 'o evento e o que vai acontecer', 'the event and what will happen'),
      b(0.27, 'Quando e onde', 'When and where', 'data, hora e local', 'date, time and place'),
      b(0.3, 'Como participar', 'How to join', 'inscrição, confirmação ou contato', 'sign-up, RSVP or contact'),
    ],
  },
  {
    key: 'empresa', durations: ['60', '90'], styles: ['premium minimalista', 'tipografia cinética'],
    name: { pt: 'Apresentação da empresa', en: 'Company presentation' },
    desc: { pt: 'Quem vocês são, o que fazem e por que confiar. Para site, redes e primeiras conversas.', en: 'Who you are, what you do and why trust you. For website, social and first conversations.' },
    beats: [
      b(0.08, 'Abertura com a marca', 'Brand opening', 'logo e uma frase de impacto', 'logo and one strong line'),
      b(0.17, 'Quem somos', 'Who we are', 'a história em poucas frases', 'the story in a few lines'),
      b(0.25, 'O que fazemos', 'What we do', 'produtos/serviços principais', 'main products/services'),
      b(0.2, 'Diferenciais', 'What sets us apart', 'por que escolher vocês', 'why choose you'),
      b(0.15, 'Prova', 'Proof', 'números ou resultados reais (se houver)', 'real numbers or results (if any)'),
      b(0.15, 'Chamada + contato', 'Call to action + contact', 'o próximo passo', 'the next step'),
    ],
  },
  {
    key: 'comercial', durations: ['60', '90'], styles: ['premium minimalista', '2D flat'],
    name: { pt: 'Apresentação comercial', en: 'Sales presentation' },
    desc: { pt: 'Para mandar a clientes: em propostas, no WhatsApp e antes de reuniões.', en: 'To send to prospects: in proposals, on WhatsApp and before meetings.' },
    beats: [
      b(0.1, 'O problema do cliente', 'The customer problem', 'a dor que ele reconhece', 'the pain they recognize'),
      b(0.2, 'A solução', 'The solution', 'como vocês resolvem', 'how you solve it'),
      b(0.25, 'Como funciona', 'How it works', 'passo a passo simples', 'simple step by step'),
      b(0.2, 'Por que vocês', 'Why you', 'diferenciais e prova real', 'strengths and real proof'),
      b(0.25, 'Próximo passo', 'Next step', 'reunião, orçamento ou contato', 'meeting, quote or contact'),
    ],
  },
  {
    key: 'pitch', durations: ['60', '90'], styles: ['premium minimalista', 'tipografia cinética'],
    name: { pt: 'Pitch para patrocinadores ou parceiros', en: 'Pitch to sponsors or partners' },
    desc: { pt: 'Apresenta a oportunidade e o que o patrocinador ou parceiro ganha.', en: 'Presents the opportunity and what the sponsor or partner gets.' },
    beats: [
      b(0.1, 'A oportunidade', 'The opportunity', 'o que vocês fazem, em uma frase', 'what you do, in one line'),
      b(0.2, 'O público', 'The audience', 'quem vocês alcançam', 'who you reach'),
      b(0.2, 'Por que agora', 'Why now', 'o momento e a força do projeto', 'the timing and strength of the project'),
      b(0.3, 'O que o parceiro ganha', 'What the partner gets', 'visibilidade, contrapartidas', 'visibility, benefits'),
      b(0.2, 'Chamada', 'Call to action', 'como fechar a parceria', 'how to close the deal'),
    ],
  },
  {
    // "Outro" (dono, 07/12): o cliente descreve com as próprias palavras; vale para qualquer duração.
    key: 'outro', durations: ['30', '60', '90'], styles: ['tipografia cinética', '2D flat', 'premium minimalista'],
    name: { pt: 'Outro', en: 'Other' },
    desc: { pt: 'Conte com as suas palavras para que é o vídeo.', en: 'Tell us in your own words what the video is for.' },
    beats: [
      b(0.12, 'Abertura', 'Opening', 'a ideia principal em uma frase', 'the main idea in one line'),
      b(0.5, 'A mensagem', 'The message', 'o que o cliente pediu, em partes', 'what the client asked for, in parts'),
      b(0.2, 'Por que importa', 'Why it matters', 'o benefício ou o motivo', 'the benefit or the reason'),
      b(0.18, 'Chamada + contato', 'Call to action + contact', 'o próximo passo', 'the next step'),
    ],
  },
]

export const VIDEO_TYPE_KEYS = VIDEO_TYPES.map(t => t.key)
export const videoType = (k: unknown): VideoType | null => VIDEO_TYPES.find(t => t.key === k) ?? null
export const typesFor = (d: Duration | string | null | undefined): VideoType[] => VIDEO_TYPES.filter(t => t.durations.includes(String(d) as Duration))
/** O tipo serve para a duração escolhida? */
export const typeFits = (k: unknown, d: unknown) => !!videoType(k)?.durations.includes(String(d) as Duration)

/** Roteiro-base: as cenas do tipo com os segundos de cada uma (somam a duração). */
export function beatPlan(k: VideoTypeKey, seconds: number): { from: number; to: number; title: Record<VLang, string>; what: Record<VLang, string> }[] {
  const t = videoType(k)
  if (!t) return []
  let at = 0
  return t.beats.map((x, i) => {
    const to = i === t.beats.length - 1 ? seconds : Math.round(at + x.share * seconds)
    const out = { from: at, to, title: x.title, what: x.what }
    at = to
    return out
  })
}
