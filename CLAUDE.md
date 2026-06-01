@AGENTS.md

## Commands

```bash
npm run dev                    # dev server
npm run build                  # production build
npm run lint                   # ESLint
npm run test:memory-archives   # Vitest (jsdom) — only test suite
```

Python AI worker (`service/`):
```bash
cd service && python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python main.py
```

## Architecture

Next.js 16.2.1 app (App Router) + Supabase (auth + DB) + Python AI worker (`service/`).

```
app/          Next.js App Router pages & API routes
components/   UI components (shadcn-style)
lib/
  services/   Data access layer — memory, thread, collection, intervention
  supabase/   Supabase client factories (client.ts, server.ts, auth.ts)
  location/   Reverse geocoding
service/      Python AI agent worker (LangChain + Ollama/OpenAI)
docs/         API docs & migration SQL
tests/        Vitest tests (memory-archives)
DESIGN.md     Design system reference
```

## Key Rules

**Never call Supabase directly from components.** All DB access goes through `lib/services/*.ts`.
This is load-bearing: query logic, column selection, and error handling are centralized there.

Memory text is encrypted at rest — `MEMORY_TEXT_ENCRYPTION_KEY` must be a 32-byte raw string,
64-char hex string, or base64 that decodes to 32 bytes.

## Environment

See `.env.example`. Required vars:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `MEMORY_TEXT_ENCRYPTION_KEY` (32-byte key — see format above)

## Commits

Conventional commits: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`.
Lowercase, imperative, no period, ≤ 50 chars. See `docs/commit-convention.md`.
