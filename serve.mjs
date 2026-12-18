import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const urls = {
  openai: 'https://api.openai.com/v1/responses',
  deepseek: 'https://api.deepseek.com/chat/completions',
};
export function createPond(transport = fetch) {
  const server = createServer(async (req, res) => {
    const send = (code, data, type = 'application/json') => {
      if (res.destroyed) return;
      res.writeHead(code, {
        'Content-Type': type + '; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin',
      });
      res.end(data);
    };
    try {
      const host = '127.0.0.1:' + server.address().port;
      if (req.headers.host !== host) return send(403, '{}');
      if (req.method === 'GET') {
        const name = req.url === '/' ? 'index.html' : req.url.slice(1);
        if (
          !/^(index\.html|(app|core|island|tide|icons|home|zero|house)\.js|(style|tide|house)\.css|((maid|mini)([789]|1[0-3])?|mood|ocean|zero|hall)\.png|(f[0-5]|sea)\.svg)$/.test(
            name,
          )
        )
          return send(404, '{}');
        return send(
          200,
          readFileSync(new URL('web/' + name, import.meta.url)),
          {
            html: 'text/html',
            js: 'text/javascript',
            css: 'text/css',
            svg: 'image/svg+xml',
            png: 'image/png',
          }[name.split('.').pop()],
        );
      }
      const provider = /^\/reply\/(openai|deepseek)$/.exec(req.url)?.[1];
      if (
        !provider ||
        req.method !== 'POST' ||
        req.headers.origin !== 'http://' + host ||
        !/^Bearer [!-~]{1,600}$/.test(req.headers.authorization || '')
      )
        return send(403, '{}');
      let raw = '';
      req.setEncoding('utf8');
      for await (const part of req) {
        raw += part;
        if (raw.length > 32000) return send(413, '{}');
      }
      const body = JSON.parse(raw);
      if (!body.model || body.tools || body.stream) return send(400, '{}');
      const controller = new AbortController();
      res.once('close', () => controller.abort());
      const response = await transport(urls[provider], {
        method: 'POST',
        headers: { Authorization: req.headers.authorization, 'Content-Type': 'application/json' },
        body: raw,
        redirect: 'error',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(43000)]),
      });
      send(response.status, response.ok ? await response.text() : '{}');
    } catch {
      send(502, '{}');
    }
  });
  return server;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = 4277,
    url = 'http://127.0.0.1:' + port + '/';
  const app = createPond();
  app.on('error', (error) => {
    console.error(error.code === 'EADDRINUSE' ? 'Check ' + url : error.message);
    process.exitCode = 1;
  });
  app.listen(port, '127.0.0.1', () => console.log(url));
}
