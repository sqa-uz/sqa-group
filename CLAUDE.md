# CLAUDE.md — SQA.uz project conventions

## Stack
Next.js 16 App Router + TS, Tailwind v4 (tokens in `src/app/globals.css` `@theme`), Prisma 6 + PostgreSQL, NextAuth v5 (credentials, JWT), next-intl v4 (`uz` default, `ru`, `en`, `zh`, prefix always).

## Layout of the code
- `src/app/[locale]/…` — public pages (server components, `revalidate = 3600` where DB-backed; admin actions call `revalidatePublic()` so edits show at once)
- `src/app/admin/…` — non-localized admin, every page checks `auth()` and is `force-dynamic`
- `src/lib/actions.ts` — ALL mutations as server actions; every action calls `requireAdmin()`
- `src/lib/vacancies.ts` / `vacancyResponses.ts` — vacancies and the public response form. CVs are personal data: they live in the database (`VacancyResume`), leave it only through the signed-in admin download, and are never put in `public/uploads` or in an email
- `src/lib/publish.ts` — translation-completeness rule; enforce on the server, never only in UI
- `src/app/[locale]/accreditation/{certification,laboratories,schemes}` — one section with a shared row of tabs (`AccreditationTabs`). The old addresses (`/certification-body`, `/laboratories…`, `/schemes`) are permanent redirects in `next.config.ts`
- `src/lib/globe.ts` (geometry, net of dots; land mask in `src/data/globe-land.ts`), `globeDots.ts` (WebGL, plain fallback), `globeScene.ts` (papers and turning: the globe turns slowly by itself and waits under a pressed or pointed plate, owner's decision, 24.12.2026) + `ExportSection`/`ExportGlobe` — the export globe on the home page
- `src/lib/tris.ts` + `TrisForm` (`StatusCheck`, `CertificateCheck`) — application status (`/status`) and certificate register (`/verify`), both on the home page too: the visitor's browser asks the public TRIS checks directly and the visitor solves the picture. Never solve or skip that check in code, and keep the numbers off our server. The customs Single Window has no check that can be passed on, so it is not used
- `src/lib/newYear.ts` + `Winter`: 20 December to 10 January the home hero gets snow, a string of warm lamps and a greeting; every other page gets a night strip with the same under the menu (`FestivePage`), and one sheet of snow falls over the whole window of every page, white over the navy blocks and blue-grey over the light ones, never cut at the edge of a section (one pause for all: `festivePause.ts`); it switches on and off by date. The crystals in `public/images/snow.webp` are grown by a model of ice growth, not drawn; elements with `data-ledge` (height in px) collect snow. The other sections keep plain grounds: photo grounds of materials were tried and removed (owner's decision, 31.12.2026)
- `messages/{uz,ru,en,zh}.json` — static page copy, the same keys in all four. DB translations handle dynamic content (staff/news/partners)
- Storage: `src/lib/storage.ts` — local `public/uploads` (on the VDS `/srv/sqa/app/public/uploads`, git-ignored, served by nginx at `/api/media/`); Vercel Blob only if `BLOB_READ_WRITE_TOKEN` is set
- Hosting: Arsenal VDS 95.46.96.240 (Ubuntu 24.04, PostgreSQL 18, nginx, systemd `sqa`); configs and `deploy.sh` in `deploy/`. Cloudflare in front (real IP via `CF-Connecting-IP`)
- Legal data: company requisites live in `src/lib/company.ts` (source: offer v1.1, section 9); accreditation numbers too

## Rules
- Brand (owner's decision, 29.12.2026): one navy family, no bright blue. Large dark surfaces `--color-night` `#10153a`, buttons, links and icons `--color-primary` `#1a2158`, hover `--color-primary-bright` `#35428f`, band `#f2f4fb`, radius 2px (`--radius-card`); orange `--color-accent` `#ff8a1c` for the one main action ("Apply", class `btn-accent`, navy text on it, never white) and nowhere else. The logo is `#1a2158` too (`public/images/logo/logo-navy.png`). Navy links look like text, so they carry an underline. No new colors without reason.
- Uploaded pictures go through `next/image` (resized WebP, quality 85); do not mark them `unoptimized`.
- `src/lib/schemes.ts`: the certification schemes and the rule of the scheme picker on the home page.
- Uzbek is Latin script (modern standard), not Cyrillic.
- Any new public content type MUST follow the translation pattern: parent row + `XxxTranslation` with `@@unique([parentId, locale])` + publish validation via `missingTranslations`.
- Chinese (`zh`, simplified) is optional for content and is not an admin language: `requiredLocales` are uz/ru/en, and queries use `translationFor(locale)`, which falls back to English. The scope's Chinese product names (`src/data/certification-scope.zh.json`) are a reference translation; the legal name stays on every card.
- Accreditation facts are real legal data — never invent numbers/dates. Source: O'ZAK.MS.0052 (ISO/IEC 17065:2015, until 11.01.2027), O'ZAK.SL.0162 (ISO/IEC 17025:2019, until 10.01.2027).
- Export to the USA, the EU and China is outside the O'ZAK accreditation: write that SQA helps to obtain the documents and that a body recognised in the importing country issues them. Check every document name against the regulator's own site.
- Quality gates before any "done": `npm run lint`, `npm run build`, `npx vitest run`, `npx playwright test`.
- Conventional commits; one vertical slice per commit.
