import { Telegraf, Markup, session } from 'telegraf'
import { supabaseAdmin } from '@/lib/supabase'

// ─── i18n ──────────────────────────────────────────────────────────────────────
const locales: Record<string, Record<string, string>> = {
  en: {
    start: 'Welcome to GustoPOS! 🍽️\nYour restaurant ordering assistant.\n\nChoose an option:',
    menu_browse: '🍽️ Browse Menu',
    my_orders: '📦 My Orders',
    reserve_table: '📅 Reserve Table',
    contact: '📞 Contact Restaurant',
    back: '⬅️ Back',
    cart: '🛒 View Cart',
    checkout: '✅ Checkout',
    cart_empty: 'Your cart is empty.',
    cart_total: 'Total: ${total}',
    order_placed: '✅ Order #{order_id} placed successfully!\nWe\'ll confirm it shortly.',
    order_status: 'Order #{order_id}\nStatus: {status}\nTotal: ${total}',
    no_orders: 'You have no orders yet.',
    ask_name: 'Please enter your full name:',
    ask_phone: 'Please enter your phone number:',
    ask_order_type: 'Delivery or Pickup?',
    delivery: '🚚 Delivery',
    pickup: '🏪 Pickup',
    ask_notes: 'Any special notes? (or skip)',
    skip: 'Skip',
    ask_date: 'Enter reservation date (YYYY-MM-DD):',
    ask_time: 'Enter reservation time (HH:MM):',
    ask_guests: 'How many guests?',
    reservation_placed: '✅ Reservation #{res_id} submitted!\nWe\'ll confirm it shortly.',
    contact_info: '📞 Call us: +1 234 567 8900\n📧 Email: hello@gustopos.com\n🕐 Hours: 9:00 - 22:00',
    invalid_input: '❌ Invalid input. Please try again.',
    item_added: '✅ {name} added to cart!',
    out_of_stock: 'Sorry, this item is out of stock.',
  },
  ar: {
    start: 'مرحباً بك في GustoPOS! 🍽️\nمساعدك لطلب الطعام من المطعم.\n\nاختر خياراً:',
    menu_browse: '🍽️ تصفح القائمة',
    my_orders: '📦 طلباتي',
    reserve_table: '📅 حجز طاولة',
    contact: '📞 تواصل مع المطعم',
    back: '⬅️ رجوع',
    cart: '🛒 عرض السلة',
    checkout: '✅ إتمام الطلب',
    cart_empty: 'سلة التسوق فارغة.',
    cart_total: 'الإجمالي: ${total}',
    order_placed: '✅ تم إرسال الطلب رقم #{order_id}!\nسنقوم بتأكيده قريباً.',
    order_status: 'الطلب #{order_id}\nالحالة: {status}\nالإجمالي: ${total}',
    no_orders: 'لا توجد طلبات سابقة.',
    ask_name: 'أدخل اسمك الكامل:',
    ask_phone: 'أدخل رقم هاتفك:',
    ask_order_type: 'توصيل أم استلام؟',
    delivery: '🚚 توصيل',
    pickup: '🏪 استلام',
    ask_notes: 'ملاحظات خاصة؟ (أو تخطى)',
    skip: 'تخطى',
    ask_date: 'أدخل تاريخ الحجز (YYYY-MM-DD):',
    ask_time: 'أدخل وقت الحجز (HH:MM):',
    ask_guests: 'كم عدد الأشخاص؟',
    reservation_placed: '✅ تم إرسال الحجز رقم #{res_id}!\nسنقوم بتأكيده قريباً.',
    contact_info: '📞 اتصل بنا: +1 234 567 8900\n📧 البريد: hello@gustopos.com\n🕐 ساعات العمل: 9:00 - 22:00',
    invalid_input: '❌ إدخال غير صالح. حاول مجدداً.',
    item_added: '✅ تم إضافة {name} للسلة!',
    out_of_stock: 'عذراً، هذا العنصر غير متوفر.',
  },
  fr: {
    start: 'Bienvenue sur GustoPOS! 🍽️\nVotre assistant de commande au restaurant.\n\nChoisissez une option:',
    menu_browse: '🍽️ Parcourir le Menu',
    my_orders: '📦 Mes Commandes',
    reserve_table: '📅 Réserver une Table',
    contact: '📞 Contacter le Restaurant',
    back: '⬅️ Retour',
    cart: '🛒 Voir le Panier',
    checkout: '✅ Commander',
    cart_empty: 'Votre panier est vide.',
    cart_total: 'Total: ${total}',
    order_placed: '✅ Commande #{order_id} passée avec succès!\nNous la confirmerons bientôt.',
    order_status: 'Commande #{order_id}\nStatut: {status}\nTotal: ${total}',
    no_orders: 'Vous n\'avez pas encore de commandes.',
    ask_name: 'Entrez votre nom complet:',
    ask_phone: 'Entrez votre numéro de téléphone:',
    ask_order_type: 'Livraison ou à emporter?',
    delivery: '🚚 Livraison',
    pickup: '🏪 À emporter',
    ask_notes: 'Notes spéciales? (ou ignorer)',
    skip: 'Ignorer',
    ask_date: 'Entrez la date de réservation (YYYY-MM-DD):',
    ask_time: 'Entrez l\'heure de réservation (HH:MM):',
    ask_guests: 'Combien d\'invités?',
    reservation_placed: '✅ Réservation #{res_id} soumise!\nNous la confirmerons bientôt.',
    contact_info: '📞 Appelez-nous: +1 234 567 8900\n📧 Email: hello@gustopos.com\n🕐 Horaires: 9:00 - 22:00',
    invalid_input: '❌ Entrée invalide. Veuillez réessayer.',
    item_added: '✅ {name} ajouté au panier!',
    out_of_stock: 'Désolé, cet article est en rupture de stock.',
  },
}

function t(key: string, lang = 'en', replacements: Record<string, string | number> = {}): string {
  const locale = locales[lang] || locales.en
  let text = locale[key] ?? key
  for (const [k, v] of Object.entries(replacements)) {
    text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
  }
  return text
}

// ─── Supabase session store ────────────────────────────────────────────────────
async function getSession(userId: number): Promise<Record<string, any>> {
  const { data } = await supabaseAdmin
    .from('bot_sessions')
    .select('data')
    .eq('user_id', userId)
    .single()
  return data?.data ?? {}
}

async function saveSession(userId: number, sessionData: Record<string, any>): Promise<void> {
  await supabaseAdmin
    .from('bot_sessions')
    .upsert({ user_id: userId, data: sessionData, updated_at: new Date().toISOString() })
}

// ─── API helpers ───────────────────────────────────────────────────────────────
async function getCategories() {
  const { data } = await supabaseAdmin
    .from('categories')
    .select('id, name')
    .eq('active', true)
    .order('sort_order')
  return data || []
}

async function getProducts(categoryId: number) {
  const { data } = await supabaseAdmin
    .from('products')
    .select('id, name, price, available')
    .eq('category_id', categoryId)
    .eq('available', true)
  return data || []
}

async function getProduct(productId: number) {
  const { data } = await supabaseAdmin
    .from('products')
    .select('id, name, price, available')
    .eq('id', productId)
    .single()
  return data
}

async function getOrCreateCustomer(telegramId: number, fullName: string, phone?: string) {
  const { data: existing } = await supabaseAdmin
    .from('customers')
    .select('*')
    .eq('telegram_id', telegramId)
    .single()

  if (existing) return existing

  const { data } = await supabaseAdmin
    .from('customers')
    .insert({ telegram_id: telegramId, full_name: fullName, phone_number: phone || null })
    .select()
    .single()

  return data
}

async function placeOrder(
  customerId: number,
  orderType: string,
  notes: string,
  items: Array<{ product_id: number; quantity: number; unit_price: number }>
) {
  let totalAmount = 0
  const orderItems = items.map((item) => {
    const subtotal = Number((item.quantity * item.unit_price).toFixed(2))
    totalAmount += subtotal
    return { ...item, subtotal }
  })

  const { data: order } = await supabaseAdmin
    .from('orders')
    .insert({ customer_id: customerId, status: 'new', order_type: orderType, total_amount: totalAmount.toFixed(2), notes: notes || null })
    .select()
    .single()

  if (!order) return null

  await supabaseAdmin
    .from('order_items')
    .insert(orderItems.map((i) => ({ ...i, order_id: order.id })))

  return order
}

async function getCustomerOrders(customerId: number) {
  const { data } = await supabaseAdmin
    .from('orders')
    .select('id, status, total_amount')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
    .limit(5)
  return data || []
}

async function placeReservation(
  customerId: number,
  resDate: string,
  resTime: string,
  guests: number,
  notes: string
) {
  const { data } = await supabaseAdmin
    .from('reservations')
    .insert({ customer_id: customerId, reservation_date: resDate, reservation_time: resTime, guest_count: guests, status: 'pending', notes: notes || null })
    .select()
    .single()
  return data
}

// ─── Bot setup ─────────────────────────────────────────────────────────────────
const STATES = {
  MAIN_MENU: 'MAIN_MENU',
  BROWSE_CATEGORY: 'BROWSE_CATEGORY',
  BROWSE_PRODUCTS: 'BROWSE_PRODUCTS',
  CART_VIEW: 'CART_VIEW',
  CHECKOUT_NAME: 'CHECKOUT_NAME',
  CHECKOUT_PHONE: 'CHECKOUT_PHONE',
  CHECKOUT_TYPE: 'CHECKOUT_TYPE',
  CHECKOUT_NOTES: 'CHECKOUT_NOTES',
  RES_DATE: 'RES_DATE',
  RES_TIME: 'RES_TIME',
  RES_GUESTS: 'RES_GUESTS',
  RES_NOTES: 'RES_NOTES',
}

function createBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN is required')

  const bot = new Telegraf(token)

  const getLang = (ctx: any) => ctx.session?.lang || 'en'
  const getCart = (ctx: any): Record<string, { name: string; price: number; qty: number }> => {
    if (!ctx.session.cart) ctx.session.cart = {}
    return ctx.session.cart
  }
  const cartTotal = (cart: Record<string, { price: number; qty: number }>) =>
    Object.values(cart).reduce((sum, item) => sum + item.price * item.qty, 0)

  const mainMenuKeyboard = (lang: string) =>
    Markup.keyboard([
      [t('menu_browse', lang), t('my_orders', lang)],
      [t('reserve_table', lang), t('contact', lang)],
    ]).resize()

  // Supabase-backed session middleware
  bot.use(async (ctx: any, next) => {
    const userId = ctx.from?.id
    if (!userId) return next()
    ctx.session = await getSession(userId)
    await next()
    await saveSession(userId, ctx.session)
  })

  bot.start(async (ctx: any) => {
    const userLang = ctx.from.language_code ? ctx.from.language_code.slice(0, 2) : 'en'
    const lang = ['en', 'ar', 'fr'].includes(userLang) ? userLang : 'en'
    ctx.session.lang = lang
    ctx.session.state = STATES.MAIN_MENU
    await ctx.reply(t('start', lang), mainMenuKeyboard(lang))
  })

  const showCategories = async (ctx: any) => {
    const lang = getLang(ctx)
    const categories = await getCategories()
    if (!categories.length) {
      await ctx.reply('No categories available.', mainMenuKeyboard(lang))
      ctx.session.state = STATES.MAIN_MENU
      return
    }
    const buttons = categories.map((c: any) => [Markup.button.callback(c.name, `cat_${c.id}`)])
    buttons.push([Markup.button.callback(t('cart', lang), 'show_cart')])
    await ctx.reply('🍽️ Choose a category:', Markup.inlineKeyboard(buttons))
    ctx.session.state = STATES.BROWSE_CATEGORY
  }

  const showCartInline = async (ctx: any) => {
    const lang = getLang(ctx)
    const cart = getCart(ctx)
    if (!Object.keys(cart).length) {
      await ctx.editMessageText(t('cart_empty', lang))
      return
    }
    const lines = Object.values(cart).map((item) => `• ${item.name} x${item.qty} — $${(item.price * item.qty).toFixed(2)}`)
    const total = cartTotal(cart).toFixed(2)
    const text = `🛒 Your Cart:\n\n${lines.join('\n')}\n\n${t('cart_total', lang, { total })}`
    await ctx.editMessageText(
      text,
      Markup.inlineKeyboard([
        [Markup.button.callback(t('checkout', lang), 'checkout')],
        [Markup.button.callback('🗑️ Clear Cart', 'clear_cart')],
      ])
    )
    ctx.session.state = STATES.CART_VIEW
  }

  const showProductList = async (ctx: any, categoryId: number) => {
    const lang = getLang(ctx)
    const products = await getProducts(categoryId)
    if (!products.length) {
      await ctx.editMessageText('No products in this category.')
      return
    }
    const buttons = products.map((p: any) => [
      Markup.button.callback(`✅ ${p.name} — $${Number(p.price).toFixed(2)}`, `prod_${p.id}`),
    ])
    buttons.push([Markup.button.callback(t('back', lang), 'back_categories')])
    await ctx.editMessageText('Select a product:', Markup.inlineKeyboard(buttons))
    ctx.session.state = STATES.BROWSE_PRODUCTS
  }

  bot.action(/cat_(\d+)/, async (ctx: any) => {
    await ctx.answerCbQuery()
    const categoryId = Number(ctx.match[1])
    ctx.session.currentCategoryId = categoryId
    await showProductList(ctx, categoryId)
  })

  bot.action('show_cart', async (ctx: any) => {
    await ctx.answerCbQuery()
    await showCartInline(ctx)
  })

  bot.action('back_categories', async (ctx: any) => {
    await ctx.answerCbQuery()
    await showCategories(ctx)
  })

  bot.action(/prod_(\d+)/, async (ctx: any) => {
    const lang = getLang(ctx)
    const productId = Number(ctx.match[1])
    const product = await getProduct(productId)
    if (!product || !product.available) {
      await ctx.answerCbQuery(t('out_of_stock', lang))
      return
    }
    await ctx.answerCbQuery()
    const cart = getCart(ctx)
    const key = String(product.id)
    if (cart[key]) {
      cart[key].qty += 1
    } else {
      cart[key] = { name: product.name, price: Number(product.price), qty: 1 }
    }
    await ctx.answerCbQuery(t('item_added', lang, { name: product.name }))
    const total = cartTotal(cart).toFixed(2)
    await ctx.editMessageReplyMarkup(
      Markup.inlineKeyboard([
        [Markup.button.callback(`${t('cart', lang)} (${Object.keys(cart).length} items — $${total})`, 'show_cart')],
        [Markup.button.callback(t('back', lang), `cat_${ctx.session.currentCategoryId || 0}`)],
      ]).reply_markup
    )
  })

  bot.action('clear_cart', async (ctx: any) => {
    await ctx.answerCbQuery()
    ctx.session.cart = {}
    await ctx.editMessageText(t('cart_empty', getLang(ctx)))
    ctx.session.state = STATES.MAIN_MENU
  })

  bot.action('checkout', async (ctx: any) => {
    await ctx.answerCbQuery()
    ctx.session.state = STATES.CHECKOUT_NAME
    await ctx.editMessageText(t('ask_name', getLang(ctx)))
  })

  bot.on('text', async (ctx: any) => {
    const lang = getLang(ctx)
    const text = ctx.message.text

    switch (ctx.session.state) {
      case STATES.MAIN_MENU:
        if (text === t('menu_browse', lang)) return showCategories(ctx)
        if (text === t('my_orders', lang)) {
          const customer = await getOrCreateCustomer(ctx.from.id, `${ctx.from.first_name || ''} ${ctx.from.last_name || ''}`)
          const orders = await getCustomerOrders(customer.id)
          if (!orders.length) return ctx.reply(t('no_orders', lang), mainMenuKeyboard(lang))
          return ctx.reply(
            orders.map((o: any) => t('order_status', lang, { order_id: o.id, status: o.status, total: Number(o.total_amount).toFixed(2) })).join('\n\n'),
            mainMenuKeyboard(lang)
          )
        }
        if (text === t('reserve_table', lang)) {
          ctx.session.state = STATES.RES_DATE
          return ctx.reply(t('ask_date', lang), Markup.removeKeyboard())
        }
        if (text === t('contact', lang)) {
          await ctx.reply(t('contact_info', lang), mainMenuKeyboard(lang))
          return
        }
        break

      case STATES.CHECKOUT_NAME:
        ctx.session.checkoutName = text.trim()
        ctx.session.state = STATES.CHECKOUT_PHONE
        return ctx.reply(t('ask_phone', lang))

      case STATES.CHECKOUT_PHONE:
        ctx.session.checkoutPhone = text.trim()
        ctx.session.state = STATES.CHECKOUT_TYPE
        return ctx.reply(
          t('ask_order_type', lang),
          Markup.keyboard([[t('delivery', lang), t('pickup', lang)]]).resize().oneTime()
        )

      case STATES.CHECKOUT_TYPE:
        if (![t('delivery', lang), t('pickup', lang)].includes(text)) {
          return ctx.reply(t('invalid_input', lang))
        }
        ctx.session.checkoutType = text === t('delivery', lang) ? 'delivery' : 'pickup'
        ctx.session.state = STATES.CHECKOUT_NOTES
        return ctx.reply(t('ask_notes', lang), Markup.keyboard([[t('skip', lang)]]).resize().oneTime())

      case STATES.CHECKOUT_NOTES: {
        const notes = text === t('skip', lang) ? '' : text
        const cart = getCart(ctx)
        if (!Object.keys(cart).length) {
          ctx.session.state = STATES.MAIN_MENU
          return ctx.reply(t('cart_empty', lang), mainMenuKeyboard(lang))
        }
        const customer = await getOrCreateCustomer(ctx.from.id, `${ctx.from.first_name || ''} ${ctx.from.last_name || ''}`, ctx.session.checkoutPhone)
        const order = await placeOrder(
          customer.id,
          ctx.session.checkoutType,
          notes,
          Object.keys(cart).map((key) => ({ product_id: Number(key), quantity: cart[key].qty, unit_price: cart[key].price }))
        )
        ctx.session.cart = {}
        ctx.session.state = STATES.MAIN_MENU
        return ctx.reply(t('order_placed', lang, { order_id: order?.id ?? '?' }), mainMenuKeyboard(lang))
      }

      case STATES.RES_DATE:
        ctx.session.reservationDate = text.trim()
        ctx.session.state = STATES.RES_TIME
        return ctx.reply(t('ask_time', lang))

      case STATES.RES_TIME:
        ctx.session.reservationTime = text.trim()
        ctx.session.state = STATES.RES_GUESTS
        return ctx.reply(t('ask_guests', lang))

      case STATES.RES_GUESTS:
        ctx.session.reservationGuests = Number(text.trim()) || 1
        ctx.session.state = STATES.RES_NOTES
        return ctx.reply(t('ask_notes', lang), Markup.keyboard([[t('skip', lang)]]).resize().oneTime())

      case STATES.RES_NOTES: {
        const notes = text === t('skip', lang) ? '' : text
        const customer = await getOrCreateCustomer(ctx.from.id, `${ctx.from.first_name || ''} ${ctx.from.last_name || ''}`)
        const reservation = await placeReservation(
          customer.id,
          ctx.session.reservationDate,
          ctx.session.reservationTime,
          ctx.session.reservationGuests,
          notes
        )
        ctx.session.state = STATES.MAIN_MENU
        return ctx.reply(t('reservation_placed', lang, { res_id: reservation?.id ?? '?' }), mainMenuKeyboard(lang))
      }

      default:
        return ctx.reply(t('invalid_input', lang), mainMenuKeyboard(lang))
    }
  })

  return bot
}

// ─── Webhook handler ───────────────────────────────────────────────────────────
export async function POST(request: Request) {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    return Response.json({ error: 'Bot token not configured' }, { status: 500 })
  }

  try {
    const bot = createBot()
    const body = await request.json()
    await bot.handleUpdate(body)
    return Response.json({ ok: true })
  } catch (error) {
    console.error('Bot webhook error:', error)
    return Response.json({ error: 'Internal error' }, { status: 500 })
  }
}
