import { Page, Locator, expect } from '@playwright/test'

/**
 * Page Object для страницы инвентаря/склада
 */
export class InventoryPage {
  readonly page: Page
  readonly heading: Locator
  readonly searchInput: Locator
  readonly addButton: Locator
  readonly productList: Locator
  readonly categoryFilter: Locator
  readonly statusFilter: Locator
  readonly qrScannerButton: Locator

  // QR Scanner
  readonly qrDialog: Locator
  readonly qrCloseButton: Locator

  // Add/Edit Product Dialog
  readonly productDialog: Locator
  readonly nameInput: Locator
  readonly categorySelect: Locator
  readonly priceInput: Locator
  readonly stockInput: Locator
  readonly saveButton: Locator
  readonly cancelButton: Locator

  constructor(page: Page) {
    this.page = page
    this.heading = page.getByRole('heading', { name: /склад|инвентарь|сырьё/i })
    this.searchInput = page.locator('main').getByPlaceholder(/поиск по названию|поиск/i).first()
    this.addButton = page.locator('main').getByRole('button', { name: /добавить материал|добавить/i }).first()
    this.productList = page.locator('table tbody tr, [class*="card"]').first()
    this.categoryFilter = page.locator('select').filter({ hasText: /категория/i }).first()
    this.statusFilter = page.locator('select').filter({ hasText: /статус/i }).first()
    this.qrScannerButton = page.locator('main').getByRole('button', { name: /сканировать|qr/i }).first()

    // QR Dialog
    this.qrDialog = page.getByRole('dialog').filter({ hasText: /qr|сканер/i })
    this.qrCloseButton = this.qrDialog.getByRole('button', { name: /закрыть/i })

    // Product Dialog
    this.productDialog = page.getByRole('dialog').filter({ hasText: /товар|продукт/i })
    this.nameInput = this.productDialog.getByLabel(/название/i)
    this.categorySelect = this.productDialog.locator('select').first()
    this.priceInput = this.productDialog.getByLabel(/цена|стоимость/i)
    this.stockInput = this.productDialog.getByLabel(/количество|остаток/i)
    this.saveButton = this.productDialog.getByRole('button', { name: /сохранить|добавить/i })
    this.cancelButton = this.productDialog.getByRole('button', { name: /отмена/i })
  }

  async goto() {
    await this.page.goto('/inventory')
    await this.waitForLoad()
  }

  async waitForLoad() {
    await this.page.waitForURL(/\/inventory/, { timeout: 15000 })
    await expect(this.heading).toBeVisible({ timeout: 15000 })
    await expect(this.searchInput).toBeVisible({ timeout: 15000 })
  }

  async search(query: string) {
    await this.searchInput.fill(query)
    await this.searchInput.press('Enter')
    await this.page.waitForTimeout(500)
  }

  async openAddProduct() {
    await this.addButton.click()
    await expect(this.productDialog).toBeVisible()
  }

  async fillProductForm(data: {
    name: string
    category?: string
    price?: string
    stock?: string
  }) {
    await this.nameInput.fill(data.name)
    if (data.category) {
      await this.categorySelect.selectOption(data.category)
    }
    if (data.price) {
      await this.priceInput.fill(data.price)
    }
    if (data.stock) {
      await this.stockInput.fill(data.stock)
    }
  }

  async saveProduct() {
    await this.saveButton.click()
    await expect(this.productDialog).not.toBeVisible()
  }

  async cancelProduct() {
    await this.cancelButton.click()
    await expect(this.productDialog).not.toBeVisible()
  }

  async openQrScanner() {
    await this.qrScannerButton.click()
    await expect(this.qrDialog).toBeVisible()
  }

  async closeQrScanner() {
    await this.qrCloseButton.click()
    await expect(this.qrDialog).not.toBeVisible()
  }

  async expectProductVisible(name: string) {
    await expect(this.page.getByText(name).first()).toBeVisible()
  }

  async editProduct(name: string) {
    const product = this.page.getByText(name).first().locator('..').locator('..')
    await product.getByRole('button', { name: /редактировать/i }).click()
  }

  async deleteProduct(name: string) {
    const product = this.page.getByText(name).first().locator('..').locator('..')
    await product.getByRole('button', { name: /удалить/i }).click()
    await this.page.getByRole('button', { name: /подтвердить/i }).click()
  }
}
