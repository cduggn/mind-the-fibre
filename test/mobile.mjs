import { open } from './open.mjs'
const { browser, page, click, shot, errors } = await open(390, 844, true)
try {
  await click('Job board')
  await click('Start job')
  await page.locator('#use').waitFor()
  const c = await page.context().newCDPSession(page)
  const b = await page.locator('#use').boundingBox()
  await c.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: b.x + 25, y: b.y + 22 }],
  })
  await page.waitForFunction(() => document.querySelector('#location').textContent.includes('1/6'))
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await shot('phonecab')
  if (errors.length) throw Error(errors.join())
} finally {
  await browser.close()
}
