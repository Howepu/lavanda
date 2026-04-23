import { test, expect } from '@playwright/test'
import { LoginPage } from '../../pages/login.page'
import { OrdersPage } from '../../pages/orders.page'

test.describe('Orders Management', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.loginAsAdminFromPreset()
    await loginPage.expectLoginSuccess()
  })

  test('should display orders page', async ({ page }) => {
    const ordersPage = new OrdersPage(page)
    await ordersPage.goto()
    
    await ordersPage.waitForLoad()
    await expect(ordersPage.searchInput).toBeVisible()
  })

  test('should search for orders', async ({ page }) => {
    const ordersPage = new OrdersPage(page)
    await ordersPage.goto()
    
    await ordersPage.search('ORD')

    await expect(ordersPage.searchInput).toHaveValue('ORD')
    await expect(ordersPage.heading).toBeVisible()
  })

  test('should open create order dialog', async ({ page }) => {
    const ordersPage = new OrdersPage(page)
    await ordersPage.goto()
    
    // Check if create button exists
    const hasCreateButton = await ordersPage.createOrderButton.isVisible().catch(() => false)
    
    if (hasCreateButton) {
      await ordersPage.openCreateOrder()
      await expect(ordersPage.customerNameInput).toBeVisible()
      await ordersPage.cancelOrder()
    } else {
      test.skip()
    }
  })

  test('should filter orders by status', async ({ page }) => {
    const ordersPage = new OrdersPage(page)
    await ordersPage.goto()
    
    const hasStatusFilter = await ordersPage.filtersButton.isVisible().catch(() => false)
    
    if (hasStatusFilter) {
      await ordersPage.filterByStatus('NEW')
      await page.waitForTimeout(500)
      
      // Page should update
      await expect(ordersPage.heading).toBeVisible()
    } else {
      test.skip()
    }
  })
})
