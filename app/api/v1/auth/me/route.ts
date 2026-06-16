import { requireAuth } from '@/lib/auth'

export async function GET(request: Request) {
  const result = await requireAuth(request)
  if (result instanceof Response) return result
  return Response.json(result)
}
