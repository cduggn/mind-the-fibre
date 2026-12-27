import { open } from './open.mjs'
import assert from 'node:assert/strict'
const { browser, page, click, shot, errors } = await open(1160, 708)
const wait = (sel) => page.locator(sel).waitFor({ timeout: 11000 })
const press = (key) => page.keyboard.press(key)
const view = async () => {
  await wait('#drive:visible #task:not(:empty)')
  return page.evaluate(() => (document.querySelector('#world').getContext('2d') ? 'plan' : '3d'))
}
async function playable() {
  assert.equal(await view(), 'plan')
  await page.waitForFunction(() => {
    const c = document.querySelector('#world'),
      ctx = c.getContext('2d')
    const pixels = ctx.getImageData(c.width / 2 - 100, c.height / 2 - 100, 200, 200).data
    return new Set(pixels.filter((_, i) => i % 4 === 0)).size > 18
  })
}
try {
  await click('Job board')
  await click('Start job')
  if (!process.env.NO_WEBGL) {
    assert.equal(await view(), '3d')
    await page.keyboard.down('Space')
    await page.waitForFunction(() => document.querySelector('#location').textContent.includes('1/6'))
    await page.keyboard.up('Space')
    await page.evaluate(() =>
      document.querySelector('#world').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
    )
    await page.waitForFunction(() => !!document.querySelector('#world').getContext('2d'), null, {
      timeout: 8000,
    })
    assert.match(await page.locator('#location').textContent(), /1\/6/)
  }
  await playable()
  await page.keyboard.down('x')
  await page.keyboard.down('Space')
  await page.waitForFunction(() => document.querySelector('#location').textContent.includes('2/6'))
  await page.keyboard.up('Space')
  await page.keyboard.up('x')
  await shot('lite-job')
  await press('e')
  await wait('#moss')
  await page.mouse.click(703, 393)
  await press('h')
  await click('Vehicles')
  await page.locator('[data-vehicle=pickup]').click()
  await wait('#speed')
  await press('Escape')
  await click('Main menu')
  if (!process.env.NO_WEBGL) await page.route('**/world.js*', (r) => r.abort())
  await page.reload()
  await click('Atlantic coast')
  await playable()
  await wait('#moss')
  await shot('lite-coast')
  if (!process.env.NO_WEBGL) assert.ok(errors.some((m) => m.includes('ERR_FAILED')))
  assert.deepEqual(
    errors.filter((m) => !m.includes('net::ERR_FAILED')),
    [],
  )
  console.log('Overhead view, job progress, walking, vehicle change and coastal restart passed')
} catch (err) {
  console.log((await page.locator('body').innerText()).slice(-350))
  throw err
} finally {
  await browser.close()
}
