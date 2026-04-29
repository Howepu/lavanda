# 🎭 E2E Tests for LAVANDA ERP

## 📁 Структура

```
e2e/
├── README.md              # Этот файл
├── fixtures/              # Тестовые данные и helpers
│   ├── auth.fixture.ts   # Аутентификация
│   └── test-data.ts      # Тестовые данные
├── pages/                 # Page Object Model
│   ├── login.page.ts
│   ├── dashboard.page.ts
│   ├── inventory.page.ts
│   ├── orders.page.ts
│   ├── notifications.page.ts
│   └── ...
├── specs/                 # Тесты
│   ├── 00-auth/          # Авторизация
│   ├── 01-navigation/    # Навигация
│   ├── 02-inventory/     # Склад
│   ├── 03-orders/        # Заказы
│   ├── 04-notifications/ # Уведомления
│   └── 05-integrations/  # Интеграции
└── results/              # Результаты тестов
    ├── test-results.json
    └── screenshots/
```

## 🚀 Запуск тестов

```bash
# Установить Playwright browsers
npx playwright install

# Запустить все тесты
npm run test:e2e

# Запустить с UI режимом (для разработки)
npm run test:e2e:ui

# Запустить в debug режиме
npm run test:e2e:debug

# Показать отчёт
npm run test:e2e:report

# Запустить конкретный тест
npx playwright test 01-navigation/sidebar.spec.ts

# Запустить в конкретном браузере
npx playwright test --project=chromium
```

## 📝 Правила написания тестов

1. **Использовать Page Object Model** - все селекторы в `pages/`
2. **Независимость** - каждый тест должен работать изолированно
3. **Читаемость** - понятные имена тестов и шагов
4. **Стабильность** - ждать элементы, а не использовать sleep

## 🎯 Покрытие функционала

| Модуль | Статус | Тесты |
|--------|--------|-------|
| Auth | 🟡 | Логин, логаут, роли |
| Navigation | 🟡 | Sidebar, мобильное меню |
| Inventory | 🔴 | CRUD товаров, QR-коды |
| Orders | 🔴 | Создание, статусы |
| Notifications | 🔴 | Просмотр, фильтры |
| Bouquet Builder | 🔴 | Конструктор |
| POS | 🔴 | Касса |

Легенда:
- 🟢 Полностью покрыто
- 🟡 Частично покрыто  
- 🔴 Не покрыто

## 📊 Генерация отчёта

```bash
# Запустить тесты и создать отчёт
npm run test:e2e

# Откроется HTML отчёт
npm run test:e2e:report
```
