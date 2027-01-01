# TMB (TheMoreBrand)

An online catalogue for TMB's abayas. Customers browse, fill a cart and send the order on WhatsApp. The owner manages products at `/admin`. There are no customer accounts and no online payments.

Built with Next.js (App Router), TypeScript, Tailwind CSS, Prisma, SQLite/Turso and Cloudinary.

## Run it locally

Needs Node.js 22.18 or newer (22.x or 24.x).

```bash
npm install
cp .env.example .env      # then fill in every value
npm run setup             # creates any missing tables and the admin account
npm run dev
```

The shop is at http://localhost:3000 and the dashboard at http://localhost:3000/admin.
Log in, open **Settings** and save a WhatsApp number. Ordering stays off until you do.

**The site on your computer uses the same database as the live site.** Anything added or deleted in either one changes both. To experiment safely, set `DATABASE_URL="file:./practice.db"` (ignored by Git) and run `npm run setup`.

## Environment variables

| Name | Needed | Purpose |
|---|---|---|
| `DATABASE_URL` | Always | The `libsql://` URL of the Turso database |
| `DATABASE_AUTH_TOKEN` | Always | A read and write token created for that database |
| `CLOUDINARY_URL` | For photo uploads | `cloudinary://KEY:SECRET@CLOUD_NAME`, from Cloudinary's API Keys page |
| `SITE_URL` | Production | Public address, used in link previews and the sitemap |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Only for `npm run admin:create` | Never read by the website itself |

## Commands

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Develop, build, run the production build |
| `npm run db:migrate` | Apply migrations to whichever database `DATABASE_URL` names, Turso included |
| `npm run db:new-migration -- <name>` | Create a migration after editing `prisma/schema.prisma` |
| `npm run admin:create` | Create the admin, or reset a forgotten password |
| `npm run lint` / `typecheck` / `test` | Static checks and unit tests |
| `npm run test:e2e` | Browser tests against the production build. Run `npm run build` first. Uses Chrome, a throwaway database and a local stand-in for Cloudinary |

## Deploy to Vercel

1. Create a database at [turso.tech](https://turso.tech). Copy its `libsql://` URL and create a token.
2. Create a [Cloudinary](https://cloudinary.com) account and copy the API environment variable.
3. From this folder, prepare the production database. In PowerShell:

   ```powershell
   $env:DATABASE_URL="libsql://..."; $env:DATABASE_AUTH_TOKEN="..."
   $env:ADMIN_EMAIL="you@example.com"; $env:ADMIN_PASSWORD="a long password"
   npm run db:migrate
   npm run admin:create
   ```

   Close that window afterwards so later commands do not touch production.
4. Push the repository to GitHub and import it in Vercel. Add `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `CLOUDINARY_URL` and `SITE_URL`. Do not add the admin variables.
5. Deploy, log in at `/admin`, save the WhatsApp number, add an abaya with a photo, and place a test order from a phone.

Run `npm run db:migrate` against production before deploying any version that adds a migration. A local SQLite file does not survive on Vercel; use one only on a host with a persistent disk.

## How it is organised

```
prisma/           schema and migrations
scripts/          migrate, create admin
src/actions/      server actions: every write, each one validated and authorised
src/lib/          business rules: catalogue queries, cart checks, WhatsApp text, auth, uploads
src/components/   ui (shared), store (customer), admin
src/app/(store)/  customer pages
src/app/admin/    dashboard
tests/            unit and browser tests
```

Decisions worth knowing:

- **Checkout trusts only the database.** The browser sends product IDs. Names, prices and availability are read again before the message is written, and the customer is told if anything changed.
- **Product IDs** such as TMB-001 come from the row number and are never reused after a deletion.
- **Links stay the same after a rename**, so links already shared on WhatsApp keep working.
- **Photos upload from the browser straight to Cloudinary** with a short-lived signature, because Vercel limits request sizes. The server accepts only uploads that Cloudinary itself signed.
- **Each abaya has one colour.** The same design in another colour is its own abaya, with its own photos. Customers do not choose a colour or size: sizes are shown for information and settled on WhatsApp.
- **Every abaya is a single thrift piece.** There are no quantities, and the server refuses an order that repeats one. WhatsApp orders do not reserve anything, so mark an abaya sold out once it is sold.
