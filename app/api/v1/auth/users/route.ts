import bcrypt from 'bcryptjs'
import { supabaseAdmin } from '@/lib/supabase'
import { requireAdmin } from '@/lib/auth'

export async function POST(request: Request) {
  const auth = await requireAdmin(request)
  if (auth instanceof Response) return auth

  const body = await request.json()
  const { name, email, password, role } = body
  const allowedRoles = ['admin', 'staff']

  if (!name || !email || !password || !role) {
    return Response.json({ detail: 'Name, email, password, and role are required' }, { status: 400 })
  }

  if (!allowedRoles.includes(role)) {
    return Response.json({ detail: 'Invalid role' }, { status: 400 })
  }

  const { data: existing } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('email', email.toLowerCase())
    .single()

  if (existing) {
    return Response.json({ detail: 'Email already registered' }, { status: 400 })
  }

  const password_hash = bcrypt.hashSync(password, 10)
  const { data, error } = await supabaseAdmin
    .from('users')
    .insert({ name, email: email.toLowerCase(), password_hash, role, is_active: true })
    .select('id, name, email, role, is_active, created_at')
    .single()

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json(data, { status: 201 })
}
