'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { Client, IMessage } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

// ══════════════════════════════════════════════════════════════
// WebSocket-хук для real-time уведомлений через STOMP/SockJS
// Подключается к order-service через Gateway → /ws
// Топики: /topic/orders, /topic/notifications, /topic/dashboard
// ══════════════════════════════════════════════════════════════

export interface WsNotification {
  id: string
  type: string
  title: string
  message: string
  severity: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS'
  entityType: string
  entityId: string | number
  timestamp: string
  read: boolean
}

interface UseWebSocketOptions {
  /** Автоматическое подключение при монтировании (default: true) */
  autoConnect?: boolean
  /** Топики для подписки */
  topics?: string[]
  /** Макс. количество хранимых уведомлений */
  maxNotifications?: number
}

const DEFAULT_TOPICS = ['/topic/orders', '/topic/notifications', '/topic/dashboard']
const MAX_NOTIFICATIONS = 50

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const {
    autoConnect = true,
    topics = DEFAULT_TOPICS,
    maxNotifications = MAX_NOTIFICATIONS,
  } = options

  const [connected, setConnected] = useState(false)
  const [notifications, setNotifications] = useState<WsNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const clientRef = useRef<Client | null>(null)

  // Добавить уведомление
  const addNotification = useCallback(
    (notification: WsNotification) => {
      setNotifications((prev) => {
        const updated = [notification, ...prev].slice(0, maxNotifications)
        return updated
      })
      setUnreadCount((prev) => prev + 1)
    },
    [maxNotifications]
  )

  // Пометить все прочитанными
  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    setUnreadCount(0)
  }, [])

  // Пометить одно прочитанным
  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    )
    setUnreadCount((prev) => Math.max(0, prev - 1))
  }, [])

  // Очистить все
  const clearNotifications = useCallback(() => {
    setNotifications([])
    setUnreadCount(0)
  }, [])

  // Подключение к WebSocket
  const connect = useCallback(() => {
    if (clientRef.current?.active) return

    const wsUrl =
      typeof window !== 'undefined'
        ? `${window.location.protocol}//${window.location.host}/ws`
        : 'http://localhost:8080/ws'

    const client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      debug: (msg) => {
        if (process.env.NODE_ENV === 'development') {
          console.log('[WS]', msg)
        }
      },
      onConnect: () => {
        setConnected(true)
        console.log('[WebSocket] Подключено к серверу уведомлений')

        // Подписка на топики
        topics.forEach((topic) => {
          client.subscribe(topic, (message: IMessage) => {
            try {
              const body: WsNotification = JSON.parse(message.body)
              addNotification(body)
            } catch (err) {
              console.error('[WebSocket] Ошибка парсинга:', err)
            }
          })
        })
      },
      onDisconnect: () => {
        setConnected(false)
        console.log('[WebSocket] Отключено от сервера')
      },
      onStompError: (frame) => {
        console.error('[WebSocket] STOMP ошибка:', frame.headers?.message)
        setConnected(false)
      },
    })

    client.activate()
    clientRef.current = client
  }, [topics, addNotification])

  // Отключение
  const disconnect = useCallback(() => {
    if (clientRef.current?.active) {
      clientRef.current.deactivate()
      clientRef.current = null
      setConnected(false)
    }
  }, [])

  // Автоподключение
  useEffect(() => {
    if (autoConnect) {
      connect()
    }
    return () => {
      disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoConnect])

  return {
    connected,
    notifications,
    unreadCount,
    connect,
    disconnect,
    markAllRead,
    markAsRead,
    clearNotifications,
  }
}
