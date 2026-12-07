# Personal Space

A personal portfolio and publishing site: projects, technical notes, thoughts and
puzzles, with a private administrator dashboard. All content is managed through
the browser - publishing never needs a code change or a redeploy.

- **Stack:** Next.js 16.5.0 (App Router), React 19.3.1, TypeScript 5.9.3,
  Tailwind CSS 4.3.3, Supabase (Postgres + Auth + Storage)
- **Output:** static export (`out/`) for Cloudflare Pages free tier
- **Cost:** zero. No paid service, no card on file.

## Quick start

```powershell
npm install
```

Create `.env.local` in this folder (copy `.env.local.example`):

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Then:

```powershell
npm run dev      # http://localhost:3000
npm run build    # static site in out\
npm run lint
npm run typecheck
```

**Never put the Supabase secret / `service_role` key in this project.** Only the
publishable key belongs in browser code; Row Level Security is what protects your
data.

## First-time database setup

Run `supabase/schema.sql` in the Supabase SQL Editor, section by section. Section
B adds the `entries.kind` column (`project` / `thought` / `puzzle`) and is
**required** - without it the site loads no content.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Home: hero, selected projects, recent thoughts, skills, experience, education, puzzles, contact |
| `/explore` | Every published entry, filterable by section |
| `/entry?id=...` | One entry, with signed links to its private attachments |
| `/login` | Administrator sign-in. No public registration. |
| `/forgot-password` | Sends the Supabase recovery email |
| `/reset-password` | Sets a new password from the recovery link |
| `/admin` | Dashboard: stats, publish/unpublish, edit, delete |
| `/admin/new` | Create an entry as draft or published |
| `/admin/edit?id=...` | Edit an entry, upload and remove attachments |

`/explore` and `/entry` read their filters from the query string, so they stay
static - new entries appear without a rebuild.

## Project layout

```
app/
  layout.tsx  globals.css  page.tsx
  login/  forgot-password/  reset-password/
  explore/  entry/
  admin/  admin/new/  admin/edit/
components/
  site-nav.tsx  site-footer.tsx  entry-card.tsx
lib/
  supabase.ts        Supabase client (browser)
  types.ts           Entry / Attachment types
  entries.ts         queries and formatting helpers
  profile.ts         YOUR personal details - edit this first
  use-admin-guard.ts is_admin() check shared by the admin pages
supabase/
  schema.sql         RLS checks, the kind column, policies
```

## Editing your details

`lib/profile.ts` holds everything on the homepage that is not a database entry:
name, role, intro, skills, experience, education and links. The values are
placeholders. Edit them before you deploy.

## Security model

- Row Level Security is on for `entries`, `attachments` and `admin_users`.
- Visitors can read **published** rows only.
- Writes require `public.is_admin()`, which checks the signed-in user against
  `public.admin_users`.
- Attachments live in the private `entry-attachments` bucket and are served
  through signed URLs that expire after one hour.
- There is no public sign-up and no service-role key anywhere in this codebase.

## Deploying to Cloudflare Pages (free)

1. Push this folder to a GitHub repository.
2. Cloudflare dashboard -> **Workers & Pages** -> **Create** -> **Pages** ->
   **Connect to Git** -> pick the repo.
3. Build settings:

   | Setting | Value |
   | --- | --- |
   | Framework preset | Next.js (Static HTML Export) |
   | Build command | `npm run build` |
   | Build output directory | `out` |

4. Environment variables (Production **and** Preview):

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | your Supabase URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | your publishable key |
   | `NODE_VERSION` | `22` |

5. Deploy, then in Supabase -> **Authentication** -> **URL Configuration** set
   **Site URL** to `https://<project>.pages.dev` and add
   `https://<project>.pages.dev/**` to **Redirect URLs**.

Free plan limits: 500 builds/month, 20,000 files, 25 MiB per file, unlimited
static requests and bandwidth. No payment details required.

## Troubleshooting

**`Missing NEXT_PUBLIC_SUPABASE_URL...`** - `.env.local` is missing, or the dev
server started before you created it. Restart `npm run dev`.

**Build warns `Unknown at rule: @theme` and the site has no colours** - the
`turbopack.rules` block is missing from `next.config.ts`. `@tailwindcss/turbopack`
is a Turbopack *loader*; without that rule Tailwind never runs and generates no
utilities. Verify:

```powershell
Get-ChildItem "out" -Recurse -Filter *.css | Select-String -Pattern "\.bg-canvas" -List
```

A match means the palette shipped. No match means the loader is not running.

**`column entries.kind does not exist`** - Section B of `supabase/schema.sql` has
not been run.

**Homepage empty but the dashboard has published entries** - RLS is blocking
anonymous reads. Re-run Section A, then Section D.

**`/admin` bounces to `/login`** - `is_admin()` returned false. Check that your
user id is in `public.admin_users`.

**Password recovery email never arrives** - Supabase's built-in mailer sends only
to addresses on your organisation's team, and allows 2 messages per hour. Add a
custom SMTP provider (Resend, Brevo and others have free tiers) if you need more.

**`out\_next\static\css` does not exist** - exported CSS lives in
`out\_next\static\chunks\`.

## Not included

- `public/favicon.ico` - add your own.
- Website settings screen, entry search, custom domain.
