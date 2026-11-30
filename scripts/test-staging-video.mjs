import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-staging-video.mjs
// Vídeo "vazio → mobiliado" (dono, 30/11): só de foto mobiliada APROVADA, primeiro quadro = foto real, último = mobiliada.
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
const src = readFileSync('supabase/functions/virtual-staging/index.ts', 'utf8')
const video = src.slice(src.indexOf("body.action === 'video'"), src.indexOf("body.action === 'video_status'"))
assert.match(video, /arch_check\?\.ok !== true/); ok('só sai de foto que passou na conferência de arquitetura')
assert.match(video, /submitClip\(headers, cfg\.video_prompt \?\? DEFAULT_VIDEO_PROMPT, row\.source_url, row\.result_url/); ok('primeiro quadro = foto real, último = foto mobiliada aprovada')
assert.match(video, /fitsCap/); ok('respeita o teto de gasto do cliente')
assert.match(video, /isVideoPaused/); ok('não tenta com o Higgsfield sem saldo')
assert.match(video, /video_status === 'processing' \|\| row\.video_status === 'completed'/); ok('não gera duas vezes o mesmo vídeo')
assert.match(src, /Static locked-off camera/); assert.match(src, /Do not add, remove or move any architectural element/); ok('instrução padrão: câmera parada, nada de arquitetura nova')
const vs = src.slice(src.indexOf("body.action === 'video_status'"), src.indexOf("body.action === 'result'"))
assert.match(vs, /storage\.from\(VIDEO_BUCKET\)\.upload/); ok('o mp4 fica no nosso Storage (o link do fornecedor expira)')
assert.match(readFileSync('supabase/functions/_shared/spendCap.ts', 'utf8'), /video_cost_usd/); ok('o custo do vídeo entra no gasto do mês')
console.log(`\n${n} ok`)
