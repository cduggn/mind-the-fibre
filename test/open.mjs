import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
export const url = process.env.URL || 'http://127.0.0.1:8247/'
export async function open(w = 1440, h = 900, touch = false) {
  await mkdir('.checks', { recursive: true })
  const browser = await chromium.launch({
    channel: process.env.CHROME ? 'chrome' : undefined,
    args: process.env.NO_WEBGL
      ? ['--disable-webgl']
      : process.env.CHROME
        ? []
        : ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
  })
  const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: touch })
  const errors = []
  page.setDefaultTimeout(process.env.URL ? 20000 : 7500)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const click = (label) => page.getByRole('button', { name: label, exact: true }).click()
  const shot = (name) => page.screenshot({ path: '.checks/' + name + '.png' })
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  return { browser, page, errors, click, shot }
}
