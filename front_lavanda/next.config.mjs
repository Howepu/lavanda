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
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [{ key: 'cf-access-bypass', value: '1' }],
      },
    ]
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async rewrites() {
    // В mock-режиме (Vercel) rewrites не нужны — все запросы обрабатывает
    // catch-all роут /app/api/[...path]/route.ts.
    // В обычном режиме используем beforeFiles, чтобы обойти catch-all API-роут.
    if (process.env.MOCK_MODE === 'true') {
      return { beforeFiles: [], afterFiles: [{ source: '/ws/:path*', destination: `${GATEWAY_URL}/ws/:path*` }], fallback: [] }
    }
    return {
      beforeFiles: [
        { source: '/api/auth/:path*', destination: `${AUTH_SERVICE_URL}/api/auth/:path*` },
        { source: '/api/:path*', destination: `${GATEWAY_URL}/api/:path*` },
      ],
      afterFiles: [
        { source: '/ws/:path*', destination: `${GATEWAY_URL}/ws/:path*` },
      ],
      fallback: [],
    }
  },
}

export default nextConfig
