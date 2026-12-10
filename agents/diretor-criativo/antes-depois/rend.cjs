const { chromium } = require('playwright')
const [,, from, to, step, outDir] = process.argv
;(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } })
  await p.goto('file://' + process.cwd() + '/overlay.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800)
  const fps = 24, N = Math.round(Number(to) * fps)
  for (let i = Math.round(Number(from) * fps); i < N; i += Number(step)) { await p.evaluate(t => window.render(t), i / fps); await p.screenshot({ path: `${outDir}/f${String(i).padStart(4, '0')}.png`, omitBackground: true }) }
  await b.close() })()
