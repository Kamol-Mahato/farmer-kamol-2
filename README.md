# Farmer Kamol

Official website of **Farmer Kamol (কৃষক কমল)** — focused on integrated agriculture, farming knowledge, agricultural products, and online services.

🌐 **Website:** https://farmerkamol.com

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Prisma ORM
- PostgreSQL (Supabase)
- Authentication & Authorization
- Supabase Storage
- Render (Production Hosting)

## Main Features

- 🛒 Product & Shop
- 📝 Agricultural Blog
- 🎥 Farming Videos / Media
- 👤 Customer Authentication
- 📦 Order Management
- 👨‍💼 Admin & Agent Panel
- 🧾 Invoice & Order Management
- 📍 Bangladesh District & Upazila Support
- 🔐 Role-based Access Control
- 🔎 SEO & Structured Data
- 🤖 AI/Search Engine Friendly Content Structure

## Project Structure

The project uses the **Next.js App Router** architecture. All routes live in the root `app/` folder (there is no `src/` folder).

- `app/` — Bangla pages (default) and API routes (`app/api`)
- `app/en/` — English mirror of the public pages
- `app/admin`, `app/agent` — admin and agent panels
- `lib/` — shared helpers (auth, rate limiter, payment, SEO landings, etc.)
- `prisma/` — database schema
- `public/` — static files; `public/tools` holds internal creator tools

Major areas include:

- Customer-facing website
- Admin Panel
- API Routes
- Authentication
- Products & Orders
- Blog & Media
- Database / Prisma
- SEO & Metadata

## Environment Variables

Create a `.env` / `.env.local` file for local development.

Required environment variable **names** should be kept private in their actual values.

```env
# Database
DATABASE_URL=

# Site
NEXT_PUBLIC_APP_URL=
SESSION_SECRET=
NEXT_PUBLIC_GA_ID=
INDEXNOW_SECRET=

# Supabase Storage
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_BUCKET=
SUPABASE_PRIVATE_BUCKET=

# Rate limiting (Upstash Redis)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Email (Resend)
RESEND_API_KEY=
RESEND_FROM_EMAIL=

# Push notifications
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=

# Telegram alerts
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=

# Payment (SSLCommerz) — MODE: sandbox | production
SSLCOMMERZ_MODE=
SSLCOMMERZ_STORE_ID=
SSLCOMMERZ_STORE_PASSWD=
SSLCOMMERZ_SANDBOX_STORE_ID=
SSLCOMMERZ_SANDBOX_STORE_PASSWD=

# Courier (Pathao) — MODE: sandbox | production
PATHAO_MODE=
PATHAO_CLIENT_ID=
PATHAO_CLIENT_SECRET=
PATHAO_USERNAME=
PATHAO_PASSWORD=
PATHAO_STORE_ID=
PATHAO_SANDBOX_CLIENT_ID=
PATHAO_SANDBOX_CLIENT_SECRET=
PATHAO_SANDBOX_USERNAME=
PATHAO_SANDBOX_PASSWORD=
```

> Never commit `.env`, `.env.local`, API keys, passwords, tokens, or other secrets to GitHub.

## Local Development

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Production

- **Hosting:** Render
- **Database:** Supabase PostgreSQL
- **Storage:** Supabase
- **Production Domain:** https://farmerkamol.com

## Security

Production secrets and credentials must be stored in the hosting provider's environment variables and must never be committed to the repository.

## License

This project is maintained for the Farmer Kamol website and related services.
