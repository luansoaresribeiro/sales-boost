// Fluxo de cada geração (dono, 09/12 (5)): "dentro de fluxo vai ter o nome de cada tipo de vídeo… com o tipo de estrutura que
// eles usam… não vai estar exposto para o cliente". Esta é a RECEITA interna de cada família e de cada tipo: o que é o centro
// do vídeo, o que precisa entrar, como as cenas são montadas, o que é sempre/nunca e o que a checagem automática confere.
// O storyboard automático e o agente de produção seguem esta receita; a aba Fluxo do dono só a mostra. PURO (sem rede).
import { VIDEO_TYPES, type VideoTypeKey } from './videoTypes.ts'

export type FamilyKey = 'apresentacao' | 'showcase' | 'tour' | 'comercial'
export interface Family {
  key: FamilyKey; name: string; center: string; approach: string
  inputs: string[]          // o que precisa existir antes de gerar
  pipeline: string[]        // etapas, na ordem
  always: string[]; never: string[]
  qc: string[]              // checagem automática antes de entregar
  failure: string[]         // o que acontece quando algo falha
  cost: string              // de onde vem o custo (sem inventar número)
  /** Direção de som (dono, 09/12 (7)): SEM narração; música + ambiente + efeitos que reforçam a imagem. */
  sound: string[]
  /** Biblioteca da família (dono, 09/12 (6)): peças reaproveitáveis. A apresentação usa os motions (motion-library); as
   *  outras famílias começam como lista "a criar" — nada é gerado sem aprovação de gasto. */
  library: { name: string; desc: string }[]
}
export interface TypeRecipe { type: VideoTypeKey; family: FamilyKey; focus: string; scenes: { beat: string; how: string }[]; extra?: string[] }

export const FAMILIES: Family[] = [
  {
    key: 'apresentacao', name: 'Vídeo da sua empresa · Motion Graphics',
    center: 'A MENSAGEM e a marca: o que a empresa faz, para quem e por que escolher — dita em poucas palavras fortes.',
    approach: 'Motion graphics com o Cérebro 02 (diretor de filme de marca): texto animado, formas, ícones, logo e transições montados no nosso estúdio; o Higgsfield (API) só faz o visual das cenas marcadas (ilustração ou ambiente), nunca texto.',
    inputs: ['Ficha da empresa (nome, o que vende, cliente ideal, diferenciais, logo sem fundo, cores, contato)', 'Tipo, duração, objetivo e chamada do vídeo', 'Música, sons pedidos e logo no canto (sem narração)', 'Números só os confirmados pelo cliente'],
    pipeline: ['Ficha + respostas → ficha de produção', 'Roteiro-base do tipo (divisão em partes com tempo)', 'Storyboard automático: cada cena com texto (só do briefing), visual, motion da Biblioteca, transição e modo', 'Produção cena a cena no nosso estúdio (+ Higgsfield só nas cenas marcadas)', 'Desenho de som: música + ambiente + efeitos casados com cada movimento (sem narração)', 'Checagem automática', 'Entrega ao cliente'],
    always: ['Texto, logo, ícones, números e gráficos no nosso estúdio (nunca pela IA)', 'Logo sem fundo; pequeno no canto (se o cliente não desligou), grande na abertura e no final', 'Frases curtas, legíveis em 1 segundo', 'Formato pelos canais (9:16 redes, 16:9 site/propostas)'],
    never: ['IA de vídeo escrevendo texto ou logo', 'Número, preço ou resultado que não veio confirmado', 'Promessa que o cliente não fez', 'O que está em "O que NÃO pode aparecer"'],
    qc: ['Texto da tela = texto do storyboard, letra por letra', 'Logo presente, sem fundo, no canto (quando ligado)', 'Duração e formato certos', 'Sem quadro preto ou congelado', 'Áudio: música e efeitos sem corte, volume equilibrado'],
    failure: ['Cena falhou → refaz só ela (máx. 2 vezes)', 'Passou do teto do vídeo ou do dia → para e avisa o dono', 'Checagem reprovou → segura o vídeo e avisa o dono (não vai ao cliente)'],
    cost: 'Estúdio sem custo por render; Higgsfield (API, em dólar) só nas cenas marcadas, reservado no livro de gasto antes de cada pedido.',
    sound: ['Música no clima escolhido, com batidas que casam com a entrada do texto', 'Whoosh suave nas transições; toque sutil quando um ícone ou palavra aparece', 'Impacto discreto na revelação do logo; final resolvido junto com a chamada', 'Nunca narração; o texto na tela conta a história'],
    library: [],
  },
  {
    key: 'showcase', name: 'Vídeo do seu produto · Product Showcase',
    center: 'O PRODUTO é o centro: ele é o protagonista em todas as cenas e tem que ser SEMPRE o mesmo objeto — mesmo volume, proporção, cor, veio, acabamento e escala.',
    approach: 'Cérebro 01 (diretor de comerciais de produto de luxo) em 2 passos, validado no teste de 09/12: 1) a IA de imagem troca o fundo e mantém o produto — a foto passa pela checagem de fidelidade; 2) só a foto aprovada vira vídeo, com o prompt-mestre do dono. Girar de verdade só com fotos de lado e de trás ou modelo 3D. Texto e logo no nosso estúdio.',
    inputs: ['Opcional: fotos de lado e de trás (para girar) e link do 3D/CAD do fabricante', 'Produto da aba Produtos: nome, especificações reais e no mínimo 3 fotos reais (frente, detalhe de perto, em uso/tamanho)', 'Tipo (Hero, Lifestyle, Features & Details, Reveal), duração e chamada', 'Logo sem fundo, cores, clima da música e sons pedidos'],
    pipeline: ['Produto + respostas → ficha de produção', 'Nível de produção: 1 preso às fotos (padrão) · 2 reconstrução por 4+ ângulos, conferida contra as fotos · 3 CAD do fabricante', 'Ficha de identidade do produto: silhueta, proporções, cores e materiais tirados das fotos (a referência de todas as cenas)', 'Storyboard automático pela receita do tipo', 'Passo 1 — foto de cenário: a IA de imagem (Seedream 5.0 Pro) troca o fundo e mantém o produto; checagem de fidelidade na foto (barata)', 'Passo 2 — vídeo: só a foto aprovada vira tomada (MiniMax H3 no volume, Kling 3.0 Pro na abertura e na órbita), com o prompt-mestre; macro sai do recorte da foto aprovada', 'Texto, especificações e logo no nosso estúdio', 'Checagem de consistência do produto', 'Entrega'],
    always: ['Cada cena diz qual foto real é a referência (frente, lado, costas, detalhe, uso)', 'Cada cena de produto parte de uma FOTO REAL do produto ou de uma foto de cenário que já passou na checagem de fidelidade', 'Mesma escala e proporção em todas as cenas', 'Cor, veio, textura e acabamento iguais às fotos', 'Movimento de câmera lento e estável; o produto não se mexe sozinho', 'Especificações na tela só as cadastradas'],
    never: ['Girar o produto além das vistas que existem (sem foto de lado e de trás, nem nível 2/3)', 'Produto mudando de forma, cor, tamanho ou quantidade entre cenas (deformação, "morphing")', 'Peças, botões, logos ou detalhes inventados no produto', 'Texto escrito pela IA de vídeo', 'No Lifestyle: ambiente que muda o produto (o ambiente pode ser criado; o produto não)'],
    qc: ['Consistência: o produto de cada cena comparado com as fotos de referência (forma, cor, proporção)', 'Sem deformação ou objeto duplicado', 'Texto e especificações = cadastro, letra por letra', 'Logo, duração, formato, sem quadro preto'],
    failure: ['Cena com produto deformado → refaz só ela (máx. 2); persistiu → segura e avisa o dono', 'Foto do produto ruim (escura, pequena) → pede outra ao cliente antes de gastar'],
    cost: 'Filme de ~15 s (teste de 09/12): foto de cenário US$ 0,108 (Seedream) + 4 tomadas de 4 s — US$ 0,24 cada no MiniMax ou US$ 0,58 no Kling Pro; montagem no estúdio sem custo. Modelo 3D, se usado: custo a medir.',
    sound: ['Som do material: pedra encostando, metal, couro, tecido, vidro — sutil e realista', 'Mecânica do produto quando existe (catraca e corrente da bicicleta, clique, motor)', 'Impacto contido no momento da revelação; música que cresce até o produto inteiro', 'Nunca narração; o produto e o som contam a história'],
    library: [
      { name: 'Órbita lenta', desc: 'câmera gira em volta do produto parado, mesma escala' },
      { name: 'Macro de textura', desc: 'aproximação deslizando sobre veio, trama ou acabamento' },
      { name: 'Revelação na luz', desc: 'o produto sai da sombra com luz rasante' },
      { name: 'Giro na mesa', desc: 'produto em base giratória de estúdio (só com modelo 3D ou fotos de vários lados)' },
      { name: 'Deslize lateral', desc: 'câmera passa de lado mostrando volume e espessura' },
      { name: 'Aproximação ao detalhe', desc: 'do produto inteiro até um detalhe escolhido' },
      { name: 'Produto no ambiente', desc: 'o produto real inserido no ambiente criado, escala correta' },
      { name: 'Fundo de estúdio', desc: 'fundo neutro com luz suave, reaproveitado em todo Hero' },
      { name: 'Rótulo de especificação', desc: 'etiqueta animada no nosso estúdio (material, medida) apontando o detalhe' },
    ],
  },
  {
    key: 'comercial', name: 'Comercial · Anúncio cinematográfico',
    center: 'A VENDA: em segundos, a pessoa entende o que é, quer e sabe o que fazer — tudo com imagem real do cliente.',
    approach: 'Cérebro 04 (diretor de anúncios): gancho nos 2 primeiros segundos, uma mensagem só, o produto ou serviço real em ação com direção de cinema (fotos reais → foto de cenário conferida → vídeo, como no Showcase), prova real e chamada clara. Corte seco no tempo da batida. Texto, oferta e logo no nosso estúdio; legível sem som.',
    inputs: ['Ficha da empresa (nome, o que vende, cliente ideal, diferenciais, logo, contato)', 'O que o anúncio vende e, na oferta, a condição real', 'No mínimo 3 fotos reais (produto, serviço sendo feito, lugar ou equipe)', 'Duração, chamada e formato (9:16 e 1:1)'],
    pipeline: ['Ficha + respostas → ficha de produção', 'Roteiro pelas batidas do tipo (gancho → desejo → em ação → prova → oferta → chamada)', 'Lista de planos pelo critério de edição (corte seco, variedade de planos, planos premium)', 'Fotos de cenário a partir das fotos reais, com checagem de fidelidade', 'Tomadas no Higgsfield (API) só a partir das fotos aprovadas', 'Texto, oferta, logo e chamada no nosso estúdio', 'Checagem técnica + nota criativa', 'Entrega'],
    always: ['Gancho visual nos 2 primeiros segundos', 'Uma mensagem por anúncio', 'Produto, serviço, lugar e equipe sempre os reais das fotos', 'Oferta, preço e prazo exatamente como o cliente escreveu', 'Texto curto e grande, legível sem som', 'Chamada clara no fim, com contato e logo'],
    never: ['Atores, rostos ou clientes criados pela IA', 'Número, preço, desconto ou resultado que o cliente não confirmou', 'Promessa que o cliente não fez', 'Texto escrito pela IA de vídeo', 'Fusão entre planos (corte seco)'],
    qc: ['Gancho nos 2 primeiros segundos', 'Texto e oferta = briefing, letra por letra', 'Produto/serviço fiel às fotos em todos os planos', 'Lista de planos passa no critério de edição', 'Logo, duração, formato, sem quadro preto'],
    failure: ['Tomada que muda o produto → refaz só ela (máx. 2); persistiu → segura e avisa o dono', 'Fotos fracas (escuras, pequenas) → pede outras ao cliente antes de gastar'],
    cost: 'Como o Showcase: foto de cenário ~US$ 0,108 e tomadas de 4–5 s (US$ 0,24 no MiniMax · US$ 0,58–0,72 no Kling Pro); montagem no estúdio sem custo. Preço ao cliente igual ao vídeo da empresa.',
    sound: ['Batida que marca os cortes (corte seco no tempo)', 'Impacto no gancho e na oferta', 'Efeitos reais do produto ou serviço quando existem', 'Nunca narração; o texto curto na tela conta a mensagem'],
    library: [
      { name: 'Gancho de 2 s', desc: 'o plano mais forte primeiro (macro, luz, movimento)' },
      { name: 'Antes e depois', desc: 'só com fotos reais de antes e depois enviadas pelo cliente' },
      { name: 'Oferta em destaque', desc: 'condição grande no nosso estúdio, sobre o produto real' },
      { name: 'Prova real', desc: 'número ou fato confirmado pelo cliente, em destaque' },
      { name: 'Chamada final', desc: 'logo + contato + verbo de ação' },
    ],
  },
  {
    key: 'tour', name: 'Passeio pelo seu espaço · Tour virtual',
    center: 'A EXPERIÊNCIA do espaço: a pessoa sente que está andando por ele — o produto é o percurso, não um objeto.',
    approach: 'Câmera em primeira pessoa, a partir das fotos reais de cada ambiente; caminhada só onde há passagem real informada pelo cliente; o resto é corte. Passou de 1 min, sai em partes de até ~50 s (social, íntima, lazer). No interativo: fotos reais com setas só nas ligações reais e giro 360° onde houver foto 360.',
    inputs: ['Espaço da aba Espaços: ambientes, ligações reais, fotos boas por ambiente (e 360° opcional)', 'Estilo, ritmo, duração desejada', 'Validação sem bloqueio (nota de prontidão)'],
    pipeline: ['Coleta guiada (7 passos) com gravação automática', 'Validação antes de gastar (bloqueios, avisos, sugestões)', 'Roteiro cena a cena travado (ambiente + caminhada), dividido em partes', 'Geração cena a cena (Kling 3.0, foto inicial e final na caminhada)', 'Montagem de cada parte no estúdio (9:16)', 'Entrega; interativo publicado por link'],
    always: ['Arquitetura igual às fotos: portas, janelas, piso, paredes, móveis e vista', 'Caminhada só por ligação confirmada; troca de andar só por escada/elevador', 'Fatos do cliente separados do que é inferido e do que falta'],
    never: ['Porta, janela, cômodo, móvel ou vista inventados', 'Passagem entre ambientes que não se ligam', 'Prometer 3D ou 360° onde não há foto 360'],
    qc: ['Roteiro só gera sem bloqueio', 'Cada cena: ambiente reconhecível na foto de referência', 'Caminhada termina no ambiente certo', 'Montagem: duração, 9:16, sem quadro preto'],
    failure: ['Cena falhou → "Refazer cena" só aquela, dentro do teto (decisão de 11/11: não refaz sozinha)', 'Pedido não aceito pelo Higgsfield → reenviado sem custo (até 2 vezes)'],
    cost: '~US$ 0,084 por segundo gerado (medido em 11/10); estimativa mostrada antes; teto por tour.',
    sound: ['Ambiente do espaço: vento na varanda, cidade ao longe, água da piscina, pássaros', 'Passos suaves e porta abrindo só nas passagens reais', 'Música calma por baixo, sem competir com o ambiente', 'Nunca narração'],
    library: [
      { name: 'Avançar (dolly)', desc: 'câmera entra devagar no ambiente' },
      { name: 'Panorâmica', desc: 'giro horizontal do mesmo ponto' },
      { name: 'Quase parada', desc: 'câmera parada com leve aproximação' },
      { name: 'Passar de lado (lateral)', desc: 'câmera desliza paralela à parede, com profundidade' },
      { name: 'Detalhe arquitetônico', desc: 'close-up de um acabamento real da foto' },
      { name: 'Ambiente vivo', desc: 'câmera parada; só a água, as folhas ou a luz se movem' },
      { name: 'Passagem por porta', desc: 'caminhada de um ambiente ao outro por uma porta real' },
      { name: 'Passagem por corredor', desc: 'caminhada contínua por corredor real' },
      { name: 'Escada / elevador', desc: 'troca de andar só por ligação real' },
      { name: 'Abertura com vista', desc: 'começa na janela ou varanda com a vista real' },
      { name: 'Fechamento com logo', desc: 'última cena + logo e contato no nosso estúdio' },
    ],
  },
]

const sc = (beat: string, how: string) => ({ beat, how })
export const TYPE_RECIPES: TypeRecipe[] = [
  { type: 'empresa', family: 'apresentacao', focus: 'Quem é a empresa e por que confiar.', scenes: [sc('Abertura', 'Logo grande (revelação) + frase de impacto'), sc('Quem somos', 'Texto cinético curto'), sc('O que fazemos', 'Ícones + 3 itens no máximo'), sc('Diferenciais', 'Destaque de palavra'), sc('Prova', 'Só número confirmado; sem número, pula'), sc('Chamada', 'CTA + contato + logo assinatura')] },
  { type: 'comercial', family: 'apresentacao', focus: 'Convencer um cliente a dar o próximo passo.', scenes: [sc('Problema', 'Frase do problema do cliente'), sc('Solução', 'Como resolve, em 1 frase'), sc('Como funciona', 'Passo a passo com ícones (3 passos)'), sc('Por que nós', 'Diferenciais + prova confirmada'), sc('Próximo passo', 'CTA + contato')] },
  { type: 'pitch', family: 'apresentacao', focus: 'O que o parceiro ganha.', scenes: [sc('Oportunidade', 'Frase de impacto'), sc('Público', 'Só alcance real'), sc('Por que agora', 'Momento do projeto'), sc('Contrapartidas', 'Lista visual do que o parceiro ganha'), sc('Chamada', 'Como fechar')] },
  { type: 'produto', family: 'apresentacao', focus: 'Um produto/serviço em destaque, direto ao ponto.', scenes: [sc('Gancho', 'Frase que para o dedo'), sc('Desejo/problema', 'Texto cinético'), sc('Produto em ação', 'Foto enviada animada no nosso estúdio ou cena IA marcada'), sc('Benefício', 'Destaque'), sc('Chamada', 'CTA + contato')] },
  { type: 'oferta', family: 'apresentacao', focus: 'A condição e o prazo, sem inventar preço.', scenes: [sc('Anúncio', '"Chegou" / "Só esta semana"'), sc('A oferta', 'Condição exatamente como o cliente escreveu'), sc('Por que vale', '1–2 benefícios'), sc('Prazo', 'Só se houver'), sc('Chamada', 'Como aproveitar')] },
  { type: 'convite', family: 'apresentacao', focus: 'Data, hora e local claros.', scenes: [sc('Chamada', '"Você está convidado"'), sc('O que é', 'Evento em 1 frase'), sc('Quando e onde', 'Data, hora e local grandes e legíveis'), sc('Como participar', 'Inscrição/contato')] },
  { type: 'outro', family: 'apresentacao', focus: 'O que o cliente descreveu, com a estrutura padrão.', scenes: [sc('Abertura', 'Ideia principal'), sc('Mensagem', 'O pedido do cliente em partes'), sc('Por que importa', 'Benefício'), sc('Chamada', 'CTA + contato')] },
  { type: 'showcase_hero', family: 'showcase', focus: 'O produto como obra: luz, textura, volume.', scenes: [sc('Revelação', 'Produto surge da sombra/luz, a partir da foto de frente'), sc('Close-ups', 'Macro de veio/textura a partir da foto de detalhe; câmera deslizando'), sc('Movimento', 'Órbita lenta em volta do produto (mesmo objeto, mesma escala)'), sc('Produto inteiro', 'Foto de frente, enquadramento limpo + nome no nosso estúdio'), sc('Marca', 'Logo + contato')], extra: ['Fundo neutro de estúdio; o produto nunca sai do centro'] },
  { type: 'showcase_lifestyle', family: 'showcase', focus: 'O produto vivendo no ambiente certo.', scenes: [sc('Ambiente', 'Ambiente descrito pelo cliente (pode ser criado)'), sc('Produto aplicado', 'Produto inserido a partir da foto real, escala correta'), sc('Detalhe no contexto', 'Aproximação no produto'), sc('Sensação', 'Uso no dia a dia'), sc('Marca', 'Logo + contato')], extra: ['O ambiente é criado; o produto é o das fotos — nunca alterado pelo ambiente'] },
  { type: 'showcase_detalhes', family: 'showcase', focus: 'Provar a qualidade com os dados reais.', scenes: [sc('O produto', 'Apresentação com o nome'), sc('Acabamento', 'Close-up + rótulo no nosso estúdio'), sc('Espessura e medidas', 'Medida cadastrada em destaque (nunca inventada)'), sc('Textura e tonalidade', 'Close-up fiel'), sc('Resumo', 'Destaques + contato')] },
  { type: 'showcase_reveal', family: 'showcase', focus: 'Suspense e a grande revelação do lançamento.', scenes: [sc('Suspense', 'Silhueta, recortes, luz rasante'), sc('Pistas', 'Detalhes sem mostrar o todo'), sc('Revelação', 'Produto inteiro + nome'), sc('O que é novo', 'Só o que o cliente informou'), sc('Data', 'Quando chega + contato')] },
  { type: 'comercial_produto', family: 'comercial', focus: 'Vender um produto ou serviço em segundos.', scenes: [sc('Gancho', 'Plano mais forte da lista (macro, luz ou movimento) nos 2 primeiros segundos'), sc('Desejo/problema', 'Texto curto + plano do problema ou do desejo'), sc('Em ação', '3–4 planos do produto/serviço real, ângulos variados'), sc('Prova', 'Fato confirmado pelo cliente'), sc('Chamada', 'Logo + contato + verbo de ação')], extra: ['Corte seco no tempo; nada inventado'] },
  { type: 'comercial_oferta', family: 'comercial', focus: 'A condição real com prazo, vendendo agora.', scenes: [sc('Gancho', 'A oferta ou a imagem mais forte'), sc('O que é', 'Produto/serviço real em ação'), sc('A oferta', 'Condição exatamente como o cliente escreveu'), sc('Prazo', 'Só se houver'), sc('Chamada', 'Como aproveitar + contato')] },
  { type: 'comercial_marca', family: 'comercial', focus: 'Uma ideia forte para a marca ser lembrada.', scenes: [sc('Gancho', 'Imagem ou frase que prende'), sc('A ideia', 'A ideia da marca em imagens reais'), sc('O que entregam', 'Produto/serviço real'), sc('Assinatura', 'Logo + frase da marca'), sc('Chamada', 'Onde encontrar')] },
]

export const familyOf = (k: FamilyKey) => FAMILIES.find(f => f.key === k)!
export const recipeOf = (t: VideoTypeKey | string) => TYPE_RECIPES.find(r => r.type === t) ?? null
/** Todo tipo de vídeo oferecido tem receita (o teste garante que nenhum fica sem). */
export const missingRecipes = () => VIDEO_TYPES.filter(t => !recipeOf(t.key)).map(t => t.key)
