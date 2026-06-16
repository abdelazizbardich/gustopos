import bcrypt from 'bcryptjs'
import { supabaseAdmin } from '@/lib/supabase'
import { signToken } from '@/lib/auth'

export async function POST(request: Request) {
  const body = await request.json()
  const { email, password } = body

  if (!email || !password) {
    return Response.json({ detail: 'Email and password are required' }, { status: 400 })
  }

  const { data: user } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('email', email.toLowerCase())
    .single()

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return Response.json({ detail: 'Invalid credentials' }, { status: 401 })
  }

  if (!user.is_active) {
    return Response.json({ detail: 'Account is disabled' }, { status: 403 })
  }

  const access_token = signToken(user.id, user.role)
  const { password_hash, ...safeUser } = user
  return Response.json({ access_token, user: safeUser })
}
