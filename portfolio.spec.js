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

test('mobile visitors can download and print the résumé even when counting fails', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.route('https://countapi.mileshilliard.com/**', route => route.fulfill({ status: 503 }))
  await page.goto('/#experience')
  await expect(page.getByRole('button', { name: 'Print / Save PDF' })).toHaveCount(0)
  const download = page.waitForEvent('download')
  await page.locator('#experience').getByRole('link', { name: 'Download Resume' }).click()
  const file = await download
  expect(await readFile(await file.path())).toEqual(await readFile('public/resume.pdf'))
  await page.emulateMedia({ media: 'print' })
  for (const text of ['spratihast9@gmail.com', 'Software Engineer', 'ConsultAdd', 'KIET Group', 'PostgreSQL']) {
    await expect(page.locator('#experience').getByText(text).first()).toBeVisible()
  }
  await expect(page.locator('#contact')).toBeHidden()
  await page.pdf({ path: 'test-results/resume.pdf', preferCSSPageSize: true })
})

test('the hero opens the PDF in a new tab and the header switches themes', async ({ page }) => {
  await page.route('https://countapi.mileshilliard.com/**', route => route.fulfill({ json: {value: 21} }))
  await page.goto('/')
  await expect(page.locator('header')).toContainText('Visitors 21')
  await page.getByRole('button', {name: 'Switch to dark theme'}).click()
  await expect(page.getByRole('button', {name: 'Switch to light theme'})).toBeVisible()
  const resume = page.locator('#hero').getByRole('link', { name: /Resume/ })
  await expect(resume).toHaveAttribute('target', '_blank')
  const opened = page.waitForEvent('popup')
  await resume.click()
  await expect(await opened).toHaveURL(/\/resume\.pdf$/)
  await expect(page).toHaveURL('/')
})
