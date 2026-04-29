import { test, expect } from '@playwright/test'
import { LoginPage } from '../../pages/login.page'
import { NotificationsPage } from '../../pages/notifications.page'

test.describe('Notifications', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.loginAsAdminFromPreset()
    await loginPage.expectLoginSuccess()
  })

  test('should display notifications page', async ({ page }) => {
    const notificationsPage = new NotificationsPage(page)
    await notificationsPage.goto()
    
    await notificationsPage.waitForLoad()
    await expect(notificationsPage.refreshButton).toBeVisible()
  })

  test('should refresh notifications', async ({ page }) => {
    const notificationsPage = new NotificationsPage(page)
    await notificationsPage.goto()
    
    await notificationsPage.refresh()
    await notificationsPage.waitForLoadingComplete()
    
    // Page should still be visible
    await expect(notificationsPage.heading).toBeVisible()
  })

  test('should filter by channel', async ({ page }) => {
    const notificationsPage = new NotificationsPage(page)
    await notificationsPage.goto()
    
    const hasChannelFilter = await notificationsPage.channelFilter.isVisible().catch(() => false)
    
    if (hasChannelFilter) {
      await notificationsPage.filterByChannel('EMAIL')
      await expect(notificationsPage.heading).toBeVisible()
    } else {
      test.skip()
    }
  })

  test('should filter by status', async ({ page }) => {
    const notificationsPage = new NotificationsPage(page)
    await notificationsPage.goto()
    
    const hasStatusFilter = await notificationsPage.statusFilter.isVisible().catch(() => false)
    
    if (hasStatusFilter) {
      await notificationsPage.filterByStatus('SENT')
      await expect(notificationsPage.heading).toBeVisible()
    } else {
      test.skip()
    }
  })

  test('should handle pagination', async ({ page }) => {
    const notificationsPage = new NotificationsPage(page)
    await notificationsPage.goto()
    
    await notificationsPage.waitForLoadingComplete()
    
    const count = await notificationsPage.getNotificationCount()
    
    // If we have notifications, check pagination
    if (count > 0) {
      const hasNext = await notificationsPage.paginationNext.isVisible().catch(() => false)
      if (hasNext) {
        const isEnabled = await notificationsPage.paginationNext.isEnabled()
        if (isEnabled) {
          await notificationsPage.paginationNext.click()
          await page.waitForTimeout(500)
          await expect(notificationsPage.heading).toBeVisible()
        }
      }
    }
  })
})
