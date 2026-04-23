import { Page, Locator, expect } from '@playwright/test'

/**
 * Page Object для страницы заказов
 */
export class OrdersPage {
  readonly page: Page
  readonly heading: Locator
  readonly searchInput: Locator
  readonly createOrderButton: Locator
  readonly filtersButton: Locator
  readonly orderList: Locator
  readonly filtersDialog: Locator
  readonly statusFilter: Locator
  readonly applyFiltersButton: Locator
  readonly dateFilter: Locator

  // Create Order Dialog
  readonly orderDialog: Locator
  readonly customerNameInput: Locator
  readonly customerPhoneInput: Locator
  readonly addProductButton: Locator
  readonly saveOrderButton: Locator
  readonly cancelOrderButton: Locator

  // Order Details
  readonly orderDetails: Locator
  readonly statusBadge: Locator
  readonly changeStatusButton: Locator

  constructor(page: Page) {
    this.page = page
    this.heading = page.getByRole('heading', { name: /заказ/i })
    this.searchInput = page.locator('main').getByPlaceholder(/поиск по номеру заказа|поиск по номеру/i).first()
    this.createOrderButton = page.getByRole('button', { name: /новый заказ|создать заказ|создать/i })
    this.filtersButton = page.getByRole('button', { name: /фильтры/i }).first()
    this.orderList = page.locator('table tbody tr').first()
    this.filtersDialog = page.getByRole('dialog').filter({ hasText: /фильтры заказов/i })
    this.statusFilter = this.filtersDialog.getByRole('combobox').first()
    this.applyFiltersButton = this.filtersDialog.getByRole('button', { name: /применить/i })
    this.dateFilter = page.getByRole('button', { name: /дата/i })

    // Dialog
    this.orderDialog = page.getByRole('dialog').filter({ hasText: /заказ/i })
    this.customerNameInput = this.orderDialog.getByLabel(/имя|клиент/i)
    this.customerPhoneInput = this.orderDialog.getByLabel(/телефон/i)
    this.addProductButton = this.orderDialog.getByRole('button', { name: /добавить товар/i })
    this.saveOrderButton = this.orderDialog.getByRole('button', { name: /создать|сохранить/i })
    this.cancelOrderButton = this.orderDialog.getByRole('button', { name: /отмена/i })

    // Details
    this.orderDetails = page.locator('[class*="order-details"]').first()
    this.statusBadge = page.locator('[class*="badge"]').first()
    this.changeStatusButton = page.getByRole('button', { name: /изменить статус/i })
  }

  async goto() {
    await this.page.goto('/orders')
    await this.waitForLoad()
  }

  async waitForLoad() {
    await expect(this.page).toHaveURL(/\/orders/, { timeout: 15000 })
    await expect(this.searchInput).toBeVisible({ timeout: 15000 })
  }

  async search(query: string) {
    await this.searchInput.fill(query)
    await this.page.waitForTimeout(500)
  }

  async filterByStatus(status: string) {
    const statusLabelByCode: Record<string, string> = {
      NEW: 'Новый',
      CONFIRMED: 'Подтвержден',
      IN_PROGRESS: 'В работе',
      READY: 'Готов',
      OUT_FOR_DELIVERY: 'В доставке',
      DELIVERED: 'Доставлен',
      CANCELLED: 'Отменен',
      RETURNED: 'Возвращен',
    }

    const normalizedStatus = status.trim().toUpperCase()
    const optionText = statusLabelByCode[normalizedStatus] ?? status

    await this.filtersButton.click()
    await expect(this.filtersDialog).toBeVisible()

    await this.statusFilter.click()
    await this.page.getByRole('option', { name: new RegExp(optionText, 'i') }).click()

    await this.applyFiltersButton.click()
    await expect(this.filtersDialog).not.toBeVisible()
  }

  async openCreateOrder() {
    await this.createOrderButton.click()
    await expect(this.orderDialog).toBeVisible()
  }

  async fillCustomerInfo(data: {
    name: string
    phone?: string
  }) {
    await this.customerNameInput.fill(data.name)
    if (data.phone) {
      await this.customerPhoneInput.fill(data.phone)
    }
  }

  async saveOrder() {
    await this.saveOrderButton.click()
    await expect(this.orderDialog).not.toBeVisible()
  }

  async cancelOrder() {
    await this.cancelOrderButton.click()
    await expect(this.orderDialog).not.toBeVisible()
  }

  async expectOrderVisible(orderNumber: string) {
    await expect(this.page.getByText(orderNumber).first()).toBeVisible()
  }

  async openOrderDetails(orderNumber: string) {
    await this.page.getByText(orderNumber).first().click()
  }

  async changeStatus(newStatus: string) {
    await this.changeStatusButton.click()
    await this.page.getByRole('option', { name: new RegExp(newStatus, 'i') }).click()
  }

  async expectStatusBadge(status: string) {
    await expect(this.page.getByText(new RegExp(status, 'i')).first()).toBeVisible()
  }
}
