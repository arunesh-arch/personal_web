# Moving from your old project to this build

This zip is a **complete project**, not a patch. You have two ways to use it.

## Option A - Automatic (recommended)

1. Extract the zip somewhere temporary, for example `C:\Users\arune\Desktop\ps-new`.
   You get a folder `personal-space\` inside it.
2. Open PowerShell in `C:\Users\arune\Desktop\ps-new`.
3. Run:

```powershell
powershell -ExecutionPolicy Bypass -File .\migrate.ps1
```

The script:

- backs up your current `app\`, `lib\`, `components\`, `next.config.ts`,
  `package.json`, `tsconfig.json` and `eslint.config.mjs` into
  `_old_backup_<timestamp>\` inside your project
- copies the new source over the project
- **leaves `.env.local`, `.git` and `node_modules` alone**, so your Supabase keys
  and git history survive
- checks that `next.config.ts` really contains the `turbopack` rule and tells you
  if it does not

If your project lives somewhere else, pass the path:

```powershell
powershell -ExecutionPolicy Bypass -File .\migrate.ps1 -Target "D:\code\personal-space"
```

4. Then:

```powershell
Set-Location "C:\Users\arune\Desktop\Internships and projects\Personal_Web_Portfolio\personal-space"
npm install
npm run build
npm run lint
```

## Option B - Start clean

1. Extract the zip to `C:\Users\arune\Desktop\Personal_Web_Portfolio\`.
2. Copy your existing `.env.local` into the new `personal-space\` folder.
3. `npm install`, then `npm run build`.

Your old folder can stay where it is until you are happy.

## Database changes (required either way)

Run `supabase\schema.sql` in the Supabase SQL Editor, section by section:

| Section | What it does | Safe to re-run |
| --- | --- | --- |
| A | Read-only checks: RLS status, existing policies, `entries` columns | yes |
| B | **Adds `entries.kind`** (`project` / `thought` / `puzzle`) plus timestamps and an index | yes |
| C | Makes deleting an entry cascade to its `attachments` rows | yes |
| D | Recreates RLS policies. Only run if Section A shows one missing | yes |
| E | Confirms RLS is on for all three tables | yes |

**Section B is mandatory.** Without the `kind` column the site cannot load any
content.

Nothing here deletes rows. Section B backfills existing entries to `project`.

## What is different from your old build

| Area | Before | Now |
| --- | --- | --- |
| Homepage | Next.js starter | Hero, Explore, Thoughts, About, Fun Lab, Contact |
| Admin dashboard | List only | Edit, publish/unpublish, delete, view |
| `/admin/new` | Did not exist | Create entry as draft or published |
| `/admin/edit` | Did not exist | Edit entry, upload and remove attachments |
| Password recovery | Missing | `/forgot-password` and `/reset-password` |
| Login page | Yours | Rewritten in the new design; same behaviour plus a recovery link |
| `next.config.ts` | No static export | Static export **and** the Tailwind Turbopack loader rule |
| `globals.css` | Next.js default | Your palette as Tailwind v4 theme tokens |
| `entries` table | No section field | `kind` column |
| ESLint | One `set-state-in-effect` error | Clean |

## Things you must still do by hand

1. **`lib/profile.ts`** - your name, intro, skills, experience, education and
   GitHub/LinkedIn URLs are placeholders. Edit them or they publish as written.
2. **Supabase URL Configuration** - Site URL and Redirect URLs must include your
   Cloudflare Pages address, or password-recovery links will 404.
3. **`public/favicon.ico`** - not included. Add your own.
