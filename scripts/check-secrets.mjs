#!/usr/bin/env node
/**
 * Scans the project (and optional extra folders, e.g. build output or an unzipped release) for committed secrets.
 *   node scripts/check-secrets.mjs [extra-dir ...]        (also: npm run audit:secrets)
 * Never prints the secret itself, only the file and the kind of finding. Exit code 1 if anything is found.
 */
import fs from 'node:fs'
import path from 'node:path'

const roots = [process.cwd(), ...process.argv.slice(2).map((p) => path.resolve(p))]
const SKIP_DIRS = new Set(['node_modules', '.git', 'generated', '.vercel'])
const TEXT = /\.(ts|tsx|js|mjs|cjs|json|md|yml|yaml|env|example|html|css|txt|sh|toml|sql|prisma|svg|xml)$|^\.env/i
const PLACEHOLDER = /(YOUR|PLACEHOLDER|REPLACE|USER|PASSWORD|example|localhost|changeme|xxx|<|\.\.\.|pgpass|here|Passw0rd|a-long|choose|-test|test-)/i
const rules = [
  ['private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['database URL with a real-looking password', /postgres(?:ql)?:\/\/[^:@/\s'"]+:([^@\s'"]{3,})@(?!localhost|127\.0\.0\.1)[^\s'"]+/i, (m) => !PLACEHOLDER.test(m[0])],
  ['Resend API key', /\bre_[A-Za-z0-9]{20,}\b/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['live payment key', /\bsk_live_[A-Za-z0-9]{10,}\b/],
  ['assigned secret value', /\b(JWT_SECRET|CLOUDINARY_API_SECRET|SMTP_PASS|RESEND_API_KEY|ADMIN_INITIAL_PASSWORD)\s*=\s*["']?([^\s"'#]{8,})/, (m) => !PLACEHOLDER.test(m[2]) && !/^\$|^process\.|^\{/.test(m[2])],
]
const findings = []; let files = 0
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue
    const full = path.join(dir, e.name)
    if (e.isDirectory()) { walk(full); continue }
    const rel = path.relative(process.cwd(), full)
    if (/^\.env(\..+)?$/.test(e.name) && !/\.example$/.test(e.name)) findings.push([rel, 'real .env file present (must not be committed or zipped)'])
    if (!TEXT.test(e.name) || fs.statSync(full).size > 3_000_000) continue
    files++; const text = fs.readFileSync(full, 'utf8')
    for (const [label, re, accept] of rules) { const m = re.exec(text); if (m && (!accept || accept(m))) findings.push([rel, label]) }
  }
}
for (const r of roots) walk(r)
console.log(`Scanned ${files} text files in ${roots.length} location(s).`)
if (findings.length) { for (const [f, k] of findings) console.log(`  FOUND  ${f}  —  ${k}`); process.exit(1) }
console.log('No secrets found.')
