// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createTestPrisma } from './prisma'

describe('createTestPrisma', () => {
	it('connects to an in-memory PGlite database when DATABASE_URL is unset', async () => {
		const prisma = await createTestPrisma()

		const result = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 as ok`

		expect(result).toEqual([{ ok: 1 }])

		await prisma.$disconnect()
	})
})
