import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-motion-production.mjs
// Linha de produção do vídeo (dono, 07/12): passos, pedidos ao Higgsfield, créditos e teto de refação.
import { deliverySource, FINAL_TOOLS, resultUrlOk, creditsOf, isProdStep, MAX_RETRIES, nextStep, PILOT_CREDITS, PROD_STEPS, scenesOverRetry, STEP_INFO, stepAllowed, validateJob } from '../supabase/functions/_shared/motionProduction.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

assert.equal(readFileSync('src/lib/motionProduction.ts', 'utf8'), readFileSync('supabase/functions/_shared/motionProduction.ts', 'utf8')); ok('cópia da tela idêntica à regra do servidor')
const mig = readFileSync('supabase/migrations/20261208120000_linha_producao.sql', 'utf8')
for (const s of PROD_STEPS) assert.ok(mig.includes(`'${s}'`), s)
ok('o banco aceita exatamente os passos da regra')
assert.deepEqual(PROD_STEPS, ['storyboard', 'storyboard_review', 'production', 'quality', 'final_review']); ok('ordem: storyboard → aprovar → produção → qualidade → aprovação final')
assert.deepEqual(PROD_STEPS.filter(s => STEP_INFO[s].owner), ['storyboard_review', 'final_review']); ok('o dono só aprova em 2 pontos (MOTION §5)')
assert.equal(nextStep(null), 'storyboard'); assert.equal(nextStep('quality'), 'final_review'); assert.equal(nextStep('final_review'), null); ok('avançar segue a ordem e para no fim')
assert.ok(stepAllowed('paid') && stepAllowed('in_production') && !stepAllowed('briefing_done') && !stepAllowed('delivered') && !stepAllowed('cancelled')); ok('só pedido pago ou em produção tem linha de produção')
assert.ok(isProdStep('quality') && !isProdStep('x') && !isProdStep(null)); ok('passo desconhecido é recusado')

const good = validateJob({ step: 'production', tool: 'video', scene: 'Cena 2', ref: 'job_abc', credits: '35', url: 'https://higgsfield.ai/x' })
assert.ok(good.data); assert.equal(good.data.credits, 35); assert.equal(good.data.status, 'running'); ok('pedido válido: créditos como número, começa "rodando"')
assert.equal(validateJob({ step: 'production', tool: 'video', credits: '0,75' }).data.credits, 0.75); ok('aceita vírgula (0,75 crédito da imagem)')
assert.ok(validateJob({ step: 'production', tool: 'video', url: 'http://x' }).errors.url); ok('link só https')
assert.ok(validateJob({ step: 'production', tool: 'video', credits: 5000 }).errors.credits); assert.ok(validateJob({ step: 'production', tool: 'video', credits: -1 }).errors.credits); ok('créditos de 0 a 1000')
assert.ok(validateJob({ step: 'nada', tool: 'robo' }).errors.step); assert.ok(validateJob({ step: 'nada', tool: 'robo' }).errors.tool); ok('passo e ferramenta obrigatórios')
const part = validateJob({ status: 'ok' }, true); assert.deepEqual(part.data, { status: 'ok' }); ok('mudança parcial: só o que veio')
assert.ok(validateJob({ status: 'pronto' }, true).errors.status); ok('situação desconhecida é recusada')
assert.equal(validateJob({ step: 'quality', tool: 'claude', note: 'x'.repeat(900) }).data.note.length, 500); ok('nota cortada em 500')

assert.equal(creditsOf([{ step: 'production', scene: 'a', credits: 35, status: 'failed' }, { step: 'production', scene: 'a', credits: 35, status: 'ok' }, { step: 'production', scene: null, credits: 0.75, status: 'ok' }]), 70.75); ok('crédito gasto conta, mesmo quando falhou')
const tries = (k) => Array.from({ length: k }, () => ({ step: 'production', scene: 'Cena 1', credits: 35, status: 'redo' }))
assert.deepEqual(scenesOverRetry(tries(1 + MAX_RETRIES)), []); assert.deepEqual(scenesOverRetry(tries(2 + MAX_RETRIES)), ['Cena 1']); ok('mais de 2 refações na mesma cena → vai para o dono')
assert.equal(PILOT_CREDITS, 250); ok('verba do piloto: 250 créditos (dono, 07/12)')
assert.ok(resultUrlOk('https://cdn.higgsfield.ai/x/final.mp4') && resultUrlOk('https://d1.cloudfront.net/a.mp4') && resultUrlOk('https://higgsfield.ai/v.mp4')); ok('aceita links do Higgsfield')
for (const bad of ['http://cdn.higgsfield.ai/a.mp4', 'https://evil.com/a.mp4', 'https://higgsfield.ai.evil.com/a.mp4', 'https://evilhiggsfield.ai/a.mp4', 'https://user:p@cdn.higgsfield.ai/a', 'https://cdn.higgsfield.ai:8443/a', 'https://169.254.169.254/latest', 'nada', null]) assert.ok(!resultUrlOk(bad), String(bad))
ok('recusa http, outros sites, imitação de domínio, porta e endereço interno')
assert.ok(FINAL_TOOLS.includes('higgsedit') && !FINAL_TOOLS.includes('image') && !FINAL_TOOLS.includes('claude')); ok('só montagem/vídeo viram vídeo final')
assert.equal(deliverySource({ video_path: 'a/1.mp4' }, []), 'file'); ok('entrega pelo arquivo no cofre')
assert.equal(deliverySource({}, [{ tool: 'higgsedit', url: 'https://cdn.higgsfield.ai/f.mp4', is_final: true }]), 'job'); ok('entrega pelo vídeo final marcado pelo agente (copia e entrega num clique)')
assert.equal(deliverySource({}, [{ tool: 'higgsedit', url: 'https://cdn.higgsfield.ai/f.mp4', is_final: false }]), null); assert.equal(deliverySource({}, [{ tool: 'image', url: 'https://cdn.higgsfield.ai/f.png', is_final: true }]), null); assert.equal(deliverySource({}, [{ tool: 'video', url: 'https://evil.com/f.mp4', is_final: true }]), null); ok('sem vídeo final válido não dá para entregar')
const migFinal = readFileSync('supabase/migrations/20261208180000_job_final.sql', 'utf8'); assert.ok(migFinal.includes('where is_final')); ok('um único vídeo final por pedido (banco)')
console.log(`\n${n} ok`)
