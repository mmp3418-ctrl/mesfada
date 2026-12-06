# لوحة تحكم المصفاة | Al-Masfah Admin

Dedicated bilingual admin dashboard for **المصفاة (Al-Masfah)**. Arabic-first forms sync English automatically; products, content, and contact updates publish to the live storefront data layer.

## Stack

- React 19 + Vite + TypeScript
- Tailwind CSS v4 (brand tokens + light/dark)
- Backend data layer (`products`, `site_content`, `contact_settings`, media storage)
- React Router + Lucide icons

## Modules

1. **Products / Prices / Images** — full CRUD, quick price edit, file-only image upload with progress/preview
2. **Site Content / Our Goal** — Arabic-only hero + goal editing with automatic English sync
3. **Contact / WhatsApp / Location** — order WhatsApp, number lists, Facebook, Zliten location, hours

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

## Media storage

If image uploads fail, run `supabase/setup.sql` in the project SQL editor to create `al-masfah-media` and its policies.

## Notes

- Light mode default + dark mode toggle
- Arabic-only admin inputs; English generated on save
- Prices use whole LYD integers
- SPA refreshes covered by `vercel.json` rewrites
