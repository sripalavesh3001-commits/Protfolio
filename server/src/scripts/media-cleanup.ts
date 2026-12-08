/** Safe manual cleanup. Preview first:  npm run media:cleanup -- --dry-run   then:  npm run media:cleanup -- --hours 24 */
import 'dotenv/config'
import { prisma } from '../db'
import { env } from '../env'
import { runMediaCleanupExclusive } from '../services/mediaCleanup'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const hi = args.indexOf('--hours')
const hours = hi >= 0 ? Number(args[hi + 1]) : env.UPLOAD_ORPHAN_TTL_HOURS
if (!Number.isFinite(hours) || hours < 1) { console.error('--hours must be a number >= 1'); process.exit(1) }

runMediaCleanupExclusive({ olderThanHours: hours, dryRun })
  .then((r) => {
    if (!r) return console.log('Another cleanup is already running. Nothing done.')
    console.log(`${dryRun ? '[dry run] ' : ''}Checked ${r.scanned} uploads older than ${hours} h. Unreferenced: ${r.orphans.length}. Deleted: ${r.deleted}. Failed: ${r.failed}.`)
    for (const o of r.orphans) console.log(` - ${o.originalName} (${o.bytes} bytes, uploaded ${o.createdAt.toISOString()})`)
  })
  .catch((e) => { console.error(e.message); process.exitCode = 1 })
  .finally(() => prisma.$disconnect())
