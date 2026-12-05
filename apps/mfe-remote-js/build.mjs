// Native Federation build via the official esbuild adapter.
//   node build.mjs        -> one-off build into dist/
//   node build.mjs --dev  -> watch build + static server on PORT (CORS on, so hosts can load it)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { runEsBuildBuilder } from '@softarc/native-federation-esbuild';

const PORT = 4202;
const OUT = 'dist';
const dev = process.argv.includes('--dev');

const federation = await runEsBuildBuilder('federation.config.mjs', {
  outputPath: OUT,
  dev,
  watch: dev,
});

if (!dev) {
  await federation.close();
  process.exit(0);
}

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.map': 'application/json',
};

// Lookup order: index.html at app root, then build output, then static public/.
async function resolveFile(urlPath) {
  if (urlPath === '/' || urlPath === '/index.html') return 'index.html';
  const rel = normalize(urlPath).replace(/^([/\\])+/, '');
  if (rel.startsWith('..')) return null;
  for (const dir of [OUT, 'public']) {
    const file = join(dir, rel);
    try {
      if ((await stat(file)).isFile()) return file;
    } catch {}
  }
  return null;
}

// Standalone page: shared deps (e.g. @wire/core) are bare imports, so inject the build's
// import map, the way a federation host would provide it.
async function withImportMap() {
  const html = await readFile('index.html', 'utf8');
  const map = await readFile(join(OUT, 'importmap.json'), 'utf8');
  return html.replace('</head>', `  <script type="importmap">${map}</script>\n  </head>`);
}

const server = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  const file = await resolveFile(new URL(req.url, 'http://x').pathname);
  if (!file) {
    res.writeHead(404).end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
  res.end(file === 'index.html' ? await withImportMap() : await readFile(file));
});

server.on('error', (err) => {
  console.error(`[mfe-remote-js] ${err.code === 'EADDRINUSE' ? `port ${PORT} busy` : err.message}`);
  process.exit(1);
});

server.listen(PORT, () => console.log(`  ➜  Local:   http://localhost:${PORT}/`));

const shutdown = async () => {
  server.close();
  await federation.close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
