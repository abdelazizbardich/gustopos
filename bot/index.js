// load envs
const { loadEnvFile } = require('node:process');
loadEnvFile('../.env');
const path = require('path');
const fs = require('fs');
const { Telegraf, Markup, session } = require('telegraf');
const api = require('./utils/api');
const i18n = require('./utils/i18n');


const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
}

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
if (!TOKEN) {
  throw new Error('TELEGRAM_BOT_TOKEN is required');
}

const bot = new Telegraf(TOKEN);
bot.use(session());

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
};

const getLang = (ctx) => ctx.session.lang || 'en';
const getCart = (ctx) => {
  if (!ctx.session.cart) ctx.session.cart = {};
  return ctx.session.cart;
};

const cartTotal = (cart) => Object.values(cart).reduce((sum, item) => sum + item.price * item.qty, 0);

const mainMenuKeyboard = (lang) => Markup.keyboard([
  [i18n.t('menu_browse', lang), i18n.t('my_orders', lang)],
  [i18n.t('reserve_table', lang), i18n.t('contact', lang)],
]).resize();

bot.start(async (ctx) => {
  const userLang = ctx.from.language_code ? ctx.from.language_code.slice(0, 2) : 'en';
  const lang = ['en', 'ar', 'fr'].includes(userLang) ? userLang : 'en';
  ctx.session.lang = lang;
  ctx.session.state = STATES.MAIN_MENU;
  await ctx.reply(i18n.t('start', lang), mainMenuKeyboard(lang));
});

const showCategories = async (ctx) => {
  const lang = getLang(ctx);
  let categories = [];
  try {
    categories = await api.getCategories();
  } catch (error) {
    categories = [];
  }

  if (!categories.length) {
    await ctx.reply('No categories available.', mainMenuKeyboard(lang));
    ctx.session.state = STATES.MAIN_MENU;
    return;
  }

  const buttons = categories.map((category) => [Markup.button.callback(category.name, `cat_${category.id}`)]);
  buttons.push([Markup.button.callback(i18n.t('cart', lang), 'show_cart')]);
  await ctx.reply('🍽️ Choose a category:', Markup.inlineKeyboard(buttons));
  ctx.session.state = STATES.BROWSE_CATEGORY;
};

const showCartInline = async (ctx) => {
  const lang = getLang(ctx);
  const cart = getCart(ctx);
  if (!Object.keys(cart).length) {
    await ctx.editMessageText(i18n.t('cart_empty', lang));
    return;
  }

  const lines = Object.values(cart).map((item) => `• ${item.name} x${item.qty} — $${(item.price * item.qty).toFixed(2)}`);
  const total = cartTotal(cart).toFixed(2);
  const text = `🛒 Your Cart:\n\n${lines.join('\n')}\n\n${i18n.t('cart_total', lang, { total })}`;
  await ctx.editMessageText(text, Markup.inlineKeyboard([
    [Markup.button.callback(i18n.t('checkout', lang), 'checkout')],
    [Markup.button.callback('🗑️ Clear Cart', 'clear_cart')],
  ]));
  ctx.session.state = STATES.CART_VIEW;
};

const showProductList = async (ctx, categoryId) => {
  const lang = getLang(ctx);
  const products = await api.getProducts(categoryId);
  if (!products.length) {
    await ctx.editMessageText('No products in this category.');
    return;
  }

  const buttons = products.map((product) => {
    const avail = product.available ? '✅' : '❌';
    return [Markup.button.callback(`${avail} ${product.name} — $${Number(product.price).toFixed(2)}`, `prod_${product.id}`)];
  });
  buttons.push([Markup.button.callback(i18n.t('back', lang), 'back_categories')]);
  await ctx.editMessageText('Select a product:', Markup.inlineKeyboard(buttons));
  ctx.session.state = STATES.BROWSE_PRODUCTS;
};

bot.action(/cat_(\d+)/, async (ctx) => {
  await ctx.answerCbQuery();
  const categoryId = Number(ctx.match[1]);
  ctx.session.currentCategoryId = categoryId;
  await showProductList(ctx, categoryId);
});

bot.action('show_cart', async (ctx) => {
  await ctx.answerCbQuery();
  await showCartInline(ctx);
});

bot.action('back_categories', async (ctx) => {
  await ctx.answerCbQuery();
  await showCategories(ctx);
});

bot.action(/prod_(\d+)/, async (ctx) => {
  await ctx.answerCbQuery();
  const productId = Number(ctx.match[1]);
  const product = await api.getProduct(productId);

  if (!product || !product.available) {
    await ctx.answerCbQuery(i18n.t('out_of_stock', getLang(ctx)));
    return;
  }

  const cart = getCart(ctx);
  const key = String(product.id);
  if (cart[key]) {
    cart[key].qty += 1;
  } else {
    cart[key] = { name: product.name, price: Number(product.price), qty: 1 };
  }

  await ctx.answerCbQuery(i18n.t('item_added', getLang(ctx), { name: product.name }));
  const total = cartTotal(cart).toFixed(2);
  const buttons = [
    [Markup.button.callback(`${i18n.t('cart', getLang(ctx))} (${Object.keys(cart).length} items — $${total})`, 'show_cart')],
    [Markup.button.callback(i18n.t('back', getLang(ctx)), `cat_${ctx.session.currentCategoryId || 0}`)],
  ];
  await ctx.editMessageReplyMarkup(Markup.inlineKeyboard(buttons));
});

bot.action('clear_cart', async (ctx) => {
  await ctx.answerCbQuery();
  ctx.session.cart = {};
  await ctx.editMessageText(i18n.t('cart_empty', getLang(ctx)));
  ctx.session.state = STATES.MAIN_MENU;
});

bot.action('checkout', async (ctx) => {
  await ctx.answerCbQuery();
  ctx.session.state = STATES.CHECKOUT_NAME;
  await ctx.editMessageText(i18n.t('ask_name', getLang(ctx)));
});

bot.on('text', async (ctx) => {
  const lang = getLang(ctx);
  const text = ctx.message.text;

  switch (ctx.session.state) {
    case STATES.MAIN_MENU:
      if (text === i18n.t('menu_browse', lang)) return showCategories(ctx);
      if (text === i18n.t('my_orders', lang)) {
        const customer = await api.getOrCreateCustomer(ctx.from.id, `${ctx.from.first_name || ''} ${ctx.from.last_name || ''}`);
        const orders = await api.getCustomerOrders(customer.id);
        if (!orders.length) {
          return ctx.reply(i18n.t('no_orders', lang), mainMenuKeyboard(lang));
        }
        return ctx.reply(orders.map((order) => i18n.t('order_status', lang, { order_id: order.id, status: order.status, total: Number(order.total_amount).toFixed(2) })).join('\n\n'), mainMenuKeyboard(lang));
      }
      if (text === i18n.t('reserve_table', lang)) {
        ctx.session.state = STATES.RES_DATE;
        return ctx.reply(i18n.t('ask_date', lang), Markup.removeKeyboard());
      }
      if (text === i18n.t('contact', lang)) {
        await ctx.reply(i18n.t('contact_info', lang), mainMenuKeyboard(lang));
        return;
      }
      break;

    case STATES.CHECKOUT_NAME:
      ctx.session.checkoutName = text.trim();
      ctx.session.state = STATES.CHECKOUT_PHONE;
      return ctx.reply(i18n.t('ask_phone', lang));

    case STATES.CHECKOUT_PHONE:
      ctx.session.checkoutPhone = text.trim();
      ctx.session.state = STATES.CHECKOUT_TYPE;
      return ctx.reply(i18n.t('ask_order_type', lang), Markup.keyboard([[i18n.t('delivery', lang), i18n.t('pickup', lang)]]).resize().oneTime());

    case STATES.CHECKOUT_TYPE:
      if (![i18n.t('delivery', lang), i18n.t('pickup', lang)].includes(text)) {
        return ctx.reply(i18n.t('invalid_input', lang));
      }
      ctx.session.checkoutType = text === i18n.t('delivery', lang) ? 'delivery' : 'pickup';
      ctx.session.state = STATES.CHECKOUT_NOTES;
      return ctx.reply(i18n.t('ask_notes', lang), Markup.keyboard([[i18n.t('skip', lang)]]).resize().oneTime());

    case STATES.CHECKOUT_NOTES: {
      const notes = text === i18n.t('skip', lang) ? '' : text;
      const cart = getCart(ctx);
      if (!Object.keys(cart).length) {
        ctx.session.state = STATES.MAIN_MENU;
        return ctx.reply(i18n.t('cart_empty', lang), mainMenuKeyboard(lang));
      }
      const customer = await api.getOrCreateCustomer(ctx.from.id, `${ctx.from.first_name || ''} ${ctx.from.last_name || ''}`, ctx.session.checkoutPhone);
      const order = await api.placeOrder(customer.id, ctx.session.checkoutType, notes, Object.keys(cart).map((key) => ({
        product_id: Number(key),
        quantity: cart[key].qty,
        unit_price: cart[key].price,
      })));
      ctx.session.cart = {};
      ctx.session.state = STATES.MAIN_MENU;
      return ctx.reply(i18n.t('order_placed', lang, { order_id: order.id }), mainMenuKeyboard(lang));
    }

    case STATES.RES_DATE:
      ctx.session.reservationDate = text.trim();
      ctx.session.state = STATES.RES_TIME;
      return ctx.reply(i18n.t('ask_time', lang));

    case STATES.RES_TIME:
      ctx.session.reservationTime = text.trim();
      ctx.session.state = STATES.RES_GUESTS;
      return ctx.reply(i18n.t('ask_guests', lang));

    case STATES.RES_GUESTS:
      ctx.session.reservationGuests = Number(text.trim()) || 1;
      ctx.session.state = STATES.RES_NOTES;
      return ctx.reply(i18n.t('ask_notes', lang), Markup.keyboard([[i18n.t('skip', lang)]]).resize().oneTime());

    case STATES.RES_NOTES: {
      const notes = text === i18n.t('skip', lang) ? '' : text;
      const customer = await api.getOrCreateCustomer(ctx.from.id, `${ctx.from.first_name || ''} ${ctx.from.last_name || ''}`);
      const reservation = await api.placeReservation(
        customer.id,
        ctx.session.reservationDate,
        ctx.session.reservationTime,
        ctx.session.reservationGuests,
        notes,
      );
      ctx.session.state = STATES.MAIN_MENU;
      return ctx.reply(i18n.t('reservation_placed', lang, { res_id: reservation.id }), mainMenuKeyboard(lang));
    }

    default:
      return ctx.reply(i18n.t('invalid_input', lang), mainMenuKeyboard(lang));
  }
});

bot.launch().then(() => {
  // eslint-disable-next-line no-console
  console.log('Telegram bot started');
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
