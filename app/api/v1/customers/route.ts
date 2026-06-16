import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

export async function GET(request: Request) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const url = new URL(request.url)
  const skip = Number(url.searchParams.get('skip')) || 0
  const limit = Number(url.searchParams.get('limit')) || 100

  const { data, error } = await supabaseAdmin
    .from('customers')
    .select('*')
    .order('created_at', { ascending: false })
    .range(skip, skip + limit - 1)

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json(data || [])
}

export async function POST(request: Request) {
  const body = await request.json()
  const { telegram_id, full_name, phone_number } = body

  if (!full_name) {
    return Response.json({ detail: 'full_name is required' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('customers')
    .insert({
      telegram_id: telegram_id || null,
      full_name,
      phone_number: phone_number || null,
    })
    .select()
    .single()

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json(data, { status: 201 })
}
