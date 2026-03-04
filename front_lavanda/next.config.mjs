/** @type {import('next').NextConfig} */

// ─── API Gateway: единая точка входа для всех микросервисов ───
// Все запросы идут через Gateway (порт 8080), который обеспечивает:
//   • Централизованную JWT-валидацию
//   • Rate Limiting (Redis)
//   • Логирование запросов с Correlation ID
//   • Маршрутизацию к нужному микросервису
const GATEWAY_URL = process.env.GATEWAY_URL || 'http://localhost:8080'
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:8086/auth-service'

const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      // ═══ WebSocket → Order Service (STOMP over SockJS) ═══
      {
        source: '/ws/:path*',
        destination: `${GATEWAY_URL}/ws/:path*`,
      },
      // ═══ Auth Service → напрямую (минуя Gateway) ═══
      {
        source: '/api/auth/:path*',
        destination: `${AUTH_SERVICE_URL}/api/auth/:path*`,
      },
      // ═══ Все остальные API-запросы → API Gateway (порт 8080) ═══
      {
        source: '/api/:path*',
        destination: `${GATEWAY_URL}/api/:path*`,
      },
    ]
  },
}

export default nextConfig
