'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/use-auth'
import { Flower, Eye, EyeOff, Loader2 } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const { login, isAuthenticated } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/')
    }
  }, [isAuthenticated, router])

  // Если уже авторизован — редирект
  if (isAuthenticated) {
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login({ username, password })
    } catch (err: any) {
      setError(err.message || 'Ошибка авторизации')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4">
      <div className="w-full max-w-md">
        {/* Логотип */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg mb-4">
            <Flower className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            LAVANDA
          </h1>
          <p className="text-muted-foreground mt-1">ERP-система для флористического бизнеса</p>
        </div>

        {/* Форма логина */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-8">
          <h2 className="text-xl font-semibold text-center mb-6">Вход в систему</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-lg p-3 border border-red-200 dark:border-red-800">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="username" className="block text-sm font-medium mb-1.5">
                Логин
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Введите логин"
                required
                autoFocus
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-1.5">
                Пароль
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Введите пароль"
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !username || !password}
              className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium hover:from-purple-600 hover:to-pink-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Вход...
                </>
              ) : (
                'Войти'
              )}
            </button>
          </form>

          {/* Подсказка с учётками */}
          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-xs text-muted-foreground text-center mb-2">Тестовые учётные записи:</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <button
                type="button"
                onClick={() => { setUsername('admin'); setPassword('admin123') }}
                className="p-2 rounded-lg bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 dark:hover:bg-purple-900/40 text-center transition-colors"
              >
                <div className="font-semibold text-purple-700 dark:text-purple-400">Админ</div>
                <div className="text-gray-500 dark:text-gray-400">admin</div>
              </button>
              <button
                type="button"
                onClick={() => { setUsername('manager'); setPassword('manager123') }}
                className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-center transition-colors"
              >
                <div className="font-semibold text-blue-700 dark:text-blue-400">Менеджер</div>
                <div className="text-gray-500 dark:text-gray-400">manager</div>
              </button>
              <button
                type="button"
                onClick={() => { setUsername('cashier'); setPassword('cashier123') }}
                className="p-2 rounded-lg bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/40 text-center transition-colors"
              >
                <div className="font-semibold text-green-700 dark:text-green-400">Кассир</div>
                <div className="text-gray-500 dark:text-gray-400">cashier</div>
              </button>
            
                <button
                  type="button"
                  onClick={() => { setUsername('florist'); setPassword('florist123') }}
                  className="p-2 rounded-lg bg-pink-50 dark:bg-pink-900/20 hover:bg-pink-100 dark:hover:bg-pink-900/40 text-center transition-colors"
                >
                  <div className="font-semibold text-pink-700 dark:text-pink-400">Флорист</div>
                  <div className="text-gray-500 dark:text-gray-400">florist</div>
                </button>
              </div>

              {/* Индивидуальные аккаунты флористов */}
              <p className="text-xs text-muted-foreground text-center mb-2 mt-3">Флористы (индивидуальные):</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => { setUsername('anna.smirnova'); setPassword('florist123') }}
                  className="p-2 rounded-lg bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-center transition-colors"
                >
                  <div className="font-semibold text-rose-700 dark:text-rose-400">Анна С.</div>
                  <div className="text-gray-500 dark:text-gray-400 truncate">anna.smirnova</div>
                </button>
                <button
                  type="button"
                  onClick={() => { setUsername('maria.ivanova'); setPassword('florist123') }}
                  className="p-2 rounded-lg bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-center transition-colors"
                >
                  <div className="font-semibold text-rose-700 dark:text-rose-400">Мария И.</div>
                  <div className="text-gray-500 dark:text-gray-400 truncate">maria.ivanova</div>
                </button>
                <button
                  type="button"
                  onClick={() => { setUsername('svetlana.orlova'); setPassword('florist123') }}
                  className="p-2 rounded-lg bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-center transition-colors"
                >
                  <div className="font-semibold text-rose-700 dark:text-rose-400">Светлана О.</div>
                  <div className="text-gray-500 dark:text-gray-400 truncate">svetlana.orlova</div>
                </button>
                <button
                  type="button"
                  onClick={() => { setUsername('irina.belova'); setPassword('florist123') }}
                  className="p-2 rounded-lg bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-center transition-colors"
                >
                  <div className="font-semibold text-rose-700 dark:text-rose-400">Ирина Б.</div>
                  <div className="text-gray-500 dark:text-gray-400 truncate">irina.belova</div>
                </button>
                <button
                  type="button"
                  onClick={() => { setUsername('viktoria.zakharova'); setPassword('florist123') }}
                  className="p-2 rounded-lg bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-center transition-colors"
                >
                  <div className="font-semibold text-rose-700 dark:text-rose-400">Виктория З.</div>
                  <div className="text-gray-500 dark:text-gray-400 truncate">viktoria.zakharova</div>
                </button>
                <button
                  type="button"
                  onClick={() => { setUsername('natalia.fedorova'); setPassword('florist123') }}
                  className="p-2 rounded-lg bg-orange-50 dark:bg-orange-900/20 hover:bg-orange-100 dark:hover:bg-orange-900/40 text-center transition-colors opacity-75"
                >
                  <div className="font-semibold text-orange-700 dark:text-orange-400">Наталья Ф. (отпуск)</div>
                  <div className="text-gray-500 dark:text-gray-400 truncate">natalia.fedorova</div>
                </button>
                <button
                  type="button"
                  onClick={() => { setUsername('tatyana.novikova'); setPassword('florist123') }}
                  className="p-2 rounded-lg bg-orange-50 dark:bg-orange-900/20 hover:bg-orange-100 dark:hover:bg-orange-900/40 text-center transition-colors opacity-75"
                >
                  <div className="font-semibold text-orange-700 dark:text-orange-400">Татьяна Н. (бол)</div>
                  <div className="text-gray-500 dark:text-gray-400 truncate">tatyana.novikova</div>
                </button>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-6">
          &copy; 2026 LAVANDA ERP. Автоматизированная система для флористического бизнеса.
        </p>
      </div>
    </div>
  )
}

