# GustoPOS — Restaurant Ordering & Reservation Platform

A production-ready SaaS restaurant management system featuring a Telegram bot for customers, a React admin dashboard for staff, a FastAPI backend, and PostgreSQL.

---

## Architecture

```
gustopos/
├── backend/          # FastAPI + SQLAlchemy + PostgreSQL
│   ├── app/
│   │   ├── api/v1/   # REST endpoints (auth, categories, products, orders, reservations, analytics)
│   │   ├── core/     # Config, database, security
│   │   ├── crud/     # Data access layer
│   │   ├── models/   # SQLAlchemy ORM models
│   │   └── schemas/  # Pydantic request/response models
│   ├── alembic/      # Database migrations
│   └── seed.py       # Demo data seed script
├── frontend/         # React + TypeScript + Tailwind CSS
│   └── src/
│       ├── pages/    # Dashboard, Orders, MenuItems, Categories, Reservations, Analytics
│       ├── components/ # Layout, UI primitives
│       ├── store/    # Zustand auth store
│       └── types/    # Shared TypeScript types
├── bot/              # Telegram bot (python-telegram-bot)
│   ├── bot.py        # Main bot with ConversationHandler
│   ├── locales/      # en.json, ar.json, fr.json
│   └── utils/        # API client, i18n helper
├── docker-compose.yml      # Development
├── docker-compose.prod.yml # Production (with Nginx + Certbot)
└── .env.example
```

---

## Quick Start (Docker)

### 1. Clone & configure

```bash
git clone <repo>
cd gustopos
cp .env.example .env
# Edit .env — set SECRET_KEY, TELEGRAM_BOT_TOKEN
```

### 2. Start development stack

```bash
docker compose up -d
```

Services:
| Service | URL |
|---------|-----|
| Admin dashboard | http://localhost |
| API + Swagger docs | http://localhost:8000/api/docs |
| PostgreSQL | localhost:5432 |

### 3. Seed demo data

```bash
docker compose exec backend python seed.py
```

### 4. Start Telegram bot (optional)

```bash
docker compose --profile bot up -d bot
```

---

## Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@gustopos.com | Admin1234! |
| Staff | staff@gustopos.com | Staff1234! |

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI 0.111, Python 3.12 |
| ORM | SQLAlchemy 2.0 + Alembic |
| Database | PostgreSQL 16 |
| Auth | JWT (python-jose) + bcrypt |
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS 3 |
| State | Zustand |
| Charts | Recharts |
| Bot | python-telegram-bot 21 |
| Container | Docker + Docker Compose |
| Web server | Nginx (production) |

---

## API Documentation

Interactive Swagger UI is auto-generated at `/api/docs`.

### Key Endpoints

```
POST   /api/v1/auth/login            Login (returns JWT)
GET    /api/v1/auth/me               Current user

GET    /api/v1/categories            List categories
POST   /api/v1/categories            Create category

GET    /api/v1/products              List products (filter by category, search)
POST   /api/v1/products              Create product
POST   /api/v1/products/{id}/image   Upload product image

GET    /api/v1/orders                List orders (filter by status, date)
POST   /api/v1/orders                Create order (used by bot)
PUT    /api/v1/orders/{id}/status    Update order status

GET    /api/v1/reservations          List reservations
POST   /api/v1/reservations          Create reservation (used by bot)
PUT    /api/v1/reservations/{id}     Update reservation status

GET    /api/v1/analytics/dashboard   KPI summary
GET    /api/v1/analytics/sales/daily Daily sales data
GET    /api/v1/analytics/products/top Top selling products
```

---

## Telegram Bot

The bot supports **English**, **Arabic**, and **French** (auto-detected from Telegram locale).

### Commands

| Command | Description |
|---------|-------------|
| `/start` | Main menu |
| `/lang` | Change language |

### Flow

1. **Browse Menu** → Categories → Products → Add to cart → Checkout
2. **My Orders** → View order history and status
3. **Reserve Table** → Date → Time → Guests → Confirmation
4. **Contact** → Restaurant contact info

---

## Local Development (without Docker)

### Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/Mac:
source .venv/bin/activate

pip install -r requirements.txt

# Set DATABASE_URL in .env
alembic upgrade head
python seed.py
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev   # http://localhost:3000
```

### Bot

```bash
cd bot
pip install -r requirements.txt
# Set TELEGRAM_BOT_TOKEN in .env
python bot.py
```

---

## Production Deployment

### 1. Prepare server (Ubuntu 22.04 recommended)

```bash
apt update && apt install -y docker.io docker-compose-plugin
```

### 2. Configure environment

```bash
cp .env.example .env
# Fill in: SECRET_KEY, POSTGRES_PASSWORD, TELEGRAM_BOT_TOKEN, DOMAIN, ADMIN_EMAIL
```

### 3. Build and deploy

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

### 4. Obtain SSL certificate

```bash
docker compose -f docker-compose.prod.yml run --rm certbot
docker compose -f docker-compose.prod.yml restart nginx
```

### 5. Seed production data

```bash
docker compose -f docker-compose.prod.yml exec backend python seed.py
```

---

## Security

- Passwords hashed with bcrypt
- JWT tokens with configurable expiry
- CORS whitelist enforced
- Rate limiting (100 req/min by default via slowapi)
- SQL injection protected via SQLAlchemy ORM parameterization
- File uploads: type-checked (JPEG/PNG/WebP only), size-limited (5 MB)
- Input validation via Pydantic

---

## User Roles

| Role | Permissions |
|------|------------|
| admin | Full access — users, products, categories, orders, reservations, analytics |
| staff | Manage orders and reservations |

---

## Database Schema

```
users           — admin/staff accounts
categories      — menu categories
products        — menu items with pricing
customers       — Telegram bot customers
orders          — customer orders
order_items     — line items per order
reservations    — table reservations
```

---

## Order Status Flow

`new` → `confirmed` → `preparing` → `ready` → `delivered`

Can be cancelled at any stage before `delivered`.

---

## License

MIT
