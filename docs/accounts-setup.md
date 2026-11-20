# Accounts and sync: setup

TokenCraft runs without accounts. Until the two Supabase settings below are filled in, everything is saved in the browser only, exactly as before. To switch accounts on, follow these steps once. Each takes a few minutes.

## 1. Create the Supabase project

1. Sign up at [supabase.com](https://supabase.com) (the free plan is enough) and create a project. Choose a region near you, and save the database password somewhere safe.
2. Open **SQL Editor**, paste the whole of `supabase/migrations/0001_accounts.sql`, and click **Run**. This creates the `systems` and `shares` tables, the rules that keep each person's systems private, and the live-link function.
3. Open **Project Settings → API keys** and copy two values: the **Project URL** and the **Publishable key** (it starts with `sb_publishable_`). Never use the secret key here.

## 2. Tell TokenCraft about it

Add these two lines to `apps/web/.env.local`. The file is already ignored by git.

```
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Restart the dev server. **Sign in** then appears at the top right of the systems page and the builder.

## 3. Allow the sign-in redirects

In Supabase, open **Authentication → URL Configuration**:

- **Site URL:** where TokenCraft lives. Use `http://localhost:3100` for now, and change it to the Vercel address once the app is deployed.
- **Redirect URLs:** add `http://localhost:3100/**` now. Add `https://<your-app>.vercel.app/**` later.

Email links then work straight away. Supabase's built-in email sender only allows a few emails an hour, which is fine for testing. Before launch, add your own SMTP server under **Authentication → Emails → SMTP Settings**.

## 4. Google sign-in

1. In [Google Cloud Console](https://console.cloud.google.com), create a project, then go to **APIs & Services → OAuth consent screen** and set it up as **External**.
2. Go to **Credentials → Create credentials → OAuth client ID** and choose **Web application**.
   - **Authorised redirect URI:** `https://<your-project>.supabase.co/auth/v1/callback`
3. Copy the client ID and secret into Supabase under **Authentication → Sign In / Providers → Google**, and switch it on.

## 5. GitHub sign-in

1. On GitHub, go to **Settings → Developer settings → OAuth Apps → New OAuth App**.
   - **Homepage URL:** `http://localhost:3100` (change it after deploying).
   - **Authorization callback URL:** `https://<your-project>.supabase.co/auth/v1/callback`
2. Generate a client secret, then copy the ID and secret into Supabase under **Authentication → Sign In / Providers → GitHub**, and switch it on.

## 6. Deploy on Vercel

1. Import the GitHub repo at [vercel.com/new](https://vercel.com/new).
2. Set **Root Directory** to `apps/web`.
3. Add the two `NEXT_PUBLIC_SUPABASE_…` variables under **Environment Variables**.
4. Once it's live, put the Vercel address into step 3 (Site URL and Redirect URLs) and into the GitHub OAuth app's Homepage URL.

## How sync behaves

- **Local first.** Every edit is saved in the browser immediately, then sent to the account a second later. Offline edits catch up when you're back online, on tab focus, or within a minute.
- **The newest edit wins**, judged by when each copy was last saved. The database refuses to overwrite a newer copy with an older one.
- **Deletes travel too.** A delete leaves a marker so your other computers remove the system as well. If the system was edited elsewhere *after* the delete, the edit wins and the system comes back.
- **On first sign-in,** systems already in the browser are uploaded to the account.
- **Signing out** removes the account's systems from that browser; they stay in the account. Systems that were never uploaded stay in the browser.
- **Live links** (`#/share/<id>`) always show the latest saved version. Anyone with the link can view it, and turning the link off stops it working for everyone. The shadcn install URL accepts a live link's id too.
- **Your data is private.** The database rules let each account read and write only its own rows. The only way anyone else sees a system is through a live link, which returns just its name and tokens.
