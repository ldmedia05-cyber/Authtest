# Realtime Tic-Tac-Toe

A free, two-player, real-time Tic-Tac-Toe game.

- **Frontend:** React + Vite
- **Auth + Realtime DB:** Supabase (free tier)
- **Hosting:** Netlify (free tier)

Two logged-in players can play against each other live — moves sync instantly between
both browsers via Supabase Realtime.

---

## How it works

```
Player A (browser) ─┐
                    ├──►  Supabase  (Auth + Postgres + Realtime)
Player B (browser) ─┘            ▲
                                 │ static site
                              Netlify  (hosts the React app)
```

There is **no custom server**. Netlify just serves the static frontend; Supabase handles
logins and keeps the shared game state in sync. That's why it all fits in free tiers.

---

## 1. Set up Supabase (free)

1. Create an account and a new project at [supabase.com](https://supabase.com).
2. In the dashboard, open **SQL Editor → New query**, paste the contents of
   [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
   This creates the `games` table, security policies, and enables realtime.
3. Open **Project Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`
4. (Optional, for easy testing) Open **Authentication → Providers → Email** and turn
   **"Confirm email" OFF**. This lets you log in immediately after signing up without
   clicking an email link. Turn it back on for production.

---

## 2. Run locally

```bash
npm install
cp .env.example .env      # then fill in your two Supabase values
npm run dev
```

Open the printed URL (usually http://localhost:5173).

**To test 2-player live:** open the app in two different browsers (or one normal + one
incognito window), sign up as two different users, have one **Create new game**, and the
other **Join** it from the lobby. Moves appear on both screens in real time.

---

## 3. Deploy to Netlify (free)

1. Push this project to a GitHub repository.
2. In Netlify: **Add new site → Import an existing project** and pick your repo.
3. Build settings are auto-detected from [`netlify.toml`](./netlify.toml):
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Add your environment variables under
   **Site configuration → Environment variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy. You'll get a free `https://your-site.netlify.app` URL with HTTPS.

> **Note:** Vite only exposes env vars prefixed with `VITE_` to the browser. After adding
> or changing env vars in Netlify, trigger a redeploy so they're baked into the build.

---

## Project structure

```
.
├── index.html
├── netlify.toml            # Netlify build + SPA redirect config
├── .env.example            # template for your Supabase keys
├── supabase/
│   └── schema.sql          # run this in Supabase SQL editor
└── src/
    ├── main.jsx            # React entry
    ├── App.jsx             # session handling + view routing
    ├── supabaseClient.js   # configured Supabase client
    ├── styles.css
    └── components/
        ├── Auth.jsx        # signup / login
        ├── Lobby.jsx       # create / join games
        └── Game.jsx        # the board + realtime sync
```

## Cost

$0 — everything stays within the Netlify and Supabase free tiers for typical hobby use.
