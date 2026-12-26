import { readFile } from 'node:fs/promises'
import { test, expect } from '@playwright/test'

test('a reload displays the latest count without adding a visit', async ({ page }) => {
  const calls = []
  await page.route('https://countapi.mileshilliard.com/api/v1/**', route => {
    calls.push(new URL(route.request().url()).pathname)
    return route.fulfill({ json: { key: 'test', value: 1234 } })
  })
  await page.goto('/')
  await expect(page.getByText('Visitors 1,234')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Visitors 1,234')).toBeVisible()
  expect(calls).toEqual(['/api/v1/hit/test', '/api/v1/get/test'])
})

test('mobile visitors can print the résumé even when counting fails', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.route('https://countapi.mileshilliard.com/**', route => route.fulfill({ status: 503 }))
  await page.addInitScript(() => { window.print = () => { document.title = 'Printing' } })
  await page.goto('/#experience')
  await page.getByRole('button', {name: 'Print / Save PDF'}).click({timeout: 3000})
  await expect(page).toHaveTitle('Printing')
  await page.emulateMedia({ media: 'print' })
  for (const text of ['spratihast9@gmail.com', 'Software Engineer', 'ConsultAdd', 'KIET Group', 'PostgreSQL']) {
    await expect(page.locator('#experience').getByText(text).first()).toBeVisible()
  }
  await expect(page.locator('#contact')).toBeHidden()
  await page.pdf({ path: 'test-results/resume.pdf', preferCSSPageSize: true })
})

test('the hero downloads the replaceable PDF and the header switches themes', async ({ page }) => {
  await page.route('https://countapi.mileshilliard.com/**', route => route.fulfill({ json: {value: 21} }))
  await page.goto('/')
  await expect(page.locator('header')).toContainText('Visitors 21')
  await page.getByRole('button', {name: 'Switch to dark theme'}).click()
  await expect(page.getByRole('button', {name: 'Switch to light theme'})).toBeVisible()
  const download = page.waitForEvent('download')
  await page.locator('#hero').getByRole('link', {name: 'Download Resume'}).click()
  const file = await download
  expect(await readFile(await file.path())).toEqual(await readFile('public/resume.pdf'))
  await expect(page.locator('#experience').getByRole('link', {name: 'Download Resume'})).toHaveAttribute('href', '/resume.pdf')
})
