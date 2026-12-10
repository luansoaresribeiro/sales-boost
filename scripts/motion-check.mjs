// Checagem de movimento de câmera das tomadas (dono, 10/12 (11): "A gente precisa garantir, controlar o resultado").
// Roda: node scripts/motion-check.mjs <tomada.mp4> [parado|movimento] ...  — precisa do ffmpeg. Sem gasto.
// Mede o quanto a imagem muda: entre o começo e o fim (deslocamento total) e entre pedaços de 0,5 s (constância).
// Reprova: "movimento" que quase não saiu do lugar; salto (um pedaço muito maior que os outros); "parado" que se mexe.
import { execFileSync } from 'node:child_process'

// Calibrado em 10/12 com as 20 tomadas dos 3 filmes da bancada: as dos filmes 1 e 2 (aprovadas pelo dono) passam; as
// do filme 3 que o dono achou "horrorosas" (MiniMax e movimento "decidido") caem por parada, lenta demais ou aos trancos.
export const MOTION_RULES = { minTotal: 0.12, minMean: 0.07, maxStill: 0.06, maxJump: 1.45 }

function ssim(file, a, b) {
  const r = execFileSync('sh', ['-c', `ffmpeg -nostdin -ss ${a} -i "${file}" -ss ${b} -i "${file}" -frames:v 1 -lavfi "[0][1]scale2ref[x][y];[x][y]ssim" -f null - 2>&1 | grep -o 'All:[0-9.]*' | tail -1`]).toString()
  const m = r.match(/All:([\d.]+)/); return m ? 1 - Number(m[1]) : NaN
}
export function duration(file) {
  return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString())
}

/** Mede uma tomada. kind: 'movimento' (padrão) ou 'parado'. */
export function measure(file, kind = 'movimento') {
  const d = duration(file), end = Math.max(0.5, d - 0.2)
  const total = ssim(file, 0.1, end)
  const steps = []
  for (let t = 0.1; t + 0.5 <= end + 1e-6; t += 0.5) steps.push(ssim(file, t, t + 0.5))
  const mean = steps.reduce((s, x) => s + x, 0) / steps.length
  const jump = Math.max(...steps) / Math.max(mean, 1e-3)
  const issues = []
  if (kind === 'movimento' && total < MOTION_RULES.minTotal) issues.push(`quase parada (mudou ${total.toFixed(2)}, mín. ${MOTION_RULES.minTotal})`)
  if (kind === 'parado' && total > MOTION_RULES.maxStill) issues.push(`devia ficar parada e se mexeu (${total.toFixed(2)})`)
  if (kind === 'movimento' && total >= MOTION_RULES.minTotal && mean < MOTION_RULES.minMean) issues.push(`lenta demais, quase flutuando (média ${mean.toFixed(3)}, mín. ${MOTION_RULES.minMean})`)
  if (kind === 'movimento' && jump > MOTION_RULES.maxJump) issues.push(`aos trancos (pedaço ${jump.toFixed(1)}× a média)`)
  return { file, kind, total: +total.toFixed(3), mean: +mean.toFixed(3), jump: +jump.toFixed(2), ok: !issues.length, issues }
}

if (process.argv[1]?.endsWith('motion-check.mjs')) {
  const args = process.argv.slice(2)
  for (let i = 0; i < args.length; i++) {
    const f = args[i]; const kind = ['parado', 'movimento'].includes(args[i + 1]) ? args[++i] : 'movimento'
    const r = measure(f, kind)
    console.log(`${r.ok ? 'ok  ' : 'RUIM'} ${f.split('/').pop()} [${kind}] mudou ${r.total} · média ${r.mean} · salto ${r.jump}× ${r.issues.join('; ')}`)
  }
}
