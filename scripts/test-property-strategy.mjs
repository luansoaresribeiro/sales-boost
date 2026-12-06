import assert from 'node:assert/strict'
// Roda: node --experimental-strip-types scripts/test-property-strategy.mjs
// Estratégia por imóvel (PR 1, dono 02/12): fatos com origem, o que falta, peças sugeridas, assinatura estável e trava
// de número/afirmação sem fonte. Casos com o cadastro real da A3 e da Teste Zero.
import { collectFacts, cleanEdit, factsOnlyText, fieldDefsFrom, inputSig, missingInfo, parseStrategy, publicFields, safeText, strategyCfgFrom, strategyIssues, strategyPrompt, suggestPieces } from '../supabase/functions/_shared/propertyStrategy.ts'
import { itemAnglesCfgFrom, pickAngle } from '../supabase/functions/_shared/itemMemory.ts'
import { itemMarks, strengthsCfgFrom } from '../supabase/functions/_shared/strengths.ts'
import { claimCtx, itemFacts } from '../supabase/functions/_shared/claimLock.ts'
import { allowedValues } from '../supabase/functions/_shared/numberGuard.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

const config = {
  catalog_fields: {
    required: [{ key: 'tipo', type: 'text', label: { pt: 'Tipo', en: 'Type' } }, { key: 'bairro', type: 'text', label: { pt: 'Bairro' } }, { key: 'preco', type: 'number', label: { pt: 'Preço' } }, { key: 'quartos', type: 'number', label: { pt: 'Quartos' } }, { key: 'm2', type: 'number', label: { pt: 'Área (m²)' } }],
    optional: [{ key: 'descricao', type: 'text', label: { pt: 'Descrição' } }, { key: 'endereco', type: 'text', private: true, label: { pt: 'Endereço' } }, { key: 'vista', type: 'text', label: { pt: 'Vista' } }, { key: 'perto_de', type: 'text', label: { pt: 'Perto de' } }, { key: 'detalhe_que_ninguem_percebe', type: 'text', label: { pt: 'Um detalhe' } }, { key: 'video_tour', type: 'url', label: { pt: 'Vídeo' } }, { key: 'pontos_imovel', type: 'multi_select', label: { pt: 'Pontos fortes: imóvel' } }, { key: 'pontos_localizacao', type: 'multi_select', label: { pt: 'Pontos fortes: localização' } }, { key: 'pontos_para_quem', type: 'multi_select', label: { pt: 'Para quem' } }],
  },
  strengths: { fields: ['pontos_imovel', 'pontos_localizacao'], rooms: { 'Vista da cidade': ['vista'] } },
  content_rules: {
    item_audience_field: 'pontos_para_quem',
    item_angles: [
      { key: 'vista', label: 'Vista', prompt: 'mostre a vista.', marks: ['Vista para o mar', 'Vista da cidade'], fields: ['vista'] },
      { key: 'localizacao', label: 'Localização', prompt: 'mostre o endereço.', marks: ['Perto da praia', 'Perto do metrô'], fields: ['perto_de'] },
      { key: 'espaco', label: 'Espaço e planta', prompt: 'mostre o espaço.', marks: ['Vaga de garagem'], fields: ['m2', 'quartos'] },
    ],
  },
  property_strategy: { required: ['tipo', 'bairro', 'preco', 'quartos', 'm2'], pieces: { vista: ['creative', 'tour'], localizacao: ['carousel', 'creative'], espaco: ['tour', 'staging', 'creative'], nada: ['bogus'] }, default_pieces: ['creative'], tour_min_photos: 4, hidden_fields: ['descricao'] },
}
const cfg = strategyCfgFrom(config)
const defs = fieldDefsFrom(config, 'pt')
const angles = itemAnglesCfgFrom(config)
const sCfg = strengthsCfgFrom(config)

// Cadastro real A3 (aluguel em Ipanema)
const a3 = { m2: 170, iptu: 852.4, tipo: 'Apartamento', preco: 18000, vagas: 2, bairro: 'Ipanema', quartos: 3, endereco: 'Rua Prudente de morais 504', perto_de: 'Praia', descricao: 'Ipanema - Apartamento 1 por andar…', condominio: 2500, pontos_imovel: ['Vista da cidade', 'Vaga de garagem', 'Aceita pet'], pontos_para_quem: ['Morar', 'Investir / alugar'], venda_ou_aluguel: 'Aluguel', pontos_localizacao: ['Perto da praia', 'Perto do metrô'], detalhe_que_ninguem_percebe: 'prédio recuado' }

assert.ok(cfg && cfg.pieces.vista && !cfg.pieces.nada); ok('ficha: peça desconhecida é descartada')
assert.equal(strategyCfgFrom({}), null); ok('sem ficha: sem estratégia configurada')

const pub = publicFields(a3, defs)
assert.equal(pub.endereco, undefined); assert.equal(pub.bairro, 'Ipanema'); ok('endereço (privado na ficha) nunca entra')

const marks = itemMarks(pub, sCfg)
const facts = collectFacts(pub, defs, marks, [{ id: 's1', title: 'Metrô abre nova estação', source_url: 'https://exemplo.com/n', source_name: 'Jornal' }, { id: 's2', title: 'Sem link', source_url: null, source_name: null }], cfg)
assert.ok(facts.some(f => f.origin === 'campo:preco' && f.text === '18000')); ok('preço vira fato com origem campo:preco')
assert.ok(facts.some(f => f.origin === 'marca:Perto do metrô')); ok('marca do corretor vira fato com origem marca:')
assert.ok(facts.some(f => f.origin === 'sinal:https://exemplo.com/n')); assert.ok(!facts.some(f => f.text === 'Sem link')); ok('sinal só com link de fonte')
assert.ok(!facts.some(f => f.origin === 'campo:descricao' || f.origin === 'campo:endereco' || f.origin === 'campo:pontos_imovel')); ok('descrição, privado e listas de marca não duplicam como campo')

assert.deepEqual(missingInfo(cfg, pub, defs, marks, 'pt'), []); ok('A3 completo: nada falta')
const tespon = { tipo: 'Casa', preco: 4200000, bairro: 'Barra da Tijuca', quartos: 5, venda_ou_aluguel: 'Venda' }
const miss = missingInfo(cfg, tespon, defs, itemMarks(tespon, sCfg), 'pt')
assert.deepEqual(miss.map(m => m.field), ['m2', '_marcas']); assert.equal(miss[0].label, 'Área (m²)'); ok('Tespon: pede m² e pontos fortes (em vez de inventar)')

const pick = pickAngle(angles, '', pub, marks, [])
assert.equal(pick.angle.key, 'vista'); ok('ângulo escolhido em código (ordem da ficha, marca "Vista da cidade")')
assert.deepEqual(suggestPieces('vista', cfg, 10), ['creative', 'tour']); ok('peças pelo ângulo')
assert.deepEqual(suggestPieces('vista', cfg, 2), ['creative']); ok('tour só com fotos suficientes')
assert.deepEqual(suggestPieces('espaco', cfg, 0), ['creative']); ok('mobiliado só com foto')
assert.deepEqual(suggestPieces(null, cfg, 9), ['creative']); ok('sem ângulo: peças padrão')

const base = { fields: pub, marks, photoUrls: ['https://x/1.jpg', 'https://x/2.jpg'], signalIds: ['s1'], angle: 'vista', lang: 'pt' }
const sig = inputSig(base)
assert.equal(sig, inputSig({ ...base, fields: Object.fromEntries(Object.entries(pub).reverse()), marks: [...marks].reverse() })); ok('mesma entrada (outra ordem) = mesma assinatura → sem IA nova')
assert.notEqual(sig, inputSig({ ...base, fields: { ...pub, preco: 17000 } })); ok('mudou o preço → assinatura nova')
assert.notEqual(sig, inputSig({ ...base, marks: [...marks, 'Andar alto'] })); ok('mudou marca → assinatura nova')
assert.notEqual(sig, inputSig({ ...base, photoUrls: ['https://x/1.jpg'] })); ok('mudou foto → assinatura nova')
assert.notEqual(sig, inputSig({ ...base, signalIds: [] })); ok('mudou sinal → assinatura nova')

// Trava: só número/afirmação dos fatos
const f = itemFacts('Apartamento Ipanema', pub, { price: 'preco', bedrooms: 'quartos', location: 'bairro', money: ['condominio', 'iptu'] })
const ctx = claimCtx('pt', [...f.texts, ...facts.map(x => x.text)], f.nums, ['luxo', 'mais valorizado'], { places: f.places })
ctx.factNums = allowedValues([...f.texts])
assert.deepEqual(strategyIssues({ why: 'A vista da cidade e os 3 quartos em 170 m² mostram o espaço.', hook: 'Ipanema, perto da praia e do metrô.' }, ctx), []); ok('texto com fatos do cadastro passa')
assert.ok(strategyIssues({ why: 'São 4 quartos em 200 m².', hook: 'Ipanema.' }, ctx).length > 0); ok('número fora do cadastro é barrado')
assert.ok(strategyIssues({ why: 'Imóvel de luxo.', hook: 'O bairro mais valorizado.' }, ctx).length > 0); ok('superlativo de mercado sem fonte é barrado')
const safe = safeText({ why: 'São 4 quartos em 200 m².', hook: 'Ipanema.' }, ctx, factsOnlyText(pick.angle, marks, 'Apartamento Ipanema', 'pt'))
assert.ok(!/200|4 quartos/.test(safe.why)); assert.ok(safe.why.length > 0); ok('persistiu: corta a frase; sobra só fato')

assert.deepEqual(parseStrategy('```json\n{"why":"a","hook":"b"}\n```'), { why: 'a', hook: 'b' }); ok('lê JSON com cerca')
assert.equal(parseStrategy('{"why":""}'), null); ok('JSON incompleto = inválido')
const p = strategyPrompt({ lang: 'pt', business: 'A3', itemTitle: 'Apartamento Ipanema', angle: pick.angle, audience: ['Morar'], facts })
assert.ok(p.includes('Preço: 18000') && !p.includes('Prudente')); ok('pedido à IA leva fatos com rótulo e nunca o endereço')
assert.ok(strategyPrompt({ lang: 'en', business: 'X', itemTitle: 'House', angle: null, audience: [], facts: [] }).startsWith('You plan')); ok('pedido em inglês para os EUA')

const fo = factsOnlyText(pick.angle, marks, 'Apartamento Ipanema', 'pt')
assert.ok(fo.why.includes('Vista') && fo.hook.includes('Vista da cidade')); ok('sem IA: texto só com fatos')

assert.deepEqual(cleanEdit({ angle: 'localizacao', why: ' Perto do metrô. ', bogus: 1 }, ['vista', 'localizacao']), { angle: 'localizacao', why: 'Perto do metrô.' }); ok('correção: só ângulo da ficha e textos curtos')
assert.equal(cleanEdit({ angle: 'inventado' }, ['vista']), null); ok('correção inválida = nada gravado')

console.log(`\n${n} ok`)
