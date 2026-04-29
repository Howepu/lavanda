import { apiFetch } from './config'
import { Page } from './types'

export type NotificationChannel = 'EMAIL' | 'TELEGRAM' | 'SMS'
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED'

export interface NotificationDto {
  id: number
  eventId: string
  channel: NotificationChannel
  recipient: string
  status: NotificationStatus
  templateCode: string
  subject: string
  body: string
  errorMessage?: string
  attempts: number
  createdAt: string
  sentAt?: string
}

export const getNotifications = async (
  page: number = 0,
  size: number = 20,
  channel?: NotificationChannel,
  status?: NotificationStatus
): Promise<Page<NotificationDto>> => {
  const params = new URLSearchParams()
  params.append('page', page.toString())
  params.append('size', size.toString())

  if (channel) {
    params.append('channel', channel)
  }
  if (status) {
    params.append('status', status)
  }

  return apiFetch<Page<NotificationDto>>(`/api/notifications?${params.toString()}`)
}
