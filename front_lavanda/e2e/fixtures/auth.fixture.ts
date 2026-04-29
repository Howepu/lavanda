import { test as base, expect, Page } from '@playwright/test'

/**
 * Расширенный test fixture с аутентификацией
 */

export interface UserCredentials {
  username: string
  password: string
  role: 'ADMIN' | 'MANAGER' | 'CASHIER' | 'FLORIST'
}

export const TEST_USERS: Record<string, UserCredentials> = {
  admin: {
    username: 'admin',
    password: 'admin123',
    role: 'ADMIN'
  },
  manager: {
    username: 'manager',
    password: 'manager123',
    role: 'MANAGER'
  },
  cashier: {
    username: 'cashier',
    password: 'cashier123',
    role: 'CASHIER'
  },
  florist: {
    username: 'florist',
    password: 'florist123',
    role: 'FLORIST'
  }
}

interface AuthFixtures {
  loginAs: (userType: keyof typeof TEST_USERS) => Promise<Page>
  authenticatedPage: Page
}

export const test = base.extend<AuthFixtures>({
  /**
   * Helper для логина под конкретным пользователем
   */
  loginAs: async ({ page, context }, use) => {
    const loginFn = async (userType: keyof typeof TEST_USERS) => {
      const user = TEST_USERS[userType]
      
      // Идём на страницу логина
      await page.goto('/login')
      
      // Заполняем форму
      await page.getByLabel(/email|логин/i).fill(user.username)
      await page.getByLabel(/пароль/i).fill(user.password)
      
      // Кликаем вход
      await page.getByRole('button', { name: /войти|вход/i }).click()
      
      // Ждём редиректа на dashboard
      await page.waitForURL('/', { timeout: 10000 })
      
      // Проверяем что залогинились
      await expect(page.getByText(new RegExp(user.username, 'i'))).toBeVisible()
      
      return page
    }
    
    await use(loginFn)
  },
  
  /**
   * Pre-authenticated page как admin
   */
  authenticatedPage: async ({ page, loginAs }, use) => {
    await loginAs('admin')
    await use(page)
  }
})

export { expect }
