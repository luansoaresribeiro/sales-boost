// Os 3 cérebros de etapa em TODOS os tipos de vídeo (dono, 10/12 (14): "pode levar os 3 cérebros para os outros tipos
// de vídeo também"). Cada tipo tem o seu manual de etapa: arco de batidas, o que é o "hero", o que o Diretor de
// Fotografia controla, o que a Pós-Produção faz e os efeitos sonoros (sempre; música é do cliente).
// O vídeo do produto tem o planejador completo em studioBrains.ts; aqui fica o manual dos 4 tipos e a checagem da ficha.
// O texto dos cérebros 01–04 (brains.ts) não muda: é o manual que o Diretor Criativo segue.
// PURO; cópia idêntica em supabase/functions/_shared/studioFamilies.ts (conferida em scripts/test-studio-families.mjs).
import type { FamilyKey } from './brains.ts'
import type { SfxKind } from './soundDesign.ts'

export interface FamilyStudio {
  family: FamilyKey
  brain: '01' | '02' | '03' | '04'
  beats: { key: string; pt: string }[]
  hero: { beat: string; pt: string; minSeconds: number }
  creative: string
  photography: string
  post: string
  sfx: { what: string; kind: SfxKind }[]
  qcExtra: string[]
}

export const STUDIO_FAMILIES: Record<FamilyKey, FamilyStudio> = {
  showcase: {
    family: 'showcase', brain: '01',
    beats: [{ key: 'abertura', pt: 'Abertura' }, { key: 'desenvolvimento', pt: 'Desenvolvimento' }, { key: 'valorizacao', pt: 'Valorização' }, { key: 'fechamento', pt: 'Fechamento' }],
    hero: { beat: 'valorizacao', pt: 'o plano que faz o produto parecer caro', minSeconds: 1.8 },
    creative: 'conceito, sensação, abordagem e look (cenário, luz, lente, câmera, ritmo, cor), sempre diferente dos últimos vídeos do produto',
    photography: 'fotos-base com o produto idêntico no cenário, movimentos de câmera aprovados (só Kling 3.0 Pro), luz principal, preenchimento e contorno, composição',
    post: 'cortes secos na batida, uma receita de cor, símbolo no canto, logo no fim',
    sfx: [{ what: 'cada movimento de câmera', kind: 'whoosh' }, { what: 'hero shot', kind: 'realce' }, { what: 'logo', kind: 'sting' }, { what: 'por baixo', kind: 'ambiente' }],
    qcExtra: ['produto idêntico à foto real em todo quadro'],
  },
  comercial: {
    family: 'comercial', brain: '04',
    beats: [{ key: 'gancho', pt: 'Gancho (1–2 s)' }, { key: 'desejo', pt: 'Problema ou desejo' }, { key: 'acao', pt: 'Em ação' }, { key: 'prova', pt: 'Prova' }, { key: 'oferta', pt: 'Oferta (se houver)' }, { key: 'chamada', pt: 'Chamada' }],
    hero: { beat: 'acao', pt: 'o produto ou serviço em ação, real', minSeconds: 1.8 },
    creative: 'uma mensagem só, gancho nos 2 primeiros segundos, oferta e prova reais (nada inventado), chamada clara; legível sem som',
    photography: 'fotos e vídeos reais do cliente; quando gerar, só movimentos de câmera aprovados e luz desenhada como no vídeo do produto',
    post: 'cortes secos no ritmo, texto da oferta e da chamada colocado pelo estúdio (a IA nunca escreve), formatos 9:16 e 1:1, logo no fim',
    sfx: [{ what: 'gancho', kind: 'hit' }, { what: 'cada movimento de câmera', kind: 'whoosh' }, { what: 'texto da oferta entrando', kind: 'ui_swish' }, { what: 'chamada e logo', kind: 'sting' }],
    qcExtra: ['gancho em até 2 s', 'oferta, prazo e números só se o cliente informou', 'entende-se sem som'],
  },
  tour: {
    family: 'tour', brain: '03',
    beats: [{ key: 'chegada', pt: 'Chegada' }, { key: 'percurso', pt: 'Percurso' }, { key: 'destaque', pt: 'Destaque' }, { key: 'saida', pt: 'Saída' }],
    hero: { beat: 'destaque', pt: 'o ambiente-destaque do espaço (a vista, a sala principal)', minSeconds: 2.4 },
    creative: 'a ordem real de quem caminha pelo espaço, o ambiente-destaque e a sensação do lugar; nada de vista aérea que não temos',
    photography: 'fotos reais do espaço; planos do tour (avanço, lateral, detalhe, ambiente) com luz HDR, janela e reflexo legíveis',
    post: 'passagens que respeitam a planta real, cor única, logo no fim',
    sfx: [{ what: 'cada passagem de ambiente', kind: 'ar_lateral' }, { what: 'avanço pelo espaço', kind: 'whoosh' }, { what: 'ambiente-destaque', kind: 'realce' }, { what: 'por baixo (ar do lugar)', kind: 'ambiente' }, { what: 'logo', kind: 'sting' }],
    qcExtra: ['nenhum cômodo inventado ou mudado', 'percurso possível na planta real'],
  },
  apresentacao: {
    family: 'apresentacao', brain: '02',
    beats: [{ key: 'abertura', pt: 'Abertura' }, { key: 'quem', pt: 'Quem somos' }, { key: 'oque', pt: 'O que fazemos' }, { key: 'prova', pt: 'Prova' }, { key: 'chamada', pt: 'Chamada' }],
    hero: { beat: 'prova', pt: 'o resultado ou a prova mais forte da empresa', minSeconds: 2.4 },
    creative: 'a ideia central da empresa, o estilo do catálogo de motion graphics e o roteiro em 5 batidas',
    photography: 'motion graphics: composição, tipografia, animação e grade de cada cena (sem câmera de IA); fotos reais do cliente quando houver',
    post: 'ritmo das animações na batida, transições do estilo, cor da marca, logo no fim',
    sfx: [{ what: 'texto entrando', kind: 'ui_swish' }, { what: 'ícone ou número aparecendo', kind: 'ui_pop' }, { what: 'troca de cena', kind: 'whoosh' }, { what: 'logo', kind: 'sting' }],
    qcExtra: ['nenhum número, cliente ou prêmio inventado', 'texto legível e sem erro'],
  },
}

/** Ficha mínima de um vídeo de qualquer tipo, para conferir antes de produzir. */
export interface FamilyBrief { family: FamilyKey; beats: { key: string; seconds: number }[]; heroBeat: string; heroSeconds: number; sfx: SfxKind[] }

/** O que falta na ficha (lista vazia = os 3 cérebros deixaram tudo pronto). */
export function briefIssues(b: FamilyBrief): string[] {
  const m = STUDIO_FAMILIES[b.family], out: string[] = []
  const keys = b.beats.map(x => x.key)
  m.beats.forEach(x => { if (x.key !== 'oferta' && !keys.includes(x.key)) out.push(`falta a batida "${x.pt}"`) })
  const order = m.beats.map(x => x.key).filter(k => keys.includes(k))
  if (order.join() !== keys.filter(k => order.includes(k)).join()) out.push('as batidas estão fora de ordem')
  if (b.heroBeat !== m.hero.beat) out.push(`o hero precisa estar em "${m.beats.find(x => x.key === m.hero.beat)?.pt}"`)
  if (b.heroSeconds < m.hero.minSeconds) out.push(`hero com ${b.heroSeconds} s (mín. ${m.hero.minSeconds} s)`)
  if (b.family === 'comercial' && (b.beats[0]?.key !== 'gancho' || b.beats[0].seconds > 2)) out.push('o gancho precisa abrir o filme em até 2 s')
  m.sfx.forEach(x => { if (!b.sfx.includes(x.kind)) out.push(`falta o efeito sonoro de "${x.what}"`) })
  if (!b.sfx.includes('sting')) out.push('falta o fechamento sonoro no logo')
  return out
}
