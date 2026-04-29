import { test, expect } from '@playwright/test'
import { LoginPage } from '../../pages/login.page'
import { DashboardPage } from '../../pages/dashboard.page'

test.describe('Authentication', () => {
  test('should display login page', async ({ page }) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    
    await loginPage.expectLogoVisible()
    await expect(loginPage.usernameInput).toBeVisible()
    await expect(loginPage.passwordInput).toBeVisible()
    await expect(loginPage.submitButton).toBeVisible()
  })

  test('should login with valid credentials', async ({ page }) => {
    const loginPage = new LoginPage(page)
    const dashboardPage = new DashboardPage(page)
    
    await loginPage.goto()
    await loginPage.loginAsAdminFromPreset()
    await loginPage.expectLoginSuccess()
    
    // Verify we're on dashboard
    await dashboardPage.waitForLoad()
    await expect(dashboardPage.sidebar).toBeVisible()
  })

  test('should show error with invalid credentials', async ({ page }) => {
    const loginPage = new LoginPage(page)
    
    await loginPage.goto()
    await loginPage.login('wrong', 'wrong')
    await loginPage.expectLoginError()
  })

  test('should logout successfully', async ({ page }) => {
    const loginPage = new LoginPage(page)
    const dashboardPage = new DashboardPage(page)
    
    // Login first
    await loginPage.goto()
    await loginPage.loginAsAdminFromPreset()
    await loginPage.expectLoginSuccess()
    
    // Then logout
    await dashboardPage.logout()
    
    // Verify we're back on login page
    await loginPage.waitForLoad()
  })
})
