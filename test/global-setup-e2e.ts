import { envSchema } from '@/infra/env/env'
import { config } from 'dotenv'
import Redis from 'ioredis'

// Runs once per test run. Flushing in setup-e2e.ts would clear the cache of the
// other test files running in parallel.
export default async function setup() {
    config({ path: '.env', override: true })
    config({ path: '.env.test', override: true })

    const env = envSchema.parse(process.env)

    const redis = new Redis({
        host: env.REDIS_HOST,
        port: env.REDIS_PORT,
        db: env.REDIS_DB,
    })

    await redis.flushdb()
    await redis.quit()
}
