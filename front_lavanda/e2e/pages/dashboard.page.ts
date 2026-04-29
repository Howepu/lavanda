import { Page, Locator, expect } from '@playwright/test'

/**
 * Page Object для главной страницы (Dashboard)
 */
export class DashboardPage {
  readonly page: Page
  readonly sidebar: Locator
  readonly header: Locator
  readonly userMenu: Locator
  readonly logoutButton: Locator
  readonly searchInput: Locator
  readonly notificationBell: Locator

  // Navigation items
  readonly navItems: Record<string, Locator>

  constructor(page: Page) {
    this.page = page
    this.sidebar = page.locator('aside').first()
    this.header = page.locator('header').first()
    this.userMenu = page.getByRole('button', { name: /аккаунт|профиль/i })
    this.logoutButton = page.getByRole('button', { name: /выход|выйти/i })
    this.searchInput = page.getByPlaceholder(/поиск/i)
    this.notificationBell = page.locator('button').filter({ has: page.locator('[data-lucide="bell"]') })

    // Sidebar navigation items
    this.navItems = {
      home: this.sidebar.locator('a[href="/"]').first(),
      products: this.sidebar.locator('a[href="/products"]'),
      inventory: this.sidebar.locator('a[href="/inventory"]'),
      procurement: this.sidebar.locator('a[href="/procurement"]'),
      production: this.sidebar.locator('a[href="/production"]'),
      orders: this.sidebar.locator('a[href="/orders"]'),
      employees: this.sidebar.locator('a[href="/employees"]'),
      finance: this.sidebar.locator('a[href="/finance"]'),
      discounts: this.sidebar.locator('a[href="/discounts"]'),
      bouquetBuilder: this.sidebar.locator('a[href="/bouquet-builder"]'),
      freshness: this.sidebar.locator('a[href="/freshness"]'),
      notifications: this.sidebar.locator('a[href="/notifications"]'),
      pos: this.sidebar.locator('a[href="/pos"]'),
      analytics: this.sidebar.locator('a[href="/analytics"]'),
      forecast: this.sidebar.locator('a[href="/forecast"]'),
      audit: this.sidebar.locator('a[href="/audit"]'),
      settings: this.sidebar.locator('a[href="/settings"]'),
    }
  }

  async goto() {
    await this.page.goto('/')
    await this.waitForLoad()
  }

  async waitForLoad() {
    await expect(this.sidebar).toBeVisible()
    await expect(this.header).toBeVisible()
  }

  async expectNavItemVisible(name: keyof typeof this.navItems) {
    await expect(this.navItems[name]).toBeVisible()
  }

  async navigateTo(name: keyof typeof this.navItems) {
    const navItem = this.navItems[name]
    const beforeUrl = this.page.url()
    const targetHref = await navItem.getAttribute('href')

    await navItem.scrollIntoViewIfNeeded()
    await navItem.click()

    await this.page.waitForTimeout(300)
    if (this.page.url() === beforeUrl && targetHref) {
      await this.page.goto(targetHref, { waitUntil: 'domcontentloaded', timeout: 10000 }).catch(() => undefined)
    }
  }

  async logout() {
    // На мобильном может быть в меню
    const mobileMenu = this.page.getByRole('button', { name: /меню/i })
    if (await mobileMenu.isVisible().catch(() => false)) {
      await mobileMenu.click()
    }
    
    await this.logoutButton.click()
    await this.page.waitForURL('/login')
  }

  async openNotifications() {
    await this.notificationBell.click()
    await expect(this.page.getByText(/уведомления|notifications/i)).toBeVisible()
  }

  async search(query: string) {
    await this.searchInput.fill(query)
    await this.searchInput.press('Enter')
  }

  async expectUserRoleVisible(role: string) {
    await expect(this.page.getByText(new RegExp(role, 'i'))).toBeVisible()
  }
}
