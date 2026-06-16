import { supabaseAdmin } from '@/lib/supabase'
import { requireAuth } from '@/lib/auth'

type Params = { params: { productId: string } }

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const BUCKET = 'product-images'

export async function POST(request: Request, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof Response) return auth

  const { data: product } = await supabaseAdmin
    .from('products')
    .select('id')
    .eq('id', params.productId)
    .single()

  if (!product) {
    return Response.json({ detail: 'Product not found' }, { status: 404 })
  }

  const formData = await request.formData()
  const file = formData.get('file') as File | null

  if (!file) {
    return Response.json({ detail: 'Image file is required' }, { status: 400 })
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return Response.json({ detail: 'Only JPEG, PNG, and WebP images are allowed' }, { status: 400 })
  }

  if (file.size > MAX_FILE_SIZE) {
    return Response.json({ detail: 'File size exceeds 5 MB limit' }, { status: 400 })
  }

  const ext = file.name.split('.').pop() || 'jpg'
  const filename = `${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`

  const arrayBuffer = await file.arrayBuffer()
  const { error: uploadError } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(filename, arrayBuffer, { contentType: file.type, upsert: false })

  if (uploadError) {
    return Response.json({ detail: uploadError.message }, { status: 500 })
  }

  const { data: urlData } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(filename)
  const imageUrl = urlData.publicUrl

  const { data, error } = await supabaseAdmin
    .from('products')
    .update({ image_url: imageUrl, updated_at: new Date().toISOString() })
    .eq('id', params.productId)
    .select()
    .single()

  if (error) {
    return Response.json({ detail: error.message }, { status: 500 })
  }

  return Response.json({ ...data, price: Number(data.price) })
}
