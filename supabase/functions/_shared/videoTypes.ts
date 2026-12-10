// Tipos de vídeo (dono, 07/12 (2)): o preço continua pela duração; o cliente escolhe PARA QUE serve o vídeo. Cada tipo
// tem perguntas próprias no briefing (presentationForm.ts, `onlyFor`), uma estrutura de cenas pronta (ponto de partida do
// Diretor Criativo) e os estilos recomendados do catálogo. 30 s: produto · oferta · convite. 60 s e 90 s (versão
// completa): empresa · comercial · pitch. Em todas: "Outro", com texto livre (dono, 07/12). A cópia da tela (src/lib/videoTypes.ts) tem de ser IDÊNTICA.
// `styles` usa a sugestão dos 3 estilos do piloto (MOTION §7), ainda a confirmar pelo dono.
// PURO (sem Deno/rede). Nada aqui promete número: os tempos das cenas são divisão do vídeo, não resultado.

export type VLang = 'pt' | 'en'
export type VideoTypeKey = 'produto' | 'oferta' | 'convite' | 'empresa' | 'comercial' | 'pitch' | 'outro'
  | 'showcase_hero' | 'showcase_lifestyle' | 'showcase_detalhes' | 'showcase_reveal'
  | 'comercial_produto' | 'comercial_oferta' | 'comercial_marca'
// Linha de produto (dono, 09/12): vídeo de apresentação ou Product Showcase (o produto como protagonista).
// 10/12 (4): + Comercial — anúncio para vender, com as fotos e vídeos reais do cliente e direção de cinema (mesmos pacotes).
export type VideoLine = 'apresentacao' | 'showcase' | 'comercial'
export const VIDEO_LINES: VideoLine[] = ['apresentacao', 'showcase', 'comercial']
export type Duration = '30' | '60' | '90'
export interface Beat { share: number; title: Record<VLang, string>; what: Record<VLang, string> }
export interface VideoType { key: VideoTypeKey; line?: VideoLine; durations: Duration[]; name: Record<VLang, string>; desc: Record<VLang, string>; styles: string[]; beats: Beat[] }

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
    name: { pt: 'Apresentação para propostas', en: 'Sales presentation' },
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
  // ── Product Showcase (dono, 09/12): o produto é o protagonista. O PRODUTO vem sempre das fotos reais do cliente (cor,
  // veio, acabamento e medidas nunca inventados); no Lifestyle só o AMBIENTE em volta pode ser criado. Mesmos pacotes.
  {
    key: 'showcase_hero', line: 'showcase', durations: ['30', '60', '90'], styles: ['premium minimalista'],
    name: { pt: 'Hero Product Film — o produto em destaque', en: 'Hero Product Film' },
    desc: { pt: 'Filme cinematográfico do produto: close-ups de veios e textura, luz e movimentos de câmera.', en: 'A cinematic film of the product: close-ups of grain and texture, lighting and camera moves.' },
    beats: [
      b(0.15, 'Revelação', 'Reveal', 'o produto surge na luz, em silhueta ou detalhe', 'the product emerges in light, silhouette or detail'),
      b(0.3, 'Close-ups', 'Close-ups', 'veios, textura e superfície bem de perto', 'grain, texture and surface up close'),
      b(0.25, 'Movimento', 'Movement', 'câmera girando e deslizando em volta do produto', 'camera orbiting and gliding around the product'),
      b(0.15, 'Produto inteiro', 'Full product', 'o produto completo, com o nome', 'the whole product, with its name'),
      b(0.15, 'Marca + contato', 'Brand + contact', 'logo e onde encontrar', 'logo and where to find it'),
    ],
  },
  {
    key: 'showcase_lifestyle', line: 'showcase', durations: ['30', '60', '90'], styles: ['premium minimalista', '2D flat'],
    name: { pt: 'Lifestyle Product Film — o produto em uso', en: 'Lifestyle Product Film' },
    desc: { pt: 'O produto aplicado no dia a dia: o mármore na cozinha, a bicicleta encostada na casa.', en: 'The product in everyday life: the marble in a kitchen, the bike leaning on a house.' },
    beats: [
      b(0.15, 'O ambiente', 'The setting', 'o lugar onde o produto vive', 'the place where the product lives'),
      b(0.3, 'Produto aplicado', 'Product in place', 'o produto no ambiente, em uso', 'the product in the setting, in use'),
      b(0.25, 'Detalhe no contexto', 'Detail in context', 'de perto, mostrando como combina', 'up close, showing how it fits'),
      b(0.15, 'A sensação', 'The feeling', 'o que muda no dia a dia', 'what changes in everyday life'),
      b(0.15, 'Marca + contato', 'Brand + contact', 'logo e onde encontrar', 'logo and where to find it'),
    ],
  },
  {
    key: 'showcase_detalhes', line: 'showcase', durations: ['30', '60', '90'], styles: ['premium minimalista', 'tipografia cinética'],
    name: { pt: 'Features & Details — acabamentos e detalhes', en: 'Features & Details' },
    desc: { pt: 'Destaca acabamentos, espessura, textura e tonalidade, com o dado real de cada um.', en: 'Highlights finishes, thickness, texture and tone, with the real figure for each.' },
    beats: [
      b(0.12, 'O produto', 'The product', 'apresentação rápida com o nome', 'quick intro with the name'),
      b(0.22, 'Acabamento', 'Finish', 'superfície e acabamento de perto', 'surface and finish up close'),
      b(0.22, 'Espessura e medidas', 'Thickness and size', 'só as medidas reais', 'real measurements only'),
      b(0.22, 'Textura e tonalidade', 'Texture and tone', 'cor e textura fiéis', 'true colour and texture'),
      b(0.22, 'Resumo + contato', 'Summary + contact', 'os destaques e onde encontrar', 'the highlights and where to find it'),
    ],
  },
  {
    key: 'showcase_reveal', line: 'showcase', durations: ['30', '60', '90'], styles: ['premium minimalista', 'tipografia cinética'],
    name: { pt: 'Product Reveal — revelação de lançamento', en: 'Product Reveal' },
    desc: { pt: 'Revelação cinematográfica de um novo lançamento: suspense, detalhe e a grande apresentação.', en: 'A cinematic reveal of a new launch: suspense, detail and the big unveil.' },
    beats: [
      b(0.15, 'Suspense', 'Teaser', 'sombra, recortes e pistas do que vem', 'shadow, glimpses and hints of what is coming'),
      b(0.2, 'Detalhes escondidos', 'Hidden details', 'partes do produto, sem mostrar tudo', 'parts of the product, not the whole'),
      b(0.3, 'A revelação', 'The unveil', 'o produto inteiro aparece, com o nome', 'the full product appears, with its name'),
      b(0.15, 'O que tem de novo', 'What is new', 'o destaque do lançamento (só o real)', 'the launch highlight (real facts only)'),
      b(0.2, 'Data + contato', 'Date + contact', 'quando chega e onde encontrar', 'when it arrives and where to find it'),
    ],
  },
  // Comercial (dono, 10/12 (4)): anúncio para vender — gancho nos 2 primeiros segundos, uma mensagem só, produto e prova
  // reais, chamada clara. Feito das fotos e vídeos reais do cliente (sem atores criados pela IA). Mesmos pacotes.
  {
    key: 'comercial_produto', line: 'comercial', durations: ['30', '60', '90'], styles: ['premium minimalista'],
    name: { pt: 'Anúncio de produto ou serviço', en: 'Product or service ad' },
    desc: { pt: 'Um produto ou serviço vendido em segundos: gancho, desejo, prova e chamada para comprar.', en: 'One product or service sold in seconds: hook, desire, proof and a call to buy.' },
    beats: [
      b(0.1, 'Gancho', 'Hook', 'a imagem mais forte nos 2 primeiros segundos', 'the strongest image in the first 2 seconds'),
      b(0.18, 'Desejo ou problema', 'Desire or problem', 'o que a pessoa quer ou o que incomoda', 'what people want or what bothers them'),
      b(0.32, 'Em ação', 'In action', 'o produto/serviço real resolvendo, com direção de cinema', 'the real product/service solving it, cinematic'),
      b(0.2, 'Prova', 'Proof', 'o motivo nº 1 para acreditar (só o real)', 'the #1 reason to believe (real facts only)'),
      b(0.2, 'Chamada', 'Call to action', 'o que fazer agora, com o contato', 'what to do now, with the contact'),
    ],
  },
  {
    key: 'comercial_oferta', line: 'comercial', durations: ['30', '60', '90'], styles: ['premium minimalista', 'tipografia cinética'],
    name: { pt: 'Anúncio de oferta ou promoção', en: 'Offer or promotion ad' },
    desc: { pt: 'Uma condição especial com prazo: para anúncio pago e redes.', en: 'A special deal with a deadline: for paid ads and social media.' },
    beats: [
      b(0.1, 'Gancho', 'Hook', 'a oferta ou a imagem que para o dedo', 'the offer or the image that stops the scroll'),
      b(0.25, 'O que é', 'What it is', 'o produto/serviço real, em ação', 'the real product/service, in action'),
      b(0.3, 'A oferta', 'The offer', 'a condição real e o que a pessoa ganha', 'the real terms and what people get'),
      b(0.15, 'Prazo', 'Deadline', 'até quando vale, se houver', 'when it ends, if it does'),
      b(0.2, 'Chamada', 'Call to action', 'como aproveitar agora', 'how to get it now'),
    ],
  },
  {
    key: 'comercial_marca', line: 'comercial', durations: ['30', '60', '90'], styles: ['premium minimalista'],
    name: { pt: 'Anúncio da marca', en: 'Brand ad' },
    desc: { pt: 'A marca em uma ideia forte, para ser lembrada: emoção, imagem e assinatura.', en: 'Your brand in one strong idea, to be remembered: emotion, image and signature.' },
    beats: [
      b(0.12, 'Gancho', 'Hook', 'uma imagem ou frase que prende', 'an image or line that grabs attention'),
      b(0.3, 'A ideia', 'The idea', 'a ideia da marca contada em imagens reais', 'the brand idea told with real images'),
      b(0.28, 'O que vocês entregam', 'What you deliver', 'o serviço/produto real, sem números inventados', 'the real service/product, no invented numbers'),
      b(0.15, 'Assinatura', 'Signature', 'logo e frase da marca', 'logo and brand line'),
      b(0.15, 'Chamada', 'Call to action', 'onde encontrar', 'where to find you'),
    ],
  },
]

export const VIDEO_TYPE_KEYS = VIDEO_TYPES.map(t => t.key)
export const videoType = (k: unknown): VideoType | null => VIDEO_TYPES.find(t => t.key === k) ?? null
export const lineOf = (t: VideoType): VideoLine => t.line ?? 'apresentacao'
export const isLine = (v: unknown): v is VideoLine => VIDEO_LINES.includes(v as VideoLine)
/** Tipos que servem para a duração, dentro da linha (sem linha = vídeo de apresentação). */
export const typesFor = (d: Duration | string | null | undefined, line: VideoLine = 'apresentacao'): VideoType[] =>
  VIDEO_TYPES.filter(t => t.durations.includes(String(d) as Duration) && lineOf(t) === line)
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
