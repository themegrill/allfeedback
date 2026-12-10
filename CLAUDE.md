# All Feedback — Claude Reference

<!-- projectId: af-b616c72a | repo: wpeverest/allfeedback -->

WordPress plugin for NPS feedback surveys. All data stored locally — no third-party services. React admin SPA + public widget.

Entry: `allfeedback.php` → `src/Plugin.php`

---

## Terminology: survey, not form

AllFeedback is a survey plugin. **"Form" and "survey" mean the same thing here.** The code and UI grew up saying "form" (`form_schema`, `FormBuilder`, `/analytics/forms`, "All Forms"), but the product word is **survey**.

- New code, docs, UI text, REST/ability names and commit messages: say **survey**.
- Existing identifiers that say "form" stay as they are. Renaming `form_schema`, routes or hooks would break saved data and public APIs.
- When you see "form" in this codebase, read it as "survey".

---

## Commands

```bash
# Frontend (pnpm 10.30.0, Node >=20)
pnpm dev          # webpack watch + HMR
pnpm watch        # webpack watch, no HMR
pnpm build        # production build
pnpm lint         # ESLint
pnpm format       # prettier auto-fix TS/TSX
pnpm make-pot     # regenerate translation POT
pnpm release      # clean → build → POT → composer --no-dev → zip

# PHP
composer install
composer lint             # phpcs
composer lint:fix         # phpcbf
```

No automated test suite is configured.

---

## Tech Stack

| Layer | Tech |
|-------|------|
| PHP | PHP 8.2+ strict, WordPress 6.5+, PHP-DI 7.0 |
| React | React 18, TypeScript strict, TanStack Query v5 / Form v1 / Router v1 |
| Styling | Tailwind CSS v4, Radix UI, shadcn |
| Rich text | Tiptap v3 (form field editors) |
| Build | `@wordpress/scripts` (Webpack) |
| DB | WordPress `wpdb`, tables prefixed `wp_af_` |

---

## Architecture

### Key Paths

| Path | Purpose |
|------|---------|
| `src/Core/` | Bootstrap, DI container, service providers |
| `src/API/Controllers/V1/` | REST controllers |
| `src/Domain/Survey/` + `src/Infrastructure/Database/Repositories/` | Survey entity, repository interface and `$wpdb` implementation |
| `src/Infrastructure/Database/` | Migrator + Migration base + repositories |
| `src/Modules/` | Add-on system |
| `config/services.php` | PHP-DI bindings |
| `database/migrations/` | Numbered migrations (`0001_*.php`) |
| `resources/scripts/admin/` | React SPA entry (`index.tsx`) |
| `resources/scripts/frontend/` | Widget entry (`index.tsx`) |
| `resources/scripts/blocks/` | Gutenberg blocks (`block.json` + `Edit.tsx` + `index.ts`) |

### Database Tables

| Table | Columns of note |
|-------|----------------|
| `wp_af_surveys` | `form_schema` JSON, `settings` JSON, `styling` JSON, `status`, `conflict_reason`, `response_count` |
| `wp_af_responses` | `response_data` JSON, `score`, `ip_hash`, `ip_address`, `guest_token`, `is_read`, `consent_given` |
| `wp_af_survey_sessions` | `session_id`, `survey_id`, `user_id`, `guest_id`, `status`, `started_at`, `submitted_at` |

### REST API

Base: `/wp-json/allfeedback/v1/`
Auth: write endpoints require `manage_options`; submission requires nonce only (`allfeedback_submit`).
Envelope: `{ success: bool, data: mixed }`
Full spec: [`.claude/docs/api_reference.md`](.claude/docs/api_reference.md)

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/surveys` | Create survey (always `draft`) |
| `GET` | `/surveys/{id}` | Load for editing |
| `PUT` | `/surveys/{id}` | Autosave / save draft |
| `POST` | `/surveys/{id}/publish` | Transition to `published` |

---

## Migrations

Auto-run on `admin_init`. WP-CLI is preferred in development:

```bash
wp allfeedback migrate                  # run pending
wp allfeedback migrate status           # show all (name, batch, ran_at)
wp allfeedback migrate rollback         # roll back last batch
wp allfeedback migrate rollback --step=2
wp allfeedback migrate reset            # drop all plugin tables
wp allfeedback migrate refresh          # reset + re-run all
```

Verify tables: `wp db query "SHOW TABLES LIKE 'wp_af%';"`

---

## Gotchas

- **Widget targeting is split across two layers.** PHP (`TargetingEngine`)
  decides which surveys are eligible for the current URL from `targetPages` /
  `target_page_ids` and the `page_id` / `post_id` / `post_type` rules. The React
  widget then applies **audience** (`checkAudience`) and **frequency**
  (`checkFrequency`) per visitor from `show_to`, `display_frequency`,
  `max_impressions` and `reshow_after_days` — see
  `resources/scripts/frontend/index.tsx:9,16`. Looking for either half in the
  other layer wastes an afternoon.
- **PHP-DI compiled container** lives in `wp-content/uploads/allfeedback/di-cache/{version}/` (path set in `Container::getCacheDir()`). Changing `config/services.php` **or any DI-resolved class's constructor signature** without clearing it crashes on boot with `ArgumentCountError`:
  ```bash
  rm -rf "/c/Users/Themegrill/Local Sites/test/app/public/wp-content/uploads/allfeedback/di-cache"
  ```
- **`routeTree.gen.ts`** at `resources/scripts/admin/routeTree.gen.ts` is auto-generated by TanStack Router on every build. Never edit it manually.
- **WP JSON decoding** — WordPress decodes JSON request bodies as `stdClass`, not arrays. Use `normaliseJsonParam()` helper and widen arg types to `['object','array','string','null']`.
- **Admin SPA routing** — Hash-based (`#/dashboard`, `#/forms`). Don't use `history` mode — it conflicts with WP admin URLs.

---

## Roadmap

> **Stale as of 1.0.0** — verified 2026-09-07. Three of the items below already
> ship, at different paths than planned. Left here so someone can retire them
> deliberately rather than by accident.

| Priority | Item | Planned path | Actual state |
|----------|------|--------------|--------------|
| ~~Next~~ | Targeting engine | `src/Survey/Targeting.php` | **done** at `src/Frontend/TargetingEngine.php` |
| ~~Next~~ | Frontend asset enqueue | `src/Survey/Assets.php` | **done** via `src/Support/AssetManager.php` + `FrontendServiceProvider` |
| ~~Later~~ | Widget HTML renderer | `src/Survey/Renderer.php` | **not needed** — the widget renders in React (`resources/scripts/frontend/`) |
| Later | Cron / data retention | `src/Cron.php` | open. Log *files* are already pruned by `Logger` on each write using `advanced.logging.retention_days` (`src/Support/Logger.php:358`); there is no scheduled retention for response or session rows |
| Later | FormRepository DB impl | `src/Infrastructure/Form/WpdbFormRepository.php` | open |

Form builder API (POST/GET/PUT/publish) — complete and validated.

---

## Docs

- [Architectural Patterns](.claude/docs/architectural_patterns.md) — DI, service providers, REST conventions, React Query, module system
- [API Reference](.claude/docs/api_reference.md) — All endpoints with params and example responses
