// Guia na tela (dono, 07/12 (3), Plataforma P5): "que ela seja guiada… pararem a tela, dar uma frisada e uma escurecida…
// e clarear onde ela tem que tocar". Passos do primeiro acesso ao "Criar"; parte pura testada em scripts/test-guide.mjs.
export interface GuideStep { target: string; title: { pt: string; en: string }; text: { pt: string; en: string } }

export const GUIDE_VERSION = 3 // 11/12 (26): só produto e espaço à venda → o guia aparece de novo uma vez
export const GUIDE_KEY = `sb_guide_seen_v${GUIDE_VERSION}`

// Vídeo da empresa e comercial (guardados em 11/12 (26)) ficam na lista sem número: sem o cartão na tela, o passo é pulado.
export const CREATE_GUIDE: GuideStep[] = [
  { target: 'brief', title: { pt: '1. A ficha da sua empresa', en: '1. Your business profile' },
    text: { pt: 'Comece por aqui. Tudo o que criamos parte do que você conta sobre a sua empresa.', en: 'Start here. Everything we create starts from what you tell us about your business.' } },
  { target: 'video', title: { pt: 'Vídeo da sua empresa', en: 'Your business video' },
    text: { pt: 'Motion graphics: escolha a duração e o objetivo, e a gente produz com a sua marca.', en: 'Motion graphics: pick the length and the goal, and we produce it with your brand.' } },
  { target: 'showcase', title: { pt: '2. Vídeo do seu produto', en: '2. Your product video' },
    text: { pt: 'Cadastre o produto com fotos reais na aba Produtos. Ele vira o protagonista, sempre igual às fotos.', en: 'Add the product with real photos in the Products tab. It becomes the star, always true to the photos.' } },
  { target: 'comercial', title: { pt: 'Comercial', en: 'Commercial' },
    text: { pt: 'Um anúncio para vender, feito com as suas fotos reais: gancho forte e chamada para comprar.', en: 'An ad that sells, made from your real photos: a strong hook and a call to buy.' } },
  { target: 'tour', title: { pt: '3. Passeio pelo seu espaço', en: '3. Walk through your space' },
    text: { pt: 'Cadastre seus espaços com fotos de cada ambiente na aba Espaços. Eles viram o tour.', en: 'Add your spaces with photos of each room in the Spaces tab. They become the tour.' } },
]

/** Passos cujo alvo está na tela (um alvo que não apareceu é pulado, nunca trava o guia). */
export function visibleSteps(steps: GuideStep[], present: (target: string) => boolean): GuideStep[] {
  return steps.filter(s => present(s.target))
}

/** Próximo índice, ou null quando acabou. */
export function nextStep(i: number, total: number): number | null {
  return i + 1 < total ? i + 1 : null
}

/** Mostra o guia? Só na primeira vez (ou quando a pessoa pede para rever). Sem armazenamento → mostra. */
export function shouldShowGuide(seen: string | null, forced = false): boolean {
  return forced || seen !== '1'
}

/** Retângulo de destaque com folga, sem sair da tela. */
export function spotlight(r: { top: number; left: number; width: number; height: number }, vw: number, vh: number, pad = 8) {
  const top = Math.max(0, r.top - pad), left = Math.max(0, r.left - pad)
  return { top, left, width: Math.min(vw - left, r.width + pad * 2), height: Math.min(Math.max(0, vh - top), r.height + pad * 2) }
}
