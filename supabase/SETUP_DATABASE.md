# HabitFlow — Supabase database setup

Your app does **not** use the `Users` table in the Table Editor. It uses Supabase **Auth** (`auth.users`) plus these tables:

| Table | Purpose |
|-------|---------|
| `profiles` | User profile (linked to auth user id) |
| `habits` | Habit definitions |
| `habit_logs` | Daily habit completions |
| `tasks` | Tasks |
| `task_history` | Completed/archived tasks |
| `admin_actions` | Audit log for account deletion |

---

## Step 1 — Confirm `.env.local` matches this project

1. Supabase Dashboard → **Project Settings** → **API**
2. Copy **Project URL** and **anon public** key
3. In `d:\Projects\tracker\.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_SITE_URL=http://localhost:5173
```

4. Restart the dev server after changing env (`Ctrl+C`, then `npm run dev`)

The project ref is in the URL (e.g. `https://abcdefgh.supabase.co` → ref is `abcdefgh`).

---

## Step 2 — Run the schema SQL

1. Dashboard → **SQL Editor** → **New query**
2. Open `supabase/complete_setup.sql` in this repo
3. Paste the full file → **Run**

You should see tables: `profiles`, `habits`, `habit_logs`, `tasks`, `task_history`, `admin_actions`.

The old `Users` table is unused — you can delete it in Table Editor if you want a clean project.

---

## Step 3 — Fix “Email not confirmed”

Pick **one**:

### Option A — Development (fastest)

1. **Authentication** → **Providers** → **Email**
2. Turn **off** “Confirm email”
3. Save

### Option B — Confirm your existing account

1. **Authentication** → **Users**
2. Open your user → **Confirm email** (or use the link in the signup email)

Then sign in again at http://localhost:5173

---

## Step 4 — Auth URL configuration

**Authentication** → **URL Configuration**:

| Field | Value |
|-------|--------|
| Site URL | `http://localhost:5173` |
| Redirect URLs | `http://localhost:5173/**` |

---

## Step 5 — Google sign-in (optional)

See [SUPABASE_GOOGLE_SETUP.md](../SUPABASE_GOOGLE_SETUP.md).

---

## Verify

1. Sign up with a new email (or sign in after confirming)
2. Table Editor → `profiles` — one row with your user id
3. After first login, `habits` and `tasks` may have default seed rows

---

## Troubleshooting

| Error | Fix |
|-------|-----|
| Email not confirmed | Step 3 |
| Failed to fetch | Wrong `VITE_SUPABASE_URL` / key; restart dev server |
| relation "profiles" does not exist | Run `complete_setup.sql` |
| Google unsupported provider | Enable Google in Auth → Providers |
