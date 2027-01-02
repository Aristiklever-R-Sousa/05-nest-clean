import { DomainEvents } from '@/core/events/domain-events'
import { envSchema } from '@/infra/env/env'
import { config } from 'dotenv'

import { execSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { PrismaClient } from 'prisma/generated/client'

config({ path: '.env', override: true })
config({ path: '.env.test', override: true })

const env = envSchema.parse(process.env)

const prisma = new PrismaClient()

const generateUniqueDatabaseURL = (schemaId: string) => {
    if (!env.DATABASE_URL) {
        throw new Error('DATABASE_URL is not defined')
    }

    const url = new URL(env.DATABASE_URL)

    url.searchParams.set('schema', schemaId)

    return url.toString()
}

const schemaId = `e2e_${randomUUID()}`

beforeAll(async () => {
    const databaseURL = generateUniqueDatabaseURL(schemaId)

    // Prisma reads process.env, not the parsed env object
    process.env.DATABASE_URL = databaseURL

    DomainEvents.shouldRun = false

    execSync('pnpm prisma migrate deploy')
})

afterAll(async () => {
    await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schemaId}" CASCADE`)
    await prisma.$disconnect()
})
