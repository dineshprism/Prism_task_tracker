# Prism

Team task tracker with a real-time kanban board. Built with TanStack Start, React, Supabase, and Nitro.

## Development

```bash
npm install
cp .env.example .env   # fill in Supabase credentials
npm run dev
```

## Deploy to Vercel

1. Push this repo to GitHub and import it in [Vercel](https://vercel.com/new).
2. Vercel auto-detects **TanStack Start** + **Nitro** — no custom output directory needed.
3. Add environment variables (Project → Settings → Environment Variables):

| Variable | Notes |
|----------|--------|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/public key |
| `SUPABASE_URL` | Same as above (for SSR) |
| `SUPABASE_PUBLISHABLE_KEY` | Same as above (for SSR) |

4. In Supabase → Authentication → URL Configuration, add your Vercel URL(s) to **Site URL** and **Redirect URLs** (e.g. `https://your-app.vercel.app/dashboard`).

5. Deploy:

```bash
npx vercel          # preview
npx vercel --prod   # production
```

Build command: `npm run build` · Node.js 20+
