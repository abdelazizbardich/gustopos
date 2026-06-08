"""
GustoPOS Telegram Bot
Multi-language restaurant ordering and reservation bot.
"""
import logging
import os
from dotenv import load_dotenv
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, ReplyKeyboardMarkup, ReplyKeyboardRemove
from telegram.ext import (
    Application, CommandHandler, MessageHandler, CallbackQueryHandler,
    ConversationHandler, filters, ContextTypes,
)
from utils.i18n import t
from utils import api as backend

load_dotenv()

logging.basicConfig(format="%(asctime)s - %(name)s - %(levelname)s - %(message)s", level=logging.INFO)
logger = logging.getLogger(__name__)

TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")

# Conversation states
(
    MAIN_MENU,
    BROWSE_CATEGORY,
    BROWSE_PRODUCTS,
    CART_VIEW,
    CHECKOUT_NAME,
    CHECKOUT_PHONE,
    CHECKOUT_TYPE,
    CHECKOUT_NOTES,
    RES_DATE,
    RES_TIME,
    RES_GUESTS,
    RES_NOTES,
) = range(12)


def get_lang(context: ContextTypes.DEFAULT_TYPE) -> str:
    return context.user_data.get("lang", "en")


def get_cart(context: ContextTypes.DEFAULT_TYPE) -> dict:
    if "cart" not in context.user_data:
        context.user_data["cart"] = {}
    return context.user_data["cart"]


def cart_total(cart: dict) -> float:
    return sum(item["price"] * item["qty"] for item in cart.values())


def main_menu_keyboard(lang: str):
    return ReplyKeyboardMarkup(
        [
            [t("menu_browse", lang), t("my_orders", lang)],
            [t("reserve_table", lang), t("contact", lang)],
        ],
        resize_keyboard=True,
    )


# ── /start ────────────────────────────────────────────────────────────────────

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = update.effective_user.language_code or "en"
    lang = lang[:2] if lang[:2] in ["en", "ar", "fr"] else "en"
    context.user_data["lang"] = lang
    await update.message.reply_text(t("start", lang), reply_markup=main_menu_keyboard(lang))
    return MAIN_MENU


# ── Main menu router ──────────────────────────────────────────────────────────

async def main_menu_handler(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    text = update.message.text

    if text == t("menu_browse", lang):
        return await show_categories(update, context)
    elif text == t("my_orders", lang):
        return await show_my_orders(update, context)
    elif text == t("reserve_table", lang):
        await update.message.reply_text(t("ask_date", lang), reply_markup=ReplyKeyboardRemove())
        return RES_DATE
    elif text == t("contact", lang):
        await update.message.reply_text(t("contact_info", lang), reply_markup=main_menu_keyboard(lang))
        return MAIN_MENU
    elif text == t("cart", lang):
        return await show_cart(update, context)
    return MAIN_MENU


# ── Categories ────────────────────────────────────────────────────────────────

async def show_categories(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    try:
        categories = await backend.get_categories()
    except Exception:
        categories = []

    if not categories:
        await update.message.reply_text("No categories available.", reply_markup=main_menu_keyboard(lang))
        return MAIN_MENU

    keyboard = [[InlineKeyboardButton(c["name"], callback_data=f"cat_{c['id']}")] for c in categories]
    keyboard.append([InlineKeyboardButton(t("cart", lang), callback_data="show_cart")])
    await update.message.reply_text(
        "🍽️ Choose a category:",
        reply_markup=InlineKeyboardMarkup(keyboard),
    )
    return BROWSE_CATEGORY


async def category_selected(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    lang = get_lang(context)

    if query.data == "show_cart":
        return await show_cart_inline(query, context)

    category_id = int(query.data.split("_")[1])
    context.user_data["current_category_id"] = category_id
    try:
        products = await backend.get_products(category_id)
    except Exception:
        products = []

    if not products:
        await query.edit_message_text("No products in this category.")
        return BROWSE_CATEGORY

    keyboard = []
    for p in products:
        price = float(p["price"])
        avail = "✅" if p["available"] else "❌"
        keyboard.append([
            InlineKeyboardButton(f"{avail} {p['name']} — ${price:.2f}", callback_data=f"prod_{p['id']}_{price}_{p['name'][:20]}")
        ])
    keyboard.append([InlineKeyboardButton(t("back", lang), callback_data="back_categories")])
    await query.edit_message_text("Select a product:", reply_markup=InlineKeyboardMarkup(keyboard))
    return BROWSE_PRODUCTS


async def product_selected(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    lang = get_lang(context)

    if query.data == "show_cart":
        return await show_cart_inline(query, context)

    if query.data == "back_categories":
        try:
            categories = await backend.get_categories()
        except Exception:
            categories = []
        keyboard = [[InlineKeyboardButton(c["name"], callback_data=f"cat_{c['id']}")] for c in categories]
        await query.edit_message_text("Choose a category:", reply_markup=InlineKeyboardMarkup(keyboard))
        return BROWSE_CATEGORY

    parts = query.data.split("_", 3)  # prod_{id}_{price}_{name}
    product_id = parts[1]
    price = float(parts[2])
    name = parts[3] if len(parts) > 3 else "Item"

    cart = get_cart(context)
    if product_id in cart:
        cart[product_id]["qty"] += 1
    else:
        cart[product_id] = {"name": name, "price": price, "qty": 1}

    total = cart_total(cart)
    await query.answer(t("item_added", lang, name=name), show_alert=False)
    cat_id = context.user_data.get("current_category_id", 1)
    keyboard = [
        [InlineKeyboardButton(t("cart", lang) + f" ({len(cart)} items — ${total:.2f})", callback_data="show_cart")],
        [InlineKeyboardButton(t("back", lang), callback_data=f"cat_{cat_id}")],
    ]
    await query.edit_message_reply_markup(reply_markup=InlineKeyboardMarkup(keyboard))
    return BROWSE_PRODUCTS


# ── Cart ──────────────────────────────────────────────────────────────────────

async def show_cart(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    cart = get_cart(context)
    if not cart:
        await update.message.reply_text(t("cart_empty", lang), reply_markup=main_menu_keyboard(lang))
        return MAIN_MENU

    lines = [f"• {item['name']} x{item['qty']} — ${item['price'] * item['qty']:.2f}" for item in cart.values()]
    total = cart_total(cart)
    text = "🛒 Your Cart:\n\n" + "\n".join(lines) + f"\n\n{t('cart_total', lang, total=f'{total:.2f}')}"
    keyboard = [
        [InlineKeyboardButton(t("checkout", lang), callback_data="checkout")],
        [InlineKeyboardButton("🗑️ Clear Cart", callback_data="clear_cart")],
    ]
    await update.message.reply_text(text, reply_markup=InlineKeyboardMarkup(keyboard))
    return CART_VIEW


async def show_cart_inline(query, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    cart = get_cart(context)
    if not cart:
        await query.edit_message_text(t("cart_empty", lang))
        return BROWSE_CATEGORY

    lines = [f"• {item['name']} x{item['qty']} — ${item['price'] * item['qty']:.2f}" for item in cart.values()]
    total = cart_total(cart)
    text = "🛒 Your Cart:\n\n" + "\n".join(lines) + f"\n\n{t('cart_total', lang, total=f'{total:.2f}')}"
    keyboard = [
        [InlineKeyboardButton(t("checkout", lang), callback_data="checkout")],
        [InlineKeyboardButton("🗑️ Clear Cart", callback_data="clear_cart")],
    ]
    await query.edit_message_text(text, reply_markup=InlineKeyboardMarkup(keyboard))
    return CART_VIEW


async def cart_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    lang = get_lang(context)

    if query.data == "clear_cart":
        context.user_data["cart"] = {}
        await query.edit_message_text(t("cart_empty", lang))
        return MAIN_MENU

    if query.data == "checkout":
        await query.edit_message_text(t("ask_name", lang))
        return CHECKOUT_NAME

    return CART_VIEW


# ── Checkout flow ─────────────────────────────────────────────────────────────

async def checkout_name(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    context.user_data["checkout_name"] = update.message.text.strip()
    await update.message.reply_text(t("ask_phone", lang))
    return CHECKOUT_PHONE


async def checkout_phone(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    context.user_data["checkout_phone"] = update.message.text.strip()
    keyboard = [[t("delivery", lang), t("pickup", lang)]]
    await update.message.reply_text(t("ask_order_type", lang),
                                    reply_markup=ReplyKeyboardMarkup(keyboard, resize_keyboard=True, one_time_keyboard=True))
    return CHECKOUT_TYPE


async def checkout_type(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    text = update.message.text
    order_type = "delivery" if text == t("delivery", lang) else "pickup"
    context.user_data["checkout_type"] = order_type
    keyboard = [[t("skip", lang)]]
    await update.message.reply_text(t("ask_notes", lang),
                                    reply_markup=ReplyKeyboardMarkup(keyboard, resize_keyboard=True, one_time_keyboard=True))
    return CHECKOUT_NOTES


async def checkout_notes(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    notes = "" if update.message.text == t("skip", lang) else update.message.text.strip()
    context.user_data["checkout_notes"] = notes

    user = update.effective_user
    try:
        customer = await backend.get_or_create_customer(
            telegram_id=user.id,
            full_name=context.user_data["checkout_name"],
            phone=context.user_data.get("checkout_phone"),
        )
        cart = get_cart(context)
        items = [
            {"product_id": int(pid), "quantity": item["qty"], "unit_price": item["price"]}
            for pid, item in cart.items()
        ]
        order = await backend.place_order(
            customer_id=customer["id"],
            order_type=context.user_data["checkout_type"],
            notes=notes,
            items=items,
        )
        context.user_data["cart"] = {}
        await update.message.reply_text(
            t("order_placed", lang, order_id=order["id"]),
            reply_markup=main_menu_keyboard(lang),
        )
    except Exception as e:
        logger.error("Order placement failed: %s", e)
        await update.message.reply_text("❌ Could not place order. Please try again.", reply_markup=main_menu_keyboard(lang))

    return MAIN_MENU


# ── My Orders ─────────────────────────────────────────────────────────────────

async def show_my_orders(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    user = update.effective_user
    try:
        customer = await backend.get_or_create_customer(telegram_id=user.id, full_name=user.full_name or "Guest")
        orders = await backend.get_customer_orders(customer["id"])
    except Exception:
        orders = []

    if not orders:
        await update.message.reply_text(t("no_orders", lang), reply_markup=main_menu_keyboard(lang))
        return MAIN_MENU

    lines = []
    for o in orders:
        lines.append(t("order_status", lang, order_id=o["id"], status=o["status"], total=f"{float(o['total_amount']):.2f}"))
    await update.message.reply_text("\n\n".join(lines), reply_markup=main_menu_keyboard(lang))
    return MAIN_MENU


# ── Reservations ──────────────────────────────────────────────────────────────

async def res_date(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    text = update.message.text.strip()
    # Basic date validation
    import re
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", text):
        await update.message.reply_text(t("invalid_input", lang))
        return RES_DATE
    context.user_data["res_date"] = text
    await update.message.reply_text(t("ask_time", lang))
    return RES_TIME


async def res_time(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    text = update.message.text.strip()
    import re
    if not re.match(r"^\d{2}:\d{2}$", text):
        await update.message.reply_text(t("invalid_input", lang))
        return RES_TIME
    context.user_data["res_time"] = text
    await update.message.reply_text(t("ask_guests", lang))
    return RES_GUESTS


async def res_guests(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    text = update.message.text.strip()
    if not text.isdigit() or int(text) < 1:
        await update.message.reply_text(t("invalid_input", lang))
        return RES_GUESTS
    context.user_data["res_guests"] = int(text)
    keyboard = [[t("skip", lang)]]
    await update.message.reply_text(t("ask_notes", lang),
                                    reply_markup=ReplyKeyboardMarkup(keyboard, resize_keyboard=True, one_time_keyboard=True))
    return RES_NOTES


async def res_notes(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang = get_lang(context)
    notes = "" if update.message.text == t("skip", lang) else update.message.text.strip()
    user = update.effective_user
    try:
        customer = await backend.get_or_create_customer(telegram_id=user.id, full_name=user.full_name or "Guest")
        res = await backend.place_reservation(
            customer_id=customer["id"],
            res_date=context.user_data["res_date"],
            res_time=context.user_data["res_time"],
            guests=context.user_data["res_guests"],
            notes=notes,
        )
        await update.message.reply_text(
            t("reservation_placed", lang, res_id=res["id"]),
            reply_markup=main_menu_keyboard(lang),
        )
    except Exception as e:
        logger.error("Reservation failed: %s", e)
        await update.message.reply_text("❌ Could not submit reservation. Please try again.",
                                        reply_markup=main_menu_keyboard(lang))
    return MAIN_MENU


# ── Language selection ────────────────────────────────────────────────────────

async def lang_command(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    keyboard = [
        [InlineKeyboardButton("🇬🇧 English", callback_data="lang_en"),
         InlineKeyboardButton("🇸🇦 العربية", callback_data="lang_ar"),
         InlineKeyboardButton("🇫🇷 Français", callback_data="lang_fr")],
    ]
    await update.message.reply_text("Choose your language:", reply_markup=InlineKeyboardMarkup(keyboard))
    return MAIN_MENU


async def lang_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    lang = query.data.split("_")[1]
    context.user_data["lang"] = lang
    await query.edit_message_text(f"Language set! / تم تحديد اللغة! / Langue définie!")
    await query.message.reply_text(t("start", lang), reply_markup=main_menu_keyboard(lang))
    return MAIN_MENU


# ── Main ──────────────────────────────────────────────────────────────────────

def main():
    if not TOKEN:
        logger.error("TELEGRAM_BOT_TOKEN not set.")
        return

    app = Application.builder().token(TOKEN).build()

    conv = ConversationHandler(
        entry_points=[CommandHandler("start", start)],
        states={
            MAIN_MENU: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, main_menu_handler),
                CallbackQueryHandler(lang_callback, pattern="^lang_"),
            ],
            BROWSE_CATEGORY: [
                CallbackQueryHandler(category_selected, pattern="^(cat_|show_cart)"),
            ],
            BROWSE_PRODUCTS: [
                CallbackQueryHandler(product_selected),
            ],
            CART_VIEW: [
                CallbackQueryHandler(cart_callback),
            ],
            CHECKOUT_NAME: [MessageHandler(filters.TEXT & ~filters.COMMAND, checkout_name)],
            CHECKOUT_PHONE: [MessageHandler(filters.TEXT & ~filters.COMMAND, checkout_phone)],
            CHECKOUT_TYPE: [MessageHandler(filters.TEXT & ~filters.COMMAND, checkout_type)],
            CHECKOUT_NOTES: [MessageHandler(filters.TEXT & ~filters.COMMAND, checkout_notes)],
            RES_DATE: [MessageHandler(filters.TEXT & ~filters.COMMAND, res_date)],
            RES_TIME: [MessageHandler(filters.TEXT & ~filters.COMMAND, res_time)],
            RES_GUESTS: [MessageHandler(filters.TEXT & ~filters.COMMAND, res_guests)],
            RES_NOTES: [MessageHandler(filters.TEXT & ~filters.COMMAND, res_notes)],
        },
        fallbacks=[CommandHandler("start", start)],
        per_user=True,
    )

    app.add_handler(conv)
    app.add_handler(CommandHandler("lang", lang_command))

    logger.info("Bot started polling...")
    app.run_polling(allowed_updates=Update.ALL_TYPES)


if __name__ == "__main__":
    main()
