import { Page, Locator, expect } from '@playwright/test'

/**
 * Page Object для страницы уведомлений
 */
export class NotificationsPage {
  readonly page: Page
  readonly heading: Locator
  readonly refreshButton: Locator
  readonly channelFilter: Locator
  readonly statusFilter: Locator
  readonly notificationList: Locator
  readonly emptyState: Locator
  readonly loadingSpinner: Locator
  readonly paginationPrev: Locator
  readonly paginationNext: Locator

  constructor(page: Page) {
    this.page = page
    this.heading = page.getByRole('heading', { name: /уведомления/i })
    this.refreshButton = page.getByRole('button', { name: /обновить/i })
    this.channelFilter = page.getByRole('combobox').nth(0)
    this.statusFilter = page.getByRole('combobox').nth(1)
    this.notificationList = page.locator('[class*="divide-y"]').first()
    this.emptyState = page.getByText(/нет уведомлений/i)
    this.loadingSpinner = page.locator('[class*="animate-spin"]').first()
    this.paginationPrev = page.getByRole('button', { name: /назад/i })
    this.paginationNext = page.getByRole('button', { name: /вперед/i })
  }

  async goto() {
    await this.page.goto('/notifications')
    await this.waitForLoad()
  }

  async waitForLoad() {
    await expect(this.heading).toBeVisible()
    await expect(this.refreshButton).toBeVisible()
  }

  async filterByChannel(channel: 'EMAIL' | 'TELEGRAM' | 'SMS' | 'ALL') {
    await this.channelFilter.click()
    const optionLabel = channel === 'EMAIL' ? /email/i : channel === 'TELEGRAM' ? /telegram/i : channel === 'SMS' ? /sms/i : /все каналы/i
    await this.page.getByRole('option', { name: optionLabel }).click()
    await this.waitForLoadingComplete()
  }

  async filterByStatus(status: 'PENDING' | 'SENT' | 'FAILED' | 'ALL') {
    await this.statusFilter.click()
    const optionLabel = status === 'PENDING' ? /в очереди/i : status === 'SENT' ? /отправлено/i : status === 'FAILED' ? /провалено|ошибка/i : /любой статус/i
    await this.page.getByRole('option', { name: optionLabel }).click()
    await this.waitForLoadingComplete()
  }

  async refresh() {
    await this.refreshButton.click()
    await this.waitForLoadingComplete()
  }

  async waitForLoadingComplete() {
    await expect(this.loadingSpinner).not.toBeVisible().catch(() => {})
    await this.page.waitForTimeout(500)
  }

  async expectNotificationVisible(subject: string) {
    await expect(this.page.getByText(subject)).toBeVisible()
  }

  async expectEmptyState() {
    await expect(this.emptyState).toBeVisible()
  }

  async getNotificationCount(): Promise<number> {
    const items = await this.page.locator('[class*="divide-y"] > div').count()
    return items
  }

  async openNotificationDetails(subject: string) {
    await this.page.getByText(subject).first().click()
  }

  async expectPaginationVisible() {
    await expect(this.paginationNext).toBeVisible()
  }
}
