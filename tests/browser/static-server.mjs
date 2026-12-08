// Serves ./dist with the headers from vercel.json (SPA fallback like Vercel's rewrite). Test harness only.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
const root = path.resolve(process.argv[2] ?? 'dist'); const port = Number(process.argv[3] ?? 4173)
const cfg = JSON.parse(fs.readFileSync(path.resolve(process.argv[4] ?? 'vercel.json'), 'utf8'))
const extraConnect = process.env.TEST_CONNECT_SRC ?? ''
const extra = (v) => (extraConnect ? v.replace("connect-src 'self' https:", `connect-src 'self' https: ${extraConnect}`).replace("img-src 'self' data: blob: https://res.cloudinary.com", `img-src 'self' data: blob: https://res.cloudinary.com ${extraConnect}`).replace("object-src 'self' https://res.cloudinary.com", `object-src 'self' https://res.cloudinary.com ${extraConnect}`).replace("frame-src 'self' https://res.cloudinary.com", `frame-src 'self' https://res.cloudinary.com ${extraConnect}`) : v)
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.txt': 'text/plain', '.xml': 'application/xml', '.woff2': 'font/woff2' }
const rules = cfg.headers.map((h) => ({ re: new RegExp('^' + h.source.replace(/\(\.\*\)/g, '.*') + '$'), headers: h.headers }))
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'); let file = path.join(root, decodeURIComponent(url.pathname))
  const isFile = file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile()
  if (!isFile) file = path.join(root, 'index.html')
  for (const r of rules) if (r.re.test(url.pathname)) for (const h of r.headers) res.setHeader(h.key, h.key === 'Content-Security-Policy' ? extra(h.value) : h.value)
  res.setHeader('Content-Type', mime[path.extname(file)] ?? 'application/octet-stream'); res.end(fs.readFileSync(file))
}).listen(port, () => console.log('static on', port))
