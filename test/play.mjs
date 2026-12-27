import { open } from './open.mjs'
import assert from 'node:assert/strict'
const { browser, page, click, shot, errors } = await open(960, 590)
const press = (key) => page.keyboard.press(key)
const wait = (sel) => page.locator(sel).waitFor()
const progress = () => page.evaluate(() => JSON.parse(localStorage.getItem('rays-plant-hire-1')))
try {
  await click('Settings')
  await page.locator('[data-q=eco]').click()
  await click('Done')
  // Fast clock for functional tests only. Every frame still executes the fixed simulation steps.
  await page.evaluate(() => {
    let sim = performance.now()
    const frame = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (cb) => frame(() => cb((sim += 135)))
  })
  await click('Free roam')
  await wait('#world')
  await press('e')
  await page.getByText('On foot', { exact: true }).first().waitFor()
  await press('e')
  await press('Tab')
  await page.locator('[data-vehicle=pickup]').click()
  await press('b')
  await page.getByText('Digger secured', { exact: true }).waitFor()
  await press('v')
  await shot('loaded')
  await press('b')
  await press('m')
  await click('View Dublin')
  await click('Back to cab')
  await press('Escape')
  await click('Main menu')
  await click('Fly from Knock')
  await wait('#world')
  await page.keyboard.down('w')
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('Survey'))
  await page.keyboard.up('w')
  await press('Space')
  assert.equal((await progress()).seen.length, 1)
  await press('v')
  await shot('survey')
  await press('l')
  await page.waitForFunction(() => document.querySelector('#msg').textContent.includes('Back at Knock'))
  await press('Escape')
  await click('Main menu')
  for (const j of [6, 0, 9, 1, 2, 3, 4, 5, 7, 8]) {
    await click('Job board')
    await page.locator('[data-job="' + j + '"]').click()
    await click('Start job')
    await wait('#world')
    await page.keyboard.down('x')
    await page.keyboard.down('Space')
    if (j === 6) {
      await wait('#hold')
      await wait('#drive.cinema')
      await page.waitForFunction(
        () =>
          new Promise((r) => {
            let n = 0
            function step() {
              if (++n === 52) r(true)
              else requestAnimationFrame(step)
            }
            step()
          }),
      )
      await shot('runway')
    }
    await page.getByText('Job complete', { exact: true }).waitFor({ timeout: 30000 })
    await page.keyboard.up('Space')
    await page.keyboard.up('x')
    console.log('Job', j + 1, 'paid', (await progress()).cash)
    if (j === 6) {
      await click('Walk the finished site')
      await wait('#moss')
      assert.equal(await page.locator('#hold').isVisible(), false)
      await press('Escape')
    }
    await click('Main menu')
  }
  await click('My fleet')
  await page.locator('[data-buy="0"]').click()
  await page.locator('#purchase').click()
  await page.reload()
  const s = await progress()
  assert.equal(s.dig, 1)
  assert.equal(Object.keys(s.best).length, 10)
  assert.deepEqual(errors, [])
  console.log('Passed. All ten jobs, restart persistence, flight, vehicle switch and haulage.')
} catch (e) {
  await shot('fail')
  console.error(
    await page
      .locator('body')
      .innerText()
      .then((x) => x.slice(-500)),
  )
  throw e
} finally {
  await browser.close()
}
