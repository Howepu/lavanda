# 🎭 E2E Testing Guide - LAVANDA ERP

## ⚡ Быстрый старт (3 шага)

### Шаг 1: Установка Playwright

```bash
cd d:\lavanda\front_lavanda

# Установить зависимости
npm install

# Установить браузеры Playwright
npx playwright install
```

### Шаг 2: Запуск инфраструктуры

```bash
cd d:\lavanda

# Запустить все сервисы
docker-compose up -d

# Проверить статус
docker-compose ps
```

### Шаг 3: Запуск тестов

```bash
cd d:\lavanda\front_lavanda

# Запустить все тесты
npm run test:e2e

# Или через batch скрипт (Windows)
.\..\RUN_E2E_TESTS.bat
```

---

## 🖥️ Режимы тестирования

### 1. Headless (фоновый режим)
```bash
npm run test:e2e
```
Быстро, без UI, для CI/CD

### 2. UI Mode (интерактивный)
```bash
npm run test:e2e:ui
```
Открывает браузер, можно видеть каждый шаг

### 3. Debug Mode
```bash
npm run test:e2e:debug
```
Пошаговая отладка с breakpoints

### 4. Конкретный тест
```bash
npx playwright test 01-navigation/sidebar.spec.ts
```

### 5. Конкретный браузер
```bash
npx playwright test --project=chromium
```

---

## 📊 Просмотр результатов

### HTML Report
```bash
npm run test:e2e:report
```
Открывает интерактивный отчёт в браузере

### Файлы результатов
```
front_lavanda/
├── playwright-report/      # HTML отчёты
├── test-results/           # Скриншоты при падении
│   ├── screenshots/
│   └── videos/
└── e2e/results/            # JSON результаты
    └── test-results.json
```

---

## 🔧 Конфигурация

### Базовый URL
Файл: `playwright.config.ts`
```typescript
use: {
  baseURL: 'http://localhost:3000',  // Frontend URL
}
```

### Тестовые пользователи
Файл: `e2e/fixtures/auth.fixture.ts`
```typescript
export const TEST_USERS = {
  admin: { username: 'admin', password: 'admin123', role: 'ADMIN' },
  manager: { username: 'manager', password: 'manager123', role: 'MANAGER' },
  // ...
}
```

### Браузеры
Файл: `playwright.config.ts`
```typescript
projects: [
  { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  { name: 'webkit', use: { ...devices['Desktop Safari'] } },
]
```

---

## 🧪 Структура тестов

### Добавление нового теста

1. **Создать Page Object** (если новая страница):
```typescript
// e2e/pages/newpage.page.ts
import { Page, Locator, expect } from '@playwright/test'

export class NewPage {
  readonly page: Page
  readonly someElement: Locator

  constructor(page: Page) {
    this.page = page
    this.someElement = page.getByText('Example')
  }

  async goto() {
    await this.page.goto('/new-page')
  }
}
```

2. **Создать spec файл**:
```typescript
// e2e/specs/05-newmodule/newpage.spec.ts
import { test, expect } from '@playwright/test'
import { NewPage } from '../../pages/newpage.page'
import { LoginPage } from '../../pages/login.page'

test.describe('New Module', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('admin', 'admin123')
  })

  test('should work', async ({ page }) => {
    const newPage = new NewPage(page)
    await newPage.goto()
    await expect(newPage.someElement).toBeVisible()
  })
})
```

---

## 🐛 Типичные проблемы

### 1. Тесты падают с timeout
```
Решение: Увеличить timeout в playwright.config.ts
{
  timeout: 60000,  // 60 секунд
}
```

### 2. "Cannot find module '@playwright/test'"
```
Решение: npm install
         npx playwright install
```

### 3. Бэкенд не доступен
```
Решение: docker-compose up -d
         # Проверить: curl http://localhost:8080/actuator/health
```

### 4. Flaky тесты (мигающие)
```
Решение: Добавить ожидания
         await page.waitForLoadState('networkidle')
         await expect(element).toBeVisible({ timeout: 10000 })
```

---

## 📈 CI/CD интеграция

### GitHub Actions
```yaml
name: E2E Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Start infrastructure
        run: docker-compose up -d
        
      - name: Install Playwright
        run: |
          cd front_lavanda
          npm ci
          npx playwright install --with-deps
          
      - name: Run tests
        run: |
          cd front_lavanda
          npm run test:e2e
          
      - name: Upload report
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: front_lavanda/playwright-report/
```

---

## 🎯 Чек-лист перед запуском

- [ ] Docker Compose запущен (`docker-compose ps`)
- [ ] Frontend доступен (`curl http://localhost:3000`)
- [ ] API Gateway доступен (`curl http://localhost:8080/actuator/health`)
- [ ] Playwright установлен (`npx playwright --version`)
- [ ] Браузеры установлены (`npx playwright install`)
- [ ] Тестовые данные созданы (admin/manager пользователи)

---

## 📞 Полезные команды

```bash
# Проверить статус сервисов
docker-compose ps

# Посмотреть логи сервиса
docker-compose logs -f notification-service

# Перезапустить сервис
docker-compose restart notification-service

# Очистить всё и начать заново
docker-compose down -v
docker-compose up -d

# Запустить только frontend
cd front_lavanda && npm run dev
```

---

## 🎓 Best Practices

1. **Используй Page Object Model** - селекторы в одном месте
2. **Избегай sleep** - используй `waitFor` и `expect`
3. **Независимые тесты** - каждый тест должен работать изолированно
4. **Мокируй внешние сервисы** - Email, SMS
5. **Скриншоты при падении** - автоматически включаются

---

## 📚 Дополнительно

- [Playwright Docs](https://playwright.dev/)
- [Best Practices](https://playwright.dev/docs/best-practices)
- [API Reference](https://playwright.dev/docs/api/class-page)

---

*Документация актуальна на 2026-04-23*
