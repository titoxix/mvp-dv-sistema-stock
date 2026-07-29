import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaPGlite } from 'pglite-prisma-adapter'
import { PrismaClient } from '@/generated/prisma'

const SCHEMA_PATH = path.join(process.cwd(), 'prisma/schema.prisma')
const PRISMA_BIN = path.join(process.cwd(), 'node_modules/.bin/prisma')

/**
 * Applies the current prisma/schema.prisma to a fresh in-memory PGlite instance.
 * Runs `prisma migrate diff` (no live connection needed) to turn the schema into
 * a CREATE TABLE script, then executes it directly — no migration history required
 * for the ephemeral local/agent database. Calls the local binary directly (not
 * `pnpm exec`/`npx`) so their own stdout noise doesn't end up in the SQL script.
 */
function syncSchema(pglite: PGlite) {
	const script = execFileSync(
		PRISMA_BIN,
		[
			'migrate',
			'diff',
			'--from-empty',
			`--to-schema=${SCHEMA_PATH}`,
			'--script',
		],
		{ encoding: 'utf-8', cwd: process.cwd() },
	)
	return pglite.exec(script)
}

async function createPrismaClient(): Promise<PrismaClient> {
	const url = process.env.DATABASE_URL

	if (!url) {
		const pglite = new PGlite()
		await syncSchema(pglite)
		return new PrismaClient({ adapter: new PrismaPGlite(pglite) })
	}

	return new PrismaClient({ adapter: new PrismaPg(url) })
}

declare global {
	var __prismaPromise: Promise<PrismaClient> | undefined
}

/** Shared PrismaClient for the running app — PGlite (in-memory) if DATABASE_URL is unset, real Postgres otherwise. */
export function getPrisma(): Promise<PrismaClient> {
	globalThis.__prismaPromise ??= createPrismaClient()
	return globalThis.__prismaPromise
}

/** Fresh, isolated PrismaClient — use in repository/integration tests so each test file gets its own in-memory database. */
export function createTestPrisma(): Promise<PrismaClient> {
	return createPrismaClient()
}
