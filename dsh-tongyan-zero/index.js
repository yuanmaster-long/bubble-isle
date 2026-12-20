/**
 * dsh-tongyan-zero — host half.
 *
 * Serves the 同檐 · 零号 companion page — the original Tongyan half-body
 * animation (web/zero.js + zero.png, unmodified) with four code-drawn
 * backgrounds — at /tongyan-zero/.
 *
 * Read-only: no API, no LLM call, no storage, no session access.
 */
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-tongyan-zero'
export const inject = ['webServer']

const HERE = path.dirname(fileURLToPath(import.meta.url))
const WEB = path.join(HERE, 'assets', 'web')
const PREFIX = '/tongyan-zero'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}

function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(body)
}

async function serveStatic(req, res, pathname) {
  if (pathname === PREFIX) {
    res.writeHead(302, { location: PREFIX + '/' })
    res.end()
    return
  }
  let rel = pathname.slice(PREFIX.length)
  if (rel === '' || rel === '/') rel = '/companion.html'
  try { rel = decodeURIComponent(rel) } catch { sendJson(res, 400, { ok: false, error: 'bad path' }); return }
  if (rel.includes('\0')) { sendJson(res, 400, { ok: false, error: 'bad path' }); return }
  const file = path.normalize(path.join(WEB, rel))
  if (!file.startsWith(WEB + path.sep)) { sendJson(res, 403, { ok: false, error: 'forbidden' }); return }
  const type = MIME[path.extname(file).toLowerCase()]
  if (!type) { sendJson(res, 404, { ok: false, error: 'not found' }); return }
  try {
    const st = await stat(file)
    if (!st.isFile()) throw new Error('not a file')
    const data = await readFile(file)
    res.writeHead(200, {
      'content-type': type,
      'content-length': data.length,
      'cache-control': 'no-cache',
      'x-content-type-options': 'nosniff',
    })
    if (req.method === 'HEAD') res.end()
    else res.end(data)
  } catch {
    sendJson(res, 404, { ok: false, error: 'not found' })
  }
}

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: PREFIX,
    // DSH 0.2.3+ route admission: require a live authenticated Peer.
    // (The package also declares engines.dsh >= 0.2.3 so older hosts refuse to load it.)
    auth: 'required',
    handler: (req, res) => {
      let pathname = PREFIX
      try { pathname = new URL(req.url ?? PREFIX, 'http://localhost').pathname } catch {}
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(res, 405, { ok: false, error: 'method not allowed' })
        return
      }
      if (pathname !== PREFIX && !pathname.startsWith(PREFIX + '/')) {
        sendJson(res, 404, { ok: false, error: 'not found' })
        return
      }
      Promise.resolve(serveStatic(req, res, pathname)).catch((e) => {
        try { sendJson(res, 500, { ok: false, error: String(e?.message ?? e) }) } catch {}
      })
    },
  }), 'dsh-tongyan-zero: routes')
}
