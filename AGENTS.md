<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Architecture

Web template (mobile-first). Backend and frontend live in the same Next.js project.

## Boundaries

This repo is built on and worked on by multiple agents across sessions. To keep it
coherent, treat the following as hard limits, not suggestions:

- **Don't change the layer structure.** No new top-level directories under `src/`, no
  collapsing `domain` / `repositories` / `services` into each other, no skipping a
  layer (e.g. a route handler calling a Prisma repository directly). If a task doesn't
  fit the 4-layer structure, stop and ask instead of improvising a new pattern.
- **Don't introduce architectural primitives not already in this doc** — no IoC
  container, no use-case layer, no DTO/mapper layer, no state manager, no new ORM, no
  GraphQL layer — unless the user explicitly asks for it.
- **Don't use classes anywhere in `domain/`, `repositories/`, or `services/`.**
  Everything is plain functions and factory functions — see Rules below.
- **Don't skip TDD.** No implementation code, not even a stub, before its test exists
  and fails for the right reason.
- **Don't hand-edit `src/components/ui/`** — only via `pnpm dlx shadcn@latest add <component>`.
- **Don't commit generated or secret files** — `src/generated/prisma`, `.env`,
  `.env.local` stay out of git; they're already gitignored, don't force-add them.
- **Don't touch the `DATABASE_URL` fallback in `prisma.config.ts`** or point it at a
  real database — it exists only so the Prisma CLI can run without a live connection
  (see Database section).
- **Don't change these conventions** (layer structure, naming, testing rules) as a
  side effect of a feature task — they change only when the user asks for that
  explicitly, as its own task.
- When in doubt about scope, ask rather than guess — a wrong assumption compounds
  across agents working on the same repo.

## Layer structure

```
src/
├── domain/
│   ├── entities/        # Pure TypeScript types, interfaces, and functions — no framework deps, no classes
│   └── repositories/    # Interfaces only: TransactionRepository, etc.
│
├── repositories/
│   └── prisma/          # Prisma implementations of domain interfaces, as factory functions
│
├── services/            # Business logic — depends on repository interfaces, not implementations
│
└── app/
    └── api/             # Next.js route handlers — HTTP layer only, calls services
```

**Data flow:** `API Route → Service → Repository interface → Prisma repository factory → DB`

## Rules

- `domain/` has zero dependencies on frameworks, Prisma, or Next.js.
- **No classes.** Repositories and services are plain factory functions that close
  over their dependencies and return an object of functions, e.g.
  `createPrismaTransactionRepository(prisma)` returns a `TransactionRepository`-shaped
  object, not a class instance.
- `services/` receive repositories as factory function parameters (manual DI — no IoC
  container, no classes).
- Route handlers only handle HTTP: parse input, call service, return response. No business logic here.
- No DTOs or mappers unless domain and DB models diverge significantly.
- No use case layer — services cover orchestration at this scale.
- **Naming:** files and folders are always kebab-case (`transaction-service.ts`,
  `prisma-transaction-repository.ts`). React component files follow the same rule,
  but the component itself is declared in PascalCase inside the file
  (`transaction-list.tsx` exports `function TransactionList()`).
- **Barrel files:** every directory that exports more than one module has an
  `index.ts` re-exporting its public surface. Consumers import from the directory,
  never reach into a sibling file directly.

## How to add a new feature

1. Add or update the entity type in `domain/entities/<entity>.ts`.
2. Add the method signature to the interface in `domain/repositories/<entity>-repository.ts`.
3. Write the repository's test first, then implement it as a factory function in
   `repositories/prisma/prisma-<entity>-repository.ts`.
4. Write the service's test first, then add or update the factory function in
   `services/<entity>-service.ts`.
5. Write the route handler's test first, then add or update
   `app/api/<resource>/route.ts`.
6. Export the new pieces from the nearest barrel (`index.ts`) in each directory.

## Testing

Tests are co-located with the file they test, same kebab-case name
(`transaction-service.ts` → `transaction-service.test.ts`).

| Layer | Type | What to mock |
|---|---|---|
| `domain/` + `services/` | Unit (Vitest) | Repository interface (vi.fn()) |
| `repositories/` | Integration (Vitest) | Nothing — uses a real test DB via `createTestPrisma()` |
| `app/api/` | Integration (Vitest) | Optional |

This project uses **strict TDD** — this is not optional:

1. Write the test for the next unit of behavior. It must fail.
2. Run it and confirm it fails for the right reason (not a typo, not a missing import).
3. Write the minimal implementation that makes it pass — no more than the test demands.
4. Refactor only once green.

Never write implementation code — not even a stub or a type-only shell — before its
test exists.

## Validation

Zod is used for schema validation at two boundaries:

1. **API request bodies** — validate input in route handlers before passing to services
2. **API responses** — parse and validate the shape of data returned to the client

Schemas live in `domain/entities/` alongside the entity they describe.

```ts
// domain/entities/transaction.ts
export const TransactionSchema = z.object({ ... })
export type Transaction = z.infer<typeof TransactionSchema>
```

Never use Zod inside services or repositories — validation belongs at the HTTP boundary only.

## Database

- Local dev and tests need zero setup. With no `DATABASE_URL` set, `src/lib/prisma.ts`
  boots an in-memory PGlite instance (an embedded, Postgres-compatible engine) and
  applies `prisma/schema.prisma` from scratch on connect. Production uses real
  Postgres via `@prisma/adapter-pg` once `DATABASE_URL` is set — same schema, no code
  changes needed.
- Runtime code gets the client from `getPrisma()` (a cached singleton). Never call
  `new PrismaClient()` directly anywhere else.
- Repository integration tests get their own isolated database from
  `createTestPrisma()` — a fresh in-memory PGlite per call, so tests never share state
  or need teardown.
- Adding tables: edit `prisma/schema.prisma` directly, then just run the app or the
  tests — the schema sync happens automatically. Don't hand-write SQL for local
  iteration.
- `pnpm db:migrate` generates versioned migrations against a real `DATABASE_URL` —
  only relevant once the project moves to real Postgres (post-MVP).
- `src/generated/prisma` (the generated client) is gitignored and rebuilt by the
  `postinstall` script (`prisma generate`). Never commit it, never edit it.
- `prisma.config.ts`'s `DATABASE_URL` fallback is a placeholder used only so the
  Prisma CLI can run without a live connection — don't remove it or point it at a
  real database.

## Tech stack

- **Framework:** Next.js 16 (App Router)
- **ORM:** Prisma 7 (PGlite in-memory locally/tests, Postgres in production)
- **Validation:** Zod 4
- **Testing:** Vitest
- **UI components:** shadcn/ui (Radix, Nova preset)
- **Styling:** Tailwind CSS 4
- **Linting/formatting:** Biome 2
- **Language:** TypeScript
- **Package manager:** pnpm (always — never npm or yarn)
- **Node version:** 24.18.0 (see `.nvmrc`)

## UI conventions

- shadcn components live in `src/components/ui/` — do not edit them manually, use the CLI: `pnpm dlx shadcn@latest add <component>`
- Dark mode is enabled by default via the `dark` class on `<html>` in `layout.tsx`
- Font: Geist Sans loaded via `next/font/google`, injected as `--font-geist-sans`
- When adding shadcn components, check `components.json` for the current style/registry config
