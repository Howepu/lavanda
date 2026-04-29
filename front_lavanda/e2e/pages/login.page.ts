import { Page, Locator, expect } from '@playwright/test'

/**
 * Page Object для страницы входа
 */
export class LoginPage {
  readonly page: Page
  readonly usernameInput: Locator
  readonly passwordInput: Locator
  readonly submitButton: Locator
  readonly adminPresetButton: Locator
  readonly errorMessage: Locator
  readonly logo: Locator

  constructor(page: Page) {
    this.page = page
    this.usernameInput = page.locator('#username')
    this.passwordInput = page.locator('#password')
    this.submitButton = page.locator('button[type="submit"]')
    this.adminPresetButton = page.getByRole('button', { name: /админ/i })
    this.errorMessage = page.getByText(/неверное|неверный|ошибка|error/i)
    this.logo = page.getByText(/lavanda/i).first()
  }

  async goto() {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        await this.page.goto('/login', { waitUntil: 'domcontentloaded', timeout: 30000 })
        break
      } catch (error) {
        if (attempt === 4) {
          throw error
        }
        await this.page.waitForTimeout(2000)
      }
    }
    await this.waitForLoad()
  }

  async waitForLoad() {
    await expect(this.usernameInput).toBeVisible()
    await expect(this.passwordInput).toBeVisible()
    await expect(this.submitButton).toBeVisible()
  }

  async login(username: string, password: string) {
    await this.fillCredentials(username, password)
    await expect(this.submitButton).toBeEnabled()
    await this.submitButton.click()
  }

  async loginAsAdminFromPreset() {
    await this.fillCredentials('admin', 'admin123')

    let isEnabled = await this.submitButton.isEnabled().catch(() => false)
    if (!isEnabled) {
      await this.adminPresetButton.click()
      await this.page.waitForTimeout(500)
      isEnabled = await this.submitButton.isEnabled().catch(() => false)
    }

    if (!isEnabled) {
      await this.fillCredentials('admin', 'admin123')
    }

    await expect(this.submitButton).toBeEnabled({ timeout: 15000 })
    await this.submitButton.click()
  }

  async fillCredentials(username: string, password: string) {
    for (let attempt = 0; attempt < 3; attempt++) {
      await this.usernameInput.fill(username)
      await this.passwordInput.fill(password)

      await this.page.waitForTimeout(500)

      const usernameOk = (await this.usernameInput.inputValue().catch(() => '')).trim() === username
      const passwordOk = (await this.passwordInput.inputValue().catch(() => '')).trim() === password

      if (usernameOk && passwordOk) {
        return
      }

      await this.page.waitForTimeout(400)
    }

    await expect(this.usernameInput).toHaveValue(username)
    await expect(this.passwordInput).toHaveValue(password)
  }

  async expectLoginSuccess() {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await this.page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 6000 })
        return
      } catch (error) {
        const stillOnLogin = this.page.url().includes('/login')
        if (!stillOnLogin || attempt === 2) {
          throw error
        }

        await this.page.waitForTimeout(1200)
        const canRetrySubmit = await this.submitButton.isEnabled().catch(() => false)
        if (canRetrySubmit) {
          await this.submitButton.click()
        }
      }
    }
  }

  async expectLoginError() {
    await expect(this.errorMessage).toBeVisible()
  }

  async expectLogoVisible() {
    await expect(this.logo).toBeVisible()
  }
}
