import { createApp } from './app'
import { prisma } from './db'
import { env } from './env'
import { bootstrapEmptyProductionDatabase } from './bootstrap'
import { closeRateLimitStore } from './middleware/limits'
import { runMediaCleanupExclusive } from './services/mediaCleanup'
import { setMemoryBase } from './storage/memory'

setMemoryBase(`http://localhost:${env.PORT}`)
const app = createApp()
let server: ReturnType<typeof app.listen>

// Optional scheduled cleanup of expired, unreferenced uploads (guarded by a database lock, so safe with several instances).
let timer: NodeJS.Timeout | undefined
if (env.MEDIA_CLEANUP_ENABLED === 'true') {
  const run = () => runMediaCleanupExclusive({ olderThanHours: env.UPLOAD_ORPHAN_TTL_HOURS, dryRun: false })
    .then((r) => { if (r && (r.deleted || r.failed)) console.log(`[media-cleanup] deleted ${r.deleted}, failed ${r.failed}`) })
    .catch((e) => console.error('[media-cleanup] run failed:', (e as Error).message.slice(0, 160)))
  setTimeout(run, env.MEDIA_CLEANUP_INITIAL_DELAY_SECONDS * 1000).unref()
  timer = setInterval(run, env.MEDIA_CLEANUP_INTERVAL_MINUTES * 60_000)
  console.log(`[media-cleanup] scheduled every ${env.MEDIA_CLEANUP_INTERVAL_MINUTES} min for uploads unreferenced > ${env.UPLOAD_ORPHAN_TTL_HOURS} h`)
}

const shutdown = async () => { if (timer) clearInterval(timer); server?.close(); await closeRateLimitStore(); await prisma.$disconnect(); process.exit(0) }
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

void bootstrapEmptyProductionDatabase().then(() => {
  server = app.listen(env.PORT, () => {
    console.log(`API listening on port ${env.PORT} (${env.NODE_ENV}); allowed origins: ${env.origins.join(', ')}`)
  })
}).catch(async (error) => {
  console.error('[bootstrap] Failed:', (error as Error).message)
  await prisma.$disconnect()
  process.exit(1)
})
