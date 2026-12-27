import { open } from './open.mjs'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
const { browser, page, errors, click } = await open(1920, 1080)
const q = process.argv[2] || 'auto'
const runs = []
try {
  await click('Settings')
  await page.locator('[data-q="' + q + '"]').click()
  await page.locator('#stats').click()
  await click('Done')
  for (let r = 0; r < 5; r++) {
    await click('Job board')
    await page.locator('[data-job="6"]').click()
    await click('Start job')
    await page.locator('#hold').waitFor()
    await page.waitForTimeout(2100)
    const sample = await page.evaluate(async () => {
      const c = document.querySelector('#world'),
        gl = c.getContext('webgl2')
      const send = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }))
      const gpu = gl.getExtension('WEBGL_debug_renderer_info')
      const times = []
      await new Promise((resolve) => {
        function frame(t) {
          if (!times.length) for (const k of ['KeyW', 'Space']) send('keydown', k)
          times.push(t)
          if (t - times[0] < 4000) requestAnimationFrame(frame)
          else resolve()
        }
        requestAnimationFrame(frame)
      })
      for (const k of ['KeyW', 'Space']) send('keyup', k)
      const d = times.slice(1).map((t, i) => t - times[i])
      const sorted = [...d].sort((a, b) => a - b)
      const pct = (p) => +sorted[Math.ceil(p * sorted.length) - 1].toFixed(2)
      return {
        gpu: gpu && gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL),
        pixels: [c.width, c.height],
        scene: document.querySelector('#location').textContent,
        stats: document.querySelector('#fps').textContent,
        fps: +((d.length * 1000) / (times.at(-1) - times[0])).toFixed(2),
        p95: pct(0.95),
        p99: pct(0.99),
        worst: pct(1),
        over25: d.filter((x) => x > 25).length,
        intervals: d.map((x) => +x.toFixed(2)),
      }
    })
    const { intervals, ...result } = sample
    runs.push(sample)
    console.log(result)
    await click('Pause')
    await click('Main menu')
  }
  assert.deepEqual(errors, [])
  await writeFile(
    '.checks/frames-' + q + '.json',
    JSON.stringify({ quality: q, chromium: browser.version(), runs }),
  )
} finally {
  await browser.close()
}
