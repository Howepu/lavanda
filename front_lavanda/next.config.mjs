/** @type {import('next').NextConfig} */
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
      // Orders
      {
        source: '/api/orders',
        destination: 'http://localhost:8081/order-service/api/orders',
      },
      {
        source: '/api/orders/:path*',
        destination: 'http://localhost:8081/order-service/api/orders/:path*',
      },
      // Products
      {
        source: '/api/products',
        destination: 'http://localhost:8082/inventory-service/api/products',
      },
      {
        source: '/api/products/:path*',
        destination: 'http://localhost:8082/inventory-service/api/products/:path*',
      },
      // Categories
      {
        source: '/api/categories',
        destination: 'http://localhost:8082/inventory-service/api/categories',
      },
      {
        source: '/api/categories/:path*',
        destination: 'http://localhost:8082/inventory-service/api/categories/:path*',
      },
      // Employees
      {
        source: '/api/employees',
        destination: 'http://localhost:8083/employee-service/api/employees',
      },
      {
        source: '/api/employees/:path*',
        destination: 'http://localhost:8083/employee-service/api/employees/:path*',
      },
      // Discounts
      {
        source: '/api/discounts',
        destination: 'http://localhost:8084/discount-service/api/discounts',
      },
      {
        source: '/api/discounts/:path*',
        destination: 'http://localhost:8084/discount-service/api/discounts/:path*',
      },
      // Analytics
      {
        source: '/api/analytics',
        destination: 'http://localhost:8082/inventory-service/api/analytics',
      },
      {
        source: '/api/analytics/:path*',
        destination: 'http://localhost:8082/inventory-service/api/analytics/:path*',
      },
      // Floristic Products
      {
        source: '/api/floristic-products',
        destination: 'http://localhost:8082/inventory-service/api/floristic-products',
      },
      {
        source: '/api/floristic-products/:path*',
        destination: 'http://localhost:8082/inventory-service/api/floristic-products/:path*',
      },
      // Bouquet Service - Bouquet Templates (товары/букеты)
      {
        source: '/api/bouquet-templates',
        destination: 'http://localhost:8085/bouquet-service/api/bouquet-templates',
      },
      {
        source: '/api/bouquet-templates/:path*',
        destination: 'http://localhost:8085/bouquet-service/api/bouquet-templates/:path*',
      },
      // Bouquet Service - Bouquet Categories
      {
        source: '/api/bouquet-categories',
        destination: 'http://localhost:8085/bouquet-service/api/bouquet-categories',
      },
      {
        source: '/api/bouquet-categories/:path*',
        destination: 'http://localhost:8085/bouquet-service/api/bouquet-categories/:path*',
      },
      // Bouquet Service - Assembled Bouquets
      {
        source: '/api/bouquets',
        destination: 'http://localhost:8085/bouquet-service/api/bouquets',
      },
      {
        source: '/api/bouquets/:path*',
        destination: 'http://localhost:8085/bouquet-service/api/bouquets/:path*',
      },
      // Freshness Calendar
      {
        source: '/api/freshness',
        destination: 'http://localhost:8082/inventory-service/api/freshness',
      },
      {
        source: '/api/freshness/:path*',
        destination: 'http://localhost:8082/inventory-service/api/freshness/:path*',
      },
      // Forecast Service (Python)
      {
        source: '/api/forecast/orders',
        destination: 'http://localhost:8090/api/forecast/orders',
      },
      {
        source: '/api/forecast/revenue',
        destination: 'http://localhost:8090/api/forecast/revenue',
      },
      {
        source: '/api/forecast/product',
        destination: 'http://localhost:8090/api/forecast/product',
      },
      {
        source: '/api/forecast/products',
        destination: 'http://localhost:8090/api/forecast/products',
      },
      // Auth Service
      {
        source: '/api/auth',
        destination: 'http://localhost:8086/auth-service/api/auth',
      },
      {
        source: '/api/auth/:path*',
        destination: 'http://localhost:8086/auth-service/api/auth/:path*',
      },
      // Reports (Order Service)
      {
        source: '/api/reports/:path*',
        destination: 'http://localhost:8081/order-service/api/reports/:path*',
      },
    ]
  },
}

export default nextConfig
