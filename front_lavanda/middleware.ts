import { NextRequest, NextResponse } from 'next/server'

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Пропускаем не-API запросы
  if (!pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  // CORS preflight: отвечаем сразу
  if (req.method === 'OPTIONS') {
    return new NextResponse(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': req.headers.get('origin') ?? '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Max-Age': '86400',
      },
    })
  }

  // Для API-запросов — убираем Origin/Referer чтобы
  // бэкенд не отклонил запрос из-за Cloudflare-домена
  const headers = new Headers(req.headers)
  headers.delete('origin')
  headers.delete('referer')

  const response = NextResponse.next({ request: { headers } })

  // Прокидываем CORS-заголовки в ответ
  const origin = req.headers.get('origin') ?? '*'
  response.headers.set('Access-Control-Allow-Origin', origin)
  response.headers.set('Access-Control-Allow-Credentials', 'true')

  return response
}

export const config = {
  matcher: '/api/:path*',
}
