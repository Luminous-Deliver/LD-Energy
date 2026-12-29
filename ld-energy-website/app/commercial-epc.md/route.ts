import { markdownResponse } from '@/lib/markdown-pages'

export const runtime = 'edge'
export const dynamic = 'force-static'

export function GET() {
  return markdownResponse('commercial-epc')
}
