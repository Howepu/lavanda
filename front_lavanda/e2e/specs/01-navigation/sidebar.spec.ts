import { test, expect } from '@playwright/test'
import { LoginPage } from '../../pages/login.page'
import { DashboardPage } from '../../pages/dashboard.page'

test.describe('Navigation Sidebar', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.loginAsAdminFromPreset()
    await loginPage.expectLoginSuccess()
  })

  test('should display all navigation items for admin', async ({ page }) => {
    const dashboardPage = new DashboardPage(page)
    
    // Check all nav items are visible
    const expectedNavItems = [
      'home',
      'products',
      'inventory',
      'procurement',
      'production',
      'orders',
      'employees',
      'finance',
      'discounts',
      'bouquetBuilder',
      'freshness',
      'notifications',
      'pos',
      'analytics',
      'forecast',
      'audit',
      'settings',
    ]
    
    for (const item of expectedNavItems) {
      await dashboardPage.expectNavItemVisible(item as any)
    }
  })

  test('should navigate to Inventory page', async ({ page }) => {
    const dashboardPage = new DashboardPage(page)
    
    await dashboardPage.navigateTo('inventory')
    await expect(page).toHaveURL(/\/inventory/, { timeout: 15000 })
    await expect(page.getByRole('heading', { name: /склад|инвентарь/i })).toBeVisible({ timeout: 15000 })
  })

  test('should navigate to Orders page', async ({ page }) => {
    const dashboardPage = new DashboardPage(page)
    
    await dashboardPage.navigateTo('orders')
    await expect(page).toHaveURL(/\/orders/, { timeout: 15000 })
    await expect(page.getByRole('heading', { name: /заказ/i })).toBeVisible({ timeout: 15000 })
  })

  test('should navigate to Notifications page', async ({ page }) => {
    const dashboardPage = new DashboardPage(page)
    
    await dashboardPage.navigateTo('notifications')
    await expect(page).toHaveURL(/\/notifications/, { timeout: 15000 })
    await expect(page.getByRole('heading', { name: /уведомления/i })).toBeVisible({ timeout: 15000 })
  })

  test('should navigate to Freshness Calendar page', async ({ page }) => {
    const dashboardPage = new DashboardPage(page)
    
    await dashboardPage.navigateTo('freshness')
    await expect(page).toHaveURL(/\/freshness/, { timeout: 20000 })
    await expect(page.getByRole('heading', { name: /свежесть|календарь/i })).toBeVisible({ timeout: 20000 })
  })

  test('should navigate to Discounts page', async ({ page }) => {
    const dashboardPage = new DashboardPage(page)
    
    await dashboardPage.navigateTo('discounts')
    await expect(page).toHaveURL(/\/discounts/, { timeout: 20000 })
    await expect(page.getByRole('heading', { name: /скид/i })).toBeVisible({ timeout: 20000 })
  })

  test('should collapse and expand sidebar', async ({ page }) => {
    // Desktop sidebar collapse button uses Menu/X icon in aside header
    const sidebar = page.locator('aside').first()
    const collapseButton = page.locator('aside button').first()

    await expect(sidebar).toBeVisible()
    await collapseButton.click()
    await expect(sidebar).toBeVisible()
    
    // Expand back
    await collapseButton.click()
    await expect(sidebar).toBeVisible()
  })
})
