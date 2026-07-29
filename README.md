# Template Web

Mobile-first web template with configuration and libraries pre-installed.

## Stack

- **Framework:** Next.js 16 (App Router)
- **ORM:** Prisma 7 (PGlite in-memory locally, Postgres in production)
- **Validation:** Zod 4
- **UI:** shadcn/ui (Radix, Nova preset) + Tailwind CSS 4
- **Testing:** Vitest + React Testing Library
- **Linting/Formatting:** Biome 2
- **Language:** TypeScript
- **Node:** 24.18.0

## Requirements

- Node 24.18.0 (use `nvm use`)
- pnpm

## Development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Development server |
| `pnpm build` | Production build |
| `pnpm test` | Tests in watch mode |
| `pnpm test:run` | Tests in CI mode |
| `pnpm check` | Lint + format (read-only) |
| `pnpm check:fix` | Lint + format with auto-fix |
| `pnpm db:generate` | Regenerate the Prisma Client after editing `prisma/schema.prisma` |
| `pnpm db:migrate` | Create and apply a migration against a real Postgres `DATABASE_URL` |
| `pnpm db:studio` | Open Prisma Studio |

## Database

No setup required to start building: with no `DATABASE_URL` set, the app runs against
an **in-memory PGlite** database (an embedded, Postgres-compatible engine — see
[`src/lib/prisma.ts`](./src/lib/prisma.ts)). On first connection it applies
`prisma/schema.prisma` from scratch, so an agent or developer can just add models and
run/test immediately, no Postgres install, no Docker, no manual migration step.

This only affects local dev and tests — it's not a persistence layer. Data resets
every time the process restarts. Add models directly to `prisma/schema.prisma`
(see [AGENTS.md](./AGENTS.md) → "How to add a new feature") and re-run `pnpm dev`
or the test suite; the schema sync picks up the change automatically.

Once the project is ready for real persistence (post-MVP), set `DATABASE_URL` to a
Postgres connection string (see `.env.example`) and use `pnpm db:migrate` to generate
versioned migrations — the same `schema.prisma` is used for both, since PGlite speaks
Postgres SQL.

## Architecture

Backend and frontend live in the same Next.js project, in four layers:
`domain/` (entities + repository interfaces) → `repositories/prisma/` (Prisma
implementations) → `services/` (business logic) → `app/api/` (HTTP only).

Conventions worth knowing before touching code:

- **No classes** — repositories and services are factory functions
  (`createPrismaTransactionRepository(prisma)`), not class instances.
- **kebab-case** for every file and folder; React components are still declared in
  PascalCase inside their (kebab-case) file.
- **Barrel files** (`index.ts`) re-export each directory's public surface.
- **Strict TDD** — the test for a unit of work is written and failing before any
  implementation code exists.

This project is built by multiple agents across sessions, so the full rules —
including what an agent should never do on its own (change the layer structure, add
a new architectural pattern, hand-edit generated files, etc.) — are written down in
[AGENTS.md](./AGENTS.md). Read it before making structural changes.
