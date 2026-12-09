// Virada 06/12 (dono): o produto agora é a APRESENTAÇÃO COMERCIAL EM VÍDEO pedida por questionário grátis. Todo o painel
// anterior (Estúdio, imóveis, tour, inteligência, aprovações, progresso…) fica GUARDADO — código, funções e dados
// intactos — e some da tela enquanto esta chave estiver desligada. Religar = trocar para `true` (o menu e as rotas voltam).
export const LEGACY_DASHBOARD = false
export const PRESENTATION_PATH = '/dashboard/apresentacao'
// Painel do dono (06/12): só a operação da apresentação (Visão geral, CRM e Produção). As telas antigas (clientes do
// modelo anterior, receita e custos, saúde, prospecção, configurações) ficam GUARDADAS e saem do menu. Religar = `true`.
export const OWNER_LEGACY = false

/** "O que você quer criar?" (dono, 07/12 (3)): a porta de entrada do painel novo. */
export const CREATE_PATH = '/dashboard/criar'

/** Aba "Espaços" (dono, 07/12 (3), Plataforma P2): o cliente cadastra o espaço físico com as fotos de cada ambiente. */
export const SPACES_PATH = '/dashboard/espacos'

/** Aba "Produtos" (dono, 09/12): o produto é cadastrado uma vez e escolhido no Product Showcase. */
export const PRODUCTS_PATH = '/dashboard/produtos'
