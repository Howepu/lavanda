import { test, expect } from '@playwright/test'
import { LoginPage } from '../../pages/login.page'

test.describe('ERP smoke scenarios', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.loginAsAdminFromPreset()
    await loginPage.expectLoginSuccess()
  })

  test('pos page loads', async ({ page }) => {
    await page.goto('/pos')
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 15000 })
  })

  test('bouquet builder page loads', async ({ page }) => {
    await page.goto('/bouquet-builder')
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 15000 })
  })

  test('procurement page loads', async ({ page }) => {
    await page.goto('/procurement')
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 15000 })
  })

  test('freshness page loads', async ({ page }) => {
    await page.goto('/freshness')
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 15000 })
  })
})
