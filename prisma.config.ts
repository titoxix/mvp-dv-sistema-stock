import { defineConfig } from 'prisma/config'

export default defineConfig({
	schema: 'prisma/schema.prisma',
	datasource: {
		// Only used by the Prisma CLI (migrate/introspect diffing), never by the
		// runtime client — see src/lib/prisma.ts for how the app actually connects.
		// Falls back to a placeholder so the CLI works with no DATABASE_URL set,
		// which is the default local/agent setup (in-memory PGlite).
		url:
			process.env.DATABASE_URL ??
			'postgresql://pglite:pglite@localhost:5432/pglite',
	},
})
