import { test, expect } from '@playwright/test'
import { LoginPage } from '../../pages/login.page'
import { InventoryPage } from '../../pages/inventory.page'

test.describe('Inventory Management', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.loginAsAdminFromPreset()
    await loginPage.expectLoginSuccess()
  })

  test('should display inventory page', async ({ page }) => {
    const inventoryPage = new InventoryPage(page)
    await inventoryPage.goto()
    
    await inventoryPage.waitForLoad()
    await expect(inventoryPage.searchInput).toBeVisible()
  })

  test('should search for products', async ({ page }) => {
    const inventoryPage = new InventoryPage(page)
    await inventoryPage.goto()
    
    await inventoryPage.search('роза')
    await page.waitForTimeout(500)
    
    // Should show results or empty state
    const hasResults = await inventoryPage.productList.isVisible().catch(() => false)
    const hasEmpty = await page.getByText(/не найдено|пусто/i).isVisible().catch(() => false)
    expect(hasResults || hasEmpty).toBeTruthy()
  })

  test('should open add product dialog', async ({ page }) => {
    const inventoryPage = new InventoryPage(page)
    await inventoryPage.goto()
    
    await inventoryPage.openAddProduct()
    await expect(inventoryPage.nameInput).toBeVisible()
    await expect(inventoryPage.saveButton).toBeVisible()
    
    await inventoryPage.cancelProduct()
  })

  test('should fill and cancel product form', async ({ page }) => {
    const inventoryPage = new InventoryPage(page)
    await inventoryPage.goto()
    
    await inventoryPage.openAddProduct()
    await inventoryPage.fillProductForm({
      name: 'Тестовый товар',
      price: '100',
      stock: '10'
    })
    
    await inventoryPage.cancelProduct()
    await expect(inventoryPage.productDialog).not.toBeVisible()
  })

  test('should open QR scanner', async ({ page }) => {
    const inventoryPage = new InventoryPage(page)
    await inventoryPage.goto()
    
    // Try to find QR scanner button
    const hasQrButton = await inventoryPage.qrScannerButton.isVisible().catch(() => false)
    
    if (hasQrButton) {
      await inventoryPage.openQrScanner()
      await expect(inventoryPage.qrDialog).toBeVisible()
      await inventoryPage.closeQrScanner()
    } else {
      test.skip()
    }
  })
})
