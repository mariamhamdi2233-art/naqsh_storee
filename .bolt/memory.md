# Project memory

## Product intent & audience

- Project appears to be "Naqsh Store" — an e-commerce storefront/admin backed by Supabase (per migration filename `20261203000000_naqsh_store.sql`).
- User's goal this turn: set up Supabase and run a specific SQL migration verbatim; add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env`; explicitly no other file changes.

## Brand personality & voice

- Not yet inferred.

## Visual design & UX direction

- Not yet inferred.

## Decisions, constraints & rationale

- Stack signals: Vite (`VITE_*` env vars), Supabase intended as backend.
- Current project state found: uses local SQLite via `src/db.js`; Supabase database is reachable but empty; no `supabase/` directory or `.env` file exist.
- Existing schema in `src/db.js` includes: admins, sessions, settings, categories, products, variants, reviews, orders, and related tables — likely the source of truth for the missing migration.
- Constraint from user: migration SQL must be applied exactly as written; do not modify other files.
- Blocked: migration file is missing; user was asked to either paste the SQL or authorize generating it from `src/db.js` schema. Awaiting user's choice.

## Open questions & assumptions

- Unresolved: contents of the missing migration file (paste vs. regenerate from `src/db.js`).
- Assumption: Supabase credentials are already provisioned in the hosted environment, so manual `.env` creation may not be needed — verify with user if they still want `.env` written.
- Unknown: whether local SQLite is being fully replaced by Supabase or kept as fallback.