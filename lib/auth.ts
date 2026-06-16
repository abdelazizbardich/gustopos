import jwt from 'jsonwebtoken'
import { supabaseAdmin } from './supabase'

const SECRET = process.env.JWT_SECRET || 'change-this-to-a-long-random-secret'
const EXPIRE_MINUTES = parseInt(process.env.JWT_EXPIRE_MINUTES || '1440', 10)

export interface TokenPayload {
  sub: string
  role: string
}

export interface AuthUser {
  id: number
  name: string
  email: string
  role: string
  is_active: boolean
  created_at: string
}

export function signToken(userId: number, role: string): string {
  return jwt.sign({ sub: String(userId), role }, SECRET, {
    expiresIn: `${EXPIRE_MINUTES}m`,
  })
}

export function getTokenFromHeader(authHeader: string | null): string | null {
  if (!authHeader) return null
  const parts = authHeader.split(' ')
  if (parts.length !== 2 || parts[0] !== 'Bearer') return null
  return parts[1]
}

export async function getUserFromToken(token: string | null): Promise<AuthUser | null> {
  if (!token) return null
  try {
    const payload = jwt.verify(token, SECRET) as TokenPayload
    const userId = Number(payload.sub)
    if (!userId) return null

    const { data: user } = await supabaseAdmin
      .from('users')
      .select('id, name, email, role, is_active, created_at')
      .eq('id', userId)
      .single()

    if (!user || !user.is_active) return null
    return user as AuthUser
  } catch {
    return null
  }
}

export async function requireAuth(request: Request): Promise<AuthUser | Response> {
  const token = getTokenFromHeader(request.headers.get('authorization'))
  const user = await getUserFromToken(token)
  if (!user) {
    return Response.json({ detail: 'Authentication required' }, { status: 401 })
  }
  return user
}

export async function requireAdmin(request: Request): Promise<AuthUser | Response> {
  const token = getTokenFromHeader(request.headers.get('authorization'))
  const user = await getUserFromToken(token)
  if (!user) {
    return Response.json({ detail: 'Authentication required' }, { status: 401 })
  }
  if (user.role !== 'admin') {
    return Response.json({ detail: 'Admin access required' }, { status: 403 })
  }
  return user
}
