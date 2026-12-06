# لوحة تحكم المصفاة | Al-Masfah Admin

Dedicated bilingual admin dashboard for **المصفاة (Al-Masfah)**. It writes directly to Supabase so the storefront reflects product, content, and contact updates immediately.

## Stack

- React 19 + Vite + TypeScript
- Tailwind CSS v4 (brand CSS tokens)
- Supabase JS (`products`, `site_content`, `contact_settings`, Storage)
- React Router + Lucide icons

## Modules

1. **Products / Prices / Images** — full CRUD on `public.products`, quick price edit, image URL + Storage upload preview
2. **Site Content / Our Goal** — edit `public.site_content` (`main_content`) hero + goal fields
3. **Contact / WhatsApp / Location** — edit `public.contact_settings` (`main_contact`), including order-receiving WhatsApp, number lists, Facebook, Zliten location, hours

## Setup

```bash
npm install
npm run dev
```

Production:

```bash
npm run build
npm run preview
```

## Environment

Configured in `.env` (and `.env.example`):

```
VITE_SUPABASE_URL=https://wzlmjchzjijxivdqokzr.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
VITE_SUPABASE_STORAGE_BUCKET=al-masfah-media
```

The Supabase client also embeds the same project URL/key as fallback defaults.

## Storage bucket

If image uploads fail with “Bucket not found”, run `supabase/setup.sql` in the Supabase SQL Editor to create `al-masfah-media` and its policies. You can still paste direct image URLs without Storage.

## Project structure

```
src/
  components/   # layout + UI + product modal
  context/      # language + toast
  i18n/         # AR/EN dictionary
  lib/          # Supabase client
  pages/        # overview, products, content, contact
  services/     # Supabase repositories
  types/        # DB contracts
```

## Notes

- UI is light-first with the Al-Masfah 7-color system and full RTL/LTR switching.
- Prices are handled as whole LYD integers (no floating-point money math).
- SPA refreshes are covered by `vercel.json` rewrites.
