import { NextRequest, NextResponse } from 'next/server'
import { handleMockRequest } from '@/lib/mock'

const MOCK_MODE = process.env.MOCK_MODE === 'true'
const GATEWAY_URL = process.env.GATEWAY_URL || 'http://localhost:8080'

async function proxyToGateway(req: NextRequest, path: string[]) {
  const url = new URL(`/api/${path.join('/')}`, GATEWAY_URL)
  url.search = req.nextUrl.search

  const headers = new Headers(req.headers)
  headers.delete('host')
  headers.delete('connection')
  headers.delete('content-length')

  const init: RequestInit = {
    method: req.method,
    headers,
    redirect: 'manual',
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const body = await req.text()
    if (body) {
      init.body = body
    }
  }

  const upstream = await fetch(url, init)
  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: upstream.headers,
  })
}

async function handler(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  const [resource] = path
  const forceRealData = resource === 'employees' || resource === 'discounts'

  if (MOCK_MODE && !forceRealData) {
    return handleMockRequest(req, path)
  }

  return proxyToGateway(req, path)
}

export const GET = handler
export const POST = handler
export const PUT = handler
export const PATCH = handler
export const DELETE = handler
export const OPTIONS = handler
