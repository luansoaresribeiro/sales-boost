// Pedido de apresentação comercial em vídeo (dono, 06/12): o questionário grátis, as regras de validação e os estados do
// pedido. UM lugar só para as perguntas: o servidor (presentation-request) e a tela usam este arquivo. A cópia da tela
// (src/lib/presentationForm.ts) tem de ser IDÊNTICA — scripts/test-presentation-request.mjs confere.
// Tipos de vídeo (07/12 (2)): `video_type` no passo do objetivo; perguntas com `onlyFor` só valem para aquele tipo.
// PURO (sem Deno/rede).
import { isLine, lineOf, typeFits, videoType, VIDEO_TYPES } from './videoTypes.ts'

export type PLang = 'pt' | 'en'
type L = Record<PLang, string>
export type FieldType = 'text' | 'textarea' | 'url' | 'select' | 'multi' | 'list' | 'image' | 'images' | 'confirm'
export interface FieldDef { key: string; type: FieldType; label: L; hint?: L; required?: boolean; max?: number; items?: number; min?: number; options?: { value: string; label: L }[]; onlyFor?: string[]; default?: string }
export interface StepDef { key: string; title: L; intro: L; fields: FieldDef[] }

const o = (value: string, pt: string, en: string) => ({ value, label: { pt, en } })

// Banco de perguntas (cada pergunta definida uma vez). As ETAPAS de verdade ficam em PRESENTATION_STEPS, logo abaixo.
const BANK: StepDef[] = [
  {
    key: 'empresa', title: { pt: 'A empresa', en: 'The business' }, intro: { pt: 'Comece pelo básico.', en: 'Start with the basics.' },
    fields: [
      { key: 'business_name', type: 'text', required: true, max: 120, label: { pt: 'Nome da empresa', en: 'Business name' } },
      { key: 'company_goals', type: 'textarea', required: true, max: 400, label: { pt: 'Objetivos da empresa hoje', en: 'Your business goals right now' }, hint: { pt: 'Ex.: vender mais, abrir uma filial, atrair clientes de outra cidade', en: 'E.g. sell more, open a new location, reach customers in another city' } },
      { key: 'segment', type: 'text', required: true, max: 80, label: { pt: 'Segmento', en: 'Industry' }, hint: { pt: 'Ex.: clínica odontológica, loja de móveis, consultoria', en: 'E.g. dental clinic, furniture store, consulting' } },
      { key: 'city', type: 'text', max: 80, label: { pt: 'Cidade / país', en: 'City / country' } },
      { key: 'website', type: 'url', max: 200, label: { pt: 'Site (se tiver)', en: 'Website (if any)' } },
      { key: 'instagram', type: 'text', max: 80, label: { pt: 'Instagram (se tiver)', en: 'Instagram (if any)' } },
      { key: 'video_language', type: 'select', required: true, label: { pt: 'Idioma do vídeo', en: 'Video language' }, options: [o('pt', 'Português', 'Portuguese'), o('en', 'Inglês', 'English'), o('es', 'Espanhol', 'Spanish')] },
    ],
  },
  {
    key: 'oferta', title: { pt: 'O que vende', en: 'What you sell' }, intro: { pt: 'O que a sua empresa oferece.', en: 'What your business offers.' },
    fields: [
      { key: 'offer', type: 'textarea', required: true, max: 600, label: { pt: 'O que a sua empresa vende?', en: 'What does your business sell?' }, hint: { pt: 'Explique como explicaria para um cliente novo.', en: 'Explain it as you would to a new customer.' } },
      { key: 'products', type: 'list', items: 5, max: 160, label: { pt: 'Principais produtos ou serviços (até 5)', en: 'Main products or services (up to 5)' }, hint: { pt: 'Um por linha, com o que ele resolve.', en: 'One per line, with what it solves.' } },
      { key: 'price_range', type: 'text', max: 80, label: { pt: 'Faixa de preço (opcional)', en: 'Price range (optional)' } },
    ],
  },
  {
    key: 'cliente', title: { pt: 'Para quem', en: 'Who it is for' }, intro: { pt: 'Quem compra de você e por quê.', en: 'Who buys from you and why.' },
    fields: [
      { key: 'audience', type: 'textarea', required: true, max: 400, label: { pt: 'Quem é o seu cliente ideal?', en: 'Who is your ideal customer?' } },
      { key: 'problem', type: 'textarea', required: true, max: 400, label: { pt: 'Que problema você resolve para ele?', en: 'What problem do you solve for them?' } },
    ],
  },
  {
    key: 'diferenciais', title: { pt: 'Por que vocês', en: 'Why you' }, intro: { pt: 'O que faz o cliente escolher você.', en: 'What makes customers choose you.' },
    fields: [
      { key: 'differentials', type: 'textarea', required: true, max: 600, label: { pt: 'Seus diferenciais', en: 'Your strengths' }, hint: { pt: 'O que você faz melhor ou diferente dos concorrentes.', en: 'What you do better or differently from competitors.' } },
      { key: 'proof', type: 'textarea', max: 400, label: { pt: 'Números ou resultados que podemos citar (opcional)', en: 'Numbers or results we can mention (optional)' }, hint: { pt: 'Ex.: anos de mercado, clientes atendidos. Só use dados reais.', en: 'E.g. years in business, customers served. Real data only.' } },
      { key: 'proof_confirmed', type: 'confirm', label: { pt: 'Confirmo que os números acima são reais e podem aparecer no vídeo.', en: 'I confirm the numbers above are real and may appear in the video.' } },
    ],
  },
  {
    key: 'objetivo', title: { pt: 'Objetivo do vídeo', en: 'Video goal' }, intro: { pt: 'Para que e onde você vai usar.', en: 'What it is for and where you will use it.' },
    fields: [
      { key: 'video_type', type: 'select', required: true, label: { pt: 'Tipo de vídeo', en: 'Video type' }, hint: { pt: 'Para que serve o vídeo. As opções mudam com a duração do pacote.', en: 'What the video is for. Options depend on the package length.' }, options: VIDEO_TYPES.map(t => ({ value: t.key, label: t.name })) },
      { key: 'video_type_other', type: 'textarea', required: true, max: 300, onlyFor: ['outro'], label: { pt: 'Para que é o vídeo?', en: 'What is the video for?' }, hint: { pt: 'Descreva com as suas palavras.', en: 'Describe it in your own words.' } },
      { key: 'hero_item', type: 'textarea', required: true, max: 300, onlyFor: ['produto'], label: { pt: 'Qual produto ou serviço é o destaque?', en: 'Which product or service is the star?' }, hint: { pt: 'Nome e o que ele faz de melhor.', en: 'Name and what it does best.' } },
      { key: 'offer_details', type: 'textarea', required: true, max: 300, onlyFor: ['oferta'], label: { pt: 'Qual é a oferta ou o lançamento?', en: 'What is the offer or launch?' }, hint: { pt: 'Condição e preço só se forem reais.', en: 'Terms and price only if real.' } },
      { key: 'offer_deadline', type: 'text', max: 80, onlyFor: ['oferta', 'comercial_oferta'], label: { pt: 'Até quando vale? (opcional)', en: 'Valid until? (optional)' } },
      { key: 'event_info', type: 'textarea', required: true, max: 300, onlyFor: ['convite'], label: { pt: 'O evento: o que é, data, hora e local', en: 'The event: what, date, time and place' } },
      { key: 'company_story', type: 'textarea', max: 400, onlyFor: ['empresa'], label: { pt: 'A história da empresa em 2 ou 3 frases (opcional)', en: 'Your story in 2 or 3 sentences (optional)' } },
      { key: 'sales_context', type: 'textarea', max: 300, onlyFor: ['comercial'], label: { pt: 'Para quem você vai mandar o vídeo e o que quer que ele faça? (opcional)', en: 'Who will you send it to and what should they do? (optional)' } },
      { key: 'pitch_offer', type: 'textarea', required: true, max: 400, onlyFor: ['pitch'], label: { pt: 'O que o patrocinador ou parceiro ganha?', en: 'What does the sponsor or partner get?' } },
      { key: 'pitch_reach', type: 'textarea', max: 300, onlyFor: ['pitch'], label: { pt: 'Quem vocês alcançam? (opcional)', en: 'Who do you reach? (optional)' }, hint: { pt: 'Público e números só se forem reais.', en: 'Audience and numbers only if real.' } },
      // Product Showcase (dono, 09/12): o produto vem SEMPRE das fotos reais; nada de cor, veio, acabamento ou medida inventados.
      { key: 'product_name', type: 'text', required: true, max: 120, onlyFor: ['showcase_hero', 'showcase_lifestyle', 'showcase_detalhes', 'showcase_reveal'], label: { pt: 'Nome do produto', en: 'Product name' } },
      { key: 'product_photos', type: 'images', required: true, min: 3, items: 10, onlyFor: ['showcase_hero', 'showcase_lifestyle', 'showcase_detalhes', 'showcase_reveal'], label: { pt: 'Fotos reais do produto (mínimo 3)', en: 'Real photos of the product (at least 3)' }, hint: { pt: 'Uma de frente, uma bem de perto (textura, veio, acabamento) e uma mostrando o tamanho ou o uso. Boa luz, sem filtro.', en: 'One from the front, one up close (texture, grain, finish) and one showing size or use. Good light, no filters.' } },
      { key: 'product_specs', type: 'textarea', max: 400, onlyFor: ['showcase_hero', 'showcase_lifestyle', 'showcase_detalhes', 'showcase_reveal'], label: { pt: 'Material, acabamento, tonalidade e medidas (opcional)', en: 'Material, finish, tone and size (optional)' }, hint: { pt: 'Só o que for real — aparece no vídeo do jeito que você escrever.', en: 'Real facts only — shown in the video exactly as you write them.' } },
      // Onde o produto aparece (dono, 10/12): "Deixe com a gente" já vem marcado — o Cérebro 01 escolhe o cenário pelo tipo de
      // produto. O Lifestyle continua com a pergunta própria (lifestyle_setting). O produto nunca muda; só o fundo.
      { key: 'scene', type: 'select', default: 'auto', onlyFor: ['showcase_hero', 'showcase_detalhes', 'showcase_reveal'], label: { pt: 'Onde o seu produto aparece?', en: 'Where does your product appear?' }, hint: { pt: 'Se não mudar nada, a gente escolhe o melhor cenário para o seu produto. O produto continua igual às fotos; só o fundo muda.', en: 'If you leave it, we pick the best setting for your product. The product stays exactly as in the photos; only the background changes.' }, options: [o('auto', 'Deixe com a gente (recomendado)', 'Leave it to us (recommended)'), o('uso', 'No ambiente de uso', 'Where it is used'), o('estudio_claro', 'Estúdio claro', 'Light studio'), o('estudio_escuro', 'Estúdio escuro', 'Dark studio'), o('industrial', 'Showroom industrial', 'Industrial showroom'), o('original', 'Manter o fundo da minha foto', 'Keep my photo background')] },
      { key: 'scene_note', type: 'textarea', max: 300, onlyFor: ['showcase_hero', 'showcase_detalhes', 'showcase_reveal'], label: { pt: 'Descreva o ambiente (opcional)', en: 'Describe the setting (optional)' }, hint: { pt: 'Ex.: cozinha moderna com madeira; banheiro de hotel com parede de pedra.', en: 'E.g. a modern kitchen with wood; a hotel bathroom with stone walls.' } },
      { key: 'lifestyle_setting', type: 'textarea', required: true, max: 300, onlyFor: ['showcase_lifestyle'], label: { pt: 'Onde o produto aparece aplicado?', en: 'Where should the product appear in use?' }, hint: { pt: 'Ex.: bancada de cozinha moderna; bicicleta encostada na fachada de uma casa.', en: 'E.g. a modern kitchen countertop; a bike leaning on a house front.' } },
      { key: 'detail_focus', type: 'textarea', required: true, max: 300, onlyFor: ['showcase_detalhes'], label: { pt: 'Quais detalhes destacar?', en: 'Which details should we highlight?' }, hint: { pt: 'Ex.: acabamento polido, 2 cm de espessura, veio dourado.', en: 'E.g. polished finish, 2 cm thick, golden veining.' } },
      { key: 'launch_info', type: 'textarea', required: true, max: 300, onlyFor: ['showcase_reveal'], label: { pt: 'O lançamento: nome e quando chega', en: 'The launch: name and when it arrives' } },
      // Comercial (dono, 10/12 (4)): anúncio para vender, feito das fotos reais do cliente; oferta e prova só reais.
      { key: 'ad_item', type: 'textarea', required: true, max: 300, onlyFor: ['comercial_produto', 'comercial_oferta', 'comercial_marca'], label: { pt: 'O que o anúncio vende?', en: 'What does the ad sell?' }, hint: { pt: 'O produto, serviço ou a ideia da marca, e o motivo nº 1 para escolher vocês.', en: 'The product, service or brand idea, and the #1 reason to choose you.' } },
      { key: 'ad_offer', type: 'textarea', required: true, max: 300, onlyFor: ['comercial_oferta'], label: { pt: 'Qual é a oferta?', en: 'What is the offer?' }, hint: { pt: 'Condição e preço só se forem reais.', en: 'Terms and price only if real.' } },
      { key: 'ad_photos', type: 'images', required: true, min: 3, items: 10, onlyFor: ['comercial_produto', 'comercial_oferta', 'comercial_marca'], label: { pt: 'Fotos reais (mínimo 3)', en: 'Real photos (at least 3)' }, hint: { pt: 'Do produto, do serviço sendo feito, do lugar ou da equipe. Elas são a base do anúncio: nada é inventado.', en: 'Of the product, the service being done, the place or the team. They are the base of the ad: nothing is invented.' } },
      { key: 'goal', type: 'select', required: true, label: { pt: 'Objetivo principal', en: 'Main goal' }, options: [o('vender', 'Vender mais', 'Sell more'), o('apresentar', 'Apresentar a empresa', 'Introduce the business'), o('proposta', 'Acompanhar propostas comerciais', 'Support sales proposals'), o('parcerias', 'Atrair parceiros', 'Attract partners'), o('recrutar', 'Atrair talentos', 'Attract talent'), o('investidores', 'Falar com investidores', 'Pitch to investors')] },
      { key: 'channels', type: 'multi', label: { pt: 'Onde vai usar', en: 'Where you will use it' }, options: [o('site', 'Site', 'Website'), o('instagram', 'Instagram', 'Instagram'), o('whatsapp', 'WhatsApp', 'WhatsApp'), o('linkedin', 'LinkedIn', 'LinkedIn'), o('proposta', 'Propostas', 'Proposals'), o('reuniao', 'Reuniões', 'Meetings')] },
      { key: 'tone', type: 'select', required: true, label: { pt: 'Tom', en: 'Tone' }, options: [o('profissional', 'Profissional', 'Professional'), o('proximo', 'Próximo', 'Friendly'), o('inspirador', 'Inspirador', 'Inspiring'), o('divertido', 'Descontraído', 'Playful')] },
      { key: 'duration', type: 'select', required: true, label: { pt: 'Duração', en: 'Length' }, options: [o('30', '30 segundos', '30 seconds'), o('60', '60 segundos', '60 seconds'), o('90', '90 segundos', '90 seconds')] },
    ],
  },
  {
    key: 'chamada', title: { pt: 'Chamada e contato', en: 'Call to action' }, intro: { pt: 'O que a pessoa faz depois de assistir.', en: 'What viewers do after watching.' },
    fields: [
      { key: 'cta', type: 'text', required: true, max: 160, label: { pt: 'O que a pessoa deve fazer ao final?', en: 'What should viewers do at the end?' }, hint: { pt: 'Ex.: chamar no WhatsApp, agendar uma visita, pedir orçamento', en: 'E.g. message on WhatsApp, book a visit, request a quote' } },
      { key: 'contact', type: 'text', required: true, max: 160, label: { pt: 'Contato que aparece no vídeo', en: 'Contact shown in the video' }, hint: { pt: 'WhatsApp, site ou e-mail', en: 'WhatsApp, website or email' } },
    ],
  },
  {
    // Som, estilo e marca (dono, 09/12): música, referência, o que evitar e o logo no canto. 09/12 (7): SEM narração — o som é
    // música + ambiente + efeitos do material/mecânicos ("o áudio reforça a imagem, não compete"); sem narração, sem legenda.
    key: 'som', title: { pt: 'Som, estilo e marca', en: 'Sound, style and brand' }, intro: { pt: 'Como o vídeo deve soar e o que evitar.', en: 'How the video should sound and what to avoid.' },
    fields: [
      { key: 'music_mood', type: 'select', required: true, label: { pt: 'Clima da música', en: 'Music mood' }, options: [o('animada', 'Animada', 'Upbeat'), o('calma', 'Calma', 'Calm'), o('elegante', 'Elegante', 'Elegant'), o('impactante', 'Impactante', 'Powerful'), o('sem_musica', 'Sem música', 'No music')] },
      { key: 'sound_ideas', type: 'textarea', max: 300, label: { pt: 'Sons que combinam com o seu negócio (opcional)', en: 'Sounds that fit your business (optional)' }, hint: { pt: 'O vídeo não tem narração: o som conta a história junto com a imagem. Ex.: bicicleta — catraca, corrente, vento; café — moedor, xícara, vapor.', en: 'The video has no voice-over: sound tells the story with the image. E.g. bike — freewheel, chain, wind; coffee — grinder, cup, steam.' } },
      { key: 'logo_corner', type: 'select', label: { pt: 'Logo pequeno no canto do vídeo', en: 'Small logo in the corner' }, hint: { pt: 'Discreto, no canto inferior direito, o vídeo todo (some na abertura e no final, onde o logo aparece grande).', en: 'Subtle, bottom-right corner, the whole video (hidden at the opening and the end, where the logo appears large).' }, options: [o('sim', 'Sim (recomendado)', 'Yes (recommended)'), o('nao', 'Não', 'No')] },
      { key: 'reference_url', type: 'url', max: 300, label: { pt: 'Vídeo que você gosta (opcional)', en: 'A video you like (optional)' }, hint: { pt: 'Link do YouTube, Instagram ou outro — ajuda a acertar o estilo.', en: 'YouTube, Instagram or other link — helps us match the style.' } },
      { key: 'avoid', type: 'textarea', max: 400, label: { pt: 'O que NÃO pode aparecer no vídeo? (opcional)', en: 'What must NOT appear in the video? (optional)' }, hint: { pt: 'Ex.: cores, palavras, concorrentes, promessas.', en: 'E.g. colours, words, competitors, promises.' } },
    ],
  },
  {
    key: 'materiais', title: { pt: 'Materiais', en: 'Materials' }, intro: { pt: 'O logo é obrigatório; o resto ajuda muito.', en: 'The logo is required; the rest helps a lot.' },
    fields: [
      { key: 'logo', type: 'image', required: true, label: { pt: 'Logo', en: 'Logo' }, hint: { pt: 'De preferência PNG com fundo transparente. Ele aparece na abertura, no final e pequeno no canto do vídeo.', en: 'Ideally a PNG with a transparent background. It appears at the opening, the end and small in the corner.' } },
      { key: 'photos', type: 'images', items: 8, label: { pt: 'Fotos da empresa, produtos ou equipe (até 8)', en: 'Photos of the business, products or team (up to 8)' } },
      { key: 'brand_colors', type: 'text', max: 80, label: { pt: 'Cores da marca', en: 'Brand colors' } },
      { key: 'notes', type: 'textarea', max: 600, label: { pt: 'Algo mais que devemos saber?', en: 'Anything else we should know?' } },
    ],
  },
]

// Ficha curta + perguntas por vídeo (dono, 09/12 (3)): "melhor ter algumas perguntas antes de gerar cada vídeo".
// A FICHA (uma vez) guarda só o que é da empresa e não muda; o que muda a cada vídeo é perguntado na hora de gerar.
// Saíram da ficha: objetivos da empresa (vira o objetivo de cada vídeo), lista de produtos, faixa de preço, problema,
// números e fotos gerais (cada vídeo pede o que usa). O contato foi para a ficha (vale para todos os vídeos).
const BANK_FIELDS = new Map(BANK.flatMap(s => s.fields).map(f => [f.key, f] as const))
const fld = (key: string, patch: Partial<FieldDef> = {}): FieldDef => ({ ...BANK_FIELDS.get(key)!, ...patch })
const PRESENTATION_TYPES = VIDEO_TYPES.filter(t => (t.line ?? 'apresentacao') === 'apresentacao').map(t => t.key as string)
const objetivo = BANK.find(s => s.key === 'objetivo')!.fields.filter(f => f.key !== 'tone')
export const PRESENTATION_STEPS: StepDef[] = [
  { key: 'empresa', title: BANK[0].title, intro: BANK[0].intro, fields: ['business_name', 'segment', 'city', 'video_language', 'website', 'instagram'].map(k => fld(k)) },
  {
    key: 'oferta', title: { pt: 'O que vende e para quem', en: 'What you sell and to whom' }, intro: { pt: 'Três respostas curtas.', en: 'Three short answers.' },
    fields: [
      fld('offer', { max: 300, label: { pt: 'O que a sua empresa vende, numa frase', en: 'What your business sells, in one sentence' } }),
      fld('audience', { max: 300 }),
      fld('differentials', { max: 400 }),
    ],
  },
  {
    key: 'materiais', title: { pt: 'Marca e contato', en: 'Brand and contact' }, intro: { pt: 'Vale para todos os seus vídeos.', en: 'Used in all your videos.' },
    fields: [fld('logo', { hint: { pt: 'Pode enviar como estiver: o fundo é removido automaticamente. Ele aparece na abertura, no final e pequeno no canto do vídeo.', en: 'Send it as it is: the background is removed automatically. It appears at the opening, the end and small in the corner.' } }), fld('brand_colors'), fld('contact', { label: { pt: 'Contato que aparece nos vídeos', en: 'Contact shown in your videos' } })],
  },
  { key: 'objetivo', title: { pt: 'Este vídeo', en: 'This video' }, intro: { pt: 'Para que serve e o que a pessoa faz no final.', en: 'What it is for and what viewers do at the end.' }, fields: [...objetivo, fld('cta')] },
  {
    key: 'detalhes', title: { pt: 'Conteúdo (opcional)', en: 'Content (optional)' }, intro: { pt: 'Ajuda o vídeo a ficar mais certeiro. Pule o que não se aplicar.', en: 'Helps make the video sharper. Skip what does not apply.' },
    fields: [
      fld('problem', { required: false, onlyFor: PRESENTATION_TYPES, label: { pt: 'Que problema você resolve para o cliente? (opcional)', en: 'What problem do you solve for customers? (optional)' } }),
      fld('products', { onlyFor: ['empresa', 'comercial', 'produto', 'pitch', 'outro'], label: { pt: 'Produtos ou serviços para mostrar (opcional, até 5)', en: 'Products or services to show (optional, up to 5)' } }),
      fld('price_range', { onlyFor: ['oferta'], label: { pt: 'Preço ou condição (opcional, só se for real)', en: 'Price or terms (optional, real only)' } }),
      fld('proof', { onlyFor: PRESENTATION_TYPES }), fld('proof_confirmed', { onlyFor: PRESENTATION_TYPES }),
      fld('photos', { label: { pt: 'Fotos para este vídeo (opcional, até 8)', en: 'Photos for this video (optional, up to 8)' } }),
      fld('notes'),
    ],
  },
  { key: 'som', title: BANK.find(s => s.key === 'som')!.title, intro: BANK.find(s => s.key === 'som')!.intro, fields: [fld('tone'), ...BANK.find(s => s.key === 'som')!.fields] },
]

export const ALL_FIELDS: FieldDef[] = PRESENTATION_STEPS.flatMap(s => s.fields)

// Formulário único da empresa (dono, 07/12 (3)): o cadastro pergunta só sobre a EMPRESA (ficha base de todos os produtos);
// as perguntas do vídeo (objetivo do vídeo, tipo, chamada) ficam na hora de criar o vídeo, dentro da plataforma.
export const COMPANY_STEP_KEYS = ['empresa', 'oferta', 'materiais']
export const VIDEO_STEP_KEYS = ['objetivo', 'detalhes', 'som']
export const COMPANY_STEPS = PRESENTATION_STEPS.filter(s => COMPANY_STEP_KEYS.includes(s.key))
export const VIDEO_STEPS = PRESENTATION_STEPS.filter(s => VIDEO_STEP_KEYS.includes(s.key))
export const COMPANY_FIELD_KEYS = COMPANY_STEPS.flatMap(s => s.fields.map(f => f.key))
/** Só a parte da empresa das respostas (é o que vai para a ficha da empresa e é reaproveitado em todo pedido). */
export const companyPart = (a: Answers): Answers => Object.fromEntries(Object.entries(a).filter(([k]) => COMPANY_FIELD_KEYS.includes(k)))
/** Erros só das perguntas da empresa. */
export const companyErrors = (errors: Record<string, string>) => Object.fromEntries(Object.entries(errors).filter(([k]) => COMPANY_FIELD_KEYS.includes(k)))
export type Answers = Record<string, string | string[] | boolean>

const isHttps = (u: string) => { try { return new URL(u).protocol === 'https:' } catch { return false } }

/**
 * Limpa e valida as respostas: só chaves conhecidas, textos aparados no tamanho, opções da lista, link de site só https e
 * imagens só do nosso armazenamento (`assetPrefix`). Número citado sem a confirmação de que é real = erro (regra 5).
 */
export function validateAnswers(raw: unknown, assetPrefix: string | string[]): { answers: Answers; errors: Record<string, string> } {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const answers: Answers = {}
  const errors: Record<string, string> = {}
  const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
  // Fotos só do nosso armazenamento: as enviadas no pedido e (09/12) as da aba Produtos da própria empresa.
  const prefixes = Array.isArray(assetPrefix) ? assetPrefix : [assetPrefix]
  const asset = (u: unknown) => typeof u === 'string' && isHttps(u) && prefixes.some(p => !!p && u.startsWith(p))
  for (const f of ALL_FIELDS) {
    if (f.onlyFor && !f.onlyFor.includes(String(answers.video_type ?? ''))) continue // pergunta de outro tipo de vídeo
    const v = src[f.key]
    const max = f.max ?? 200
    if (f.type === 'text' || f.type === 'textarea') { const t = txt(v, max); if (t) answers[f.key] = t }
    else if (f.type === 'url') { const t = txt(v, max); if (t) { if (isHttps(t) || isHttps(`https://${t}`)) answers[f.key] = isHttps(t) ? t : `https://${t}`; else errors[f.key] = 'link inválido' } }
    else if (f.type === 'select') { if (typeof v === 'string' && f.options?.some(x => x.value === v)) answers[f.key] = v; else if (f.default) answers[f.key] = f.default }
    else if (f.type === 'multi') { const l = Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && !!f.options?.some(o => o.value === x)))] : []; if (l.length) answers[f.key] = l }
    else if (f.type === 'list') { const l = (Array.isArray(v) ? v : typeof v === 'string' ? v.split('\n') : []).map(x => txt(x, max)).filter(Boolean).slice(0, f.items ?? 5); if (l.length) answers[f.key] = l }
    else if (f.type === 'image') { if (v !== undefined && v !== '' && v !== null) { if (asset(v)) answers[f.key] = v as string; else errors[f.key] = 'imagem inválida' } }
    else if (f.type === 'images') { const l = Array.isArray(v) ? v : []; if (l.some(x => !asset(x))) errors[f.key] = 'imagem inválida'; const ok = l.filter(asset).slice(0, f.items ?? 8) as string[]; if (ok.length) answers[f.key] = ok; if (f.min && ok.length && ok.length < f.min && !errors[f.key]) errors[f.key] = `envie pelo menos ${f.min} fotos` }
    else if (f.type === 'confirm') { if (v === true) answers[f.key] = true }
    if (f.required && answers[f.key] === undefined && !errors[f.key]) errors[f.key] = 'obrigatório'
  }
  if (answers.video_type && answers.duration && !typeFits(answers.video_type, answers.duration)) errors.video_type = 'esse tipo não combina com a duração escolhida'
  // Produto escolhido na aba Produtos (09/12): o servidor troca nome, fotos e especificações pelos do cadastro.
  if (typeof src.product_id === 'string' && /^[0-9a-f-]{36}$/i.test(src.product_id) && String(answers.video_type ?? '').startsWith('showcase_')) answers.product_id = src.product_id
  // "Em qual ambiente?" (material, 11/12 (21)): até 3 chaves; o servidor confere contra os ambientes que o material permite.
  if (answers.product_id && Array.isArray(src.applications)) answers.applications = src.applications.map(String).filter(k => /^[a-z_]{2,20}$/.test(k)).slice(0, 3)
  // Linha do vídeo (dono, 09/12): apresentação (padrão) ou Product Showcase; o tipo tem de ser da mesma linha.
  if (isLine(src.line) && src.line !== 'apresentacao') answers.line = src.line
  const vt = videoType(answers.video_type)
  if (vt && lineOf(vt) !== (answers.line ?? 'apresentacao')) errors.video_type = 'esse tipo não é desta linha de vídeo'
  if (answers.proof && answers.proof_confirmed !== true) errors.proof_confirmed = 'confirme que os números são reais'
  return { answers, errors }
}

/** Perguntas que valem para estas respostas (as de outro tipo de vídeo ficam de fora). */
export const activeFields = (answers: Answers, fields: FieldDef[] = ALL_FIELDS) => fields.filter(f => !f.onlyFor || f.onlyFor.includes(String(answers.video_type ?? '')))

/** Primeira etapa com erro (a tela volta para ela). -1 = tudo certo. */
export function firstStepWithError(errors: Record<string, string>): number {
  return PRESENTATION_STEPS.findIndex(s => s.fields.some(f => errors[f.key]))
}

// ── Estados do pedido ────────────────────────────────────────────────────────────────────────────────────────────
export type RequestStatus = 'submitted' | 'approved' | 'in_production' | 'delivered' | 'declined'
export const REQUEST_STATUSES: RequestStatus[] = ['submitted', 'approved', 'in_production', 'delivered', 'declined']
const NEXT: Record<RequestStatus, RequestStatus[]> = {
  submitted: ['approved', 'declined'],
  approved: ['in_production', 'declined'],
  in_production: ['delivered', 'declined'],
  delivered: [],
  declined: [],
}
/** Transições que o dono pode fazer. Entregar exige o link do vídeo (função `deliveryUrlOk`). */
export function canTransition(from: RequestStatus, to: RequestStatus): boolean { return NEXT[from]?.includes(to) ?? false }
/** O cliente só edita as respostas enquanto ninguém começou a trabalhar no pedido. */
export const clientCanEdit = (s: RequestStatus) => s === 'submitted'
/** Pedido "aberto" (bloqueia um segundo pedido da mesma empresa). */
export const isOpen = (s: RequestStatus) => s !== 'delivered' && s !== 'declined'
export const deliveryUrlOk = (u: unknown): u is string => typeof u === 'string' && u.length <= 500 && isHttps(u)

export const STATUS_LABEL: Record<RequestStatus, L> = {
  submitted: { pt: 'Recebido — em análise', en: 'Received — under review' },
  approved: { pt: 'Aprovado — vamos produzir', en: 'Approved — we will produce it' },
  in_production: { pt: 'Em produção', en: 'In production' },
  delivered: { pt: 'Pronto', en: 'Ready' },
  declined: { pt: 'Não aprovado', en: 'Not approved' },
}
