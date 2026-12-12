# Deployment Guide — Tuki & Co. E-Commerce Platform

## 1. Architecture Overview
- **Framework**: Next.js 15 App Router (modular monolith: `(storefront)`, `admin`, `api`, `services`, `repositories`, `lib`).
- **Database**: Relational schema managed via Prisma ORM (`prisma/schema.prisma` for local SQLite prototyping, `prisma/schema.postgresql.prisma` for managed PostgreSQL in production).
- **Monetary Precision**: All monetary amounts are stored as integer minor units (BDT paisa: `1 BDT = 100 paisa`).
- **Media & Object Storage**: All uploads pass through `sharp` (`src/lib/storage/image-processor.ts`) for magic-byte validation, EXIF stripping, WebP optimization, and responsive sizing (`1600px`, `800px`, `400px`) before writing to the configured `StorageAdapter` (`local`, `cloudinary`, or `s3`).

## 2. Production Deployment on Vercel + PostgreSQL + Object Storage

### Step A — PostgreSQL database
Local development keeps using SQLite (`prisma/schema.prisma`). Production uses the identical PostgreSQL
mirror (`prisma/schema.postgresql.prisma`); `vercel.json` already builds against it, so nothing needs to be copied.

1. Create a PostgreSQL database (Vercel → Storage → Neon is easiest; Supabase or any managed Postgres works).
2. Create the tables and load the starter content once, from your own computer (PowerShell):
   ```powershell
   $env:DATABASE_URL="postgresql://...your direct (non-pooled) connection string..."
   pnpm db:setup:postgres
   Remove-Item Env:DATABASE_URL
   ```
   This creates the tables, seeds settings/admin users/shipping zones, imports the catalog, and then
   switches your local Prisma client back to SQLite. It is safe to run again.

### Step B — Configure Persistent Object Storage (Cloudinary or S3 / Cloudflare R2)
Local disk writes are automatically blocked when `NODE_ENV=production` unless `ALLOW_LOCAL_UPLOADS_IN_PROD=true` is explicitly set for local preview builds.

For **Cloudinary**:
```env
STORAGE_PROVIDER="cloudinary"
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"
CLOUDINARY_FOLDER="tuki-and-co"
```

For **AWS S3 / Cloudflare R2**:
```env
STORAGE_PROVIDER="s3"
S3_BUCKET="tuki-media"
S3_REGION="auto"
S3_ENDPOINT="https://<account>.r2.cloudflarestorage.com"
S3_ACCESS_KEY_ID="your-key"
S3_SECRET_ACCESS_KEY="your-secret"
S3_PUBLIC_BASE_URL="https://cdn.tukiandco.com"
```

### Step C — Required Production Environment Variables
```env
DATABASE_URL="postgresql://user:pass@host:5432/tuki?sslmode=require"
AUTH_SECRET="<at-least-32-random-bytes>"
CART_SIGNING_SECRET="<at-least-32-random-bytes>"
NEXT_PUBLIC_SITE_URL="https://www.tukiandco.com"
```

### Step D — Keep it fast (region + caching)
- **Put the database and the functions in the same region, close to your shoppers.** For Bangladesh,
  create the Neon project in **AWS Asia Pacific (Singapore)**, then in Vercel → Project → Settings →
  Functions → Function Region choose **Singapore (sin1)**. A US-East database queried from a Singapore
  function (or the other way round) adds ~200 ms to every uncached request.
- Neon's free tier sleeps after 5 minutes idle; the first query then waits ~0.5–1 s for it to wake. Add
  `&connect_timeout=15` to `DATABASE_URL` so a waking database is never reported as an error.
- Storefront pages (home, product, about, contact, policies, checkout) are served from Vercel's CDN
  and rebuilt in the background (ISR, `revalidate = 300`). Shop and category pages render per request
  from Next's shared Data Cache (`src/lib/database/storefront-cache.ts`). Every admin change and every
  order calls `revalidateStorefront()`, which clears both at once, so shoppers never wait for a
  5-minute window to see edits or stock changes.
- The build prerenders the home page, so `DATABASE_URL` must be set for the **Production and Preview
  build** environments in Vercel.

## 3. Seeded Admin Credentials (Change Immediately in Production)
- **Super Admin**: `admin@tukiandco.com` / `TukiAdmin@2026!`
- **Store Manager**: `manager@tukiandco.com` / `TukiManager@2026!`
