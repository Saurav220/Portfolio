import { test, expect } from '@playwright/test'

test('a reload displays the latest count without adding a visit', async ({ page }) => {
  const calls = []
  await page.route('https://countapi.mileshilliard.com/api/v1/**', route => {
    calls.push(new URL(route.request().url()).pathname)
    return route.fulfill({ json: { key: 'test', value: 1234 } })
  })
  await page.goto('/')
  await expect(page.getByText('1,234 visits')).toBeVisible()
  await page.reload()
  await expect(page.getByText('1,234 visits')).toBeVisible()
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
