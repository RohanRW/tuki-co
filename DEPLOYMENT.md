# Deployment Guide — Tuki & Co. E-Commerce Platform

## 1. Architecture Overview
- **Framework**: Next.js 15 App Router (modular monolith: `(storefront)`, `admin`, `api`, `services`, `repositories`, `lib`).
- **Database**: Relational schema managed via Prisma ORM (`prisma/schema.prisma` for local SQLite prototyping, `prisma/schema.postgresql.prisma` for managed PostgreSQL in production).
- **Monetary Precision**: All monetary amounts are stored as integer minor units (BDT paisa: `1 BDT = 100 paisa`).
- **Media & Object Storage**: All uploads pass through `sharp` (`src/lib/storage/image-processor.ts`) for magic-byte validation, EXIF stripping, WebP optimization, and responsive sizing (`1600px`, `800px`, `400px`) before writing to the configured `StorageAdapter` (`local`, `cloudinary`, or `s3`).

## 2. Production Deployment on Vercel + PostgreSQL + Object Storage

### Step A — Switch Prisma Schema to PostgreSQL
1. Provision a managed PostgreSQL database (Vercel Postgres, Neon, Supabase, or RDS).
2. Copy the PostgreSQL schema mirror into place before deploying migrations:
   ```bash
   cp prisma/schema.postgresql.prisma prisma/schema.prisma
   ```
3. Run migrations against your production `DATABASE_URL`:
   ```bash
   npx prisma migrate deploy
   ```
4. Optionally run initial seed once:
   ```bash
   pnpm db:seed
   ```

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

## 3. Seeded Admin Credentials (Change Immediately in Production)
- **Super Admin**: `admin@tukiandco.com` / `TukiAdmin@2026!`
- **Store Manager**: `manager@tukiandco.com` / `TukiManager@2026!`
