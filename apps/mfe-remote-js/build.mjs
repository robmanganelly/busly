// Native Federation build via the official esbuild adapter.
//   node build.mjs        -> one-off build into dist/
//   node build.mjs --dev  -> watch build + static server on PORT (CORS on, so hosts can load it)
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { runEsBuildBuilder } from '@softarc/native-federation-esbuild';

const PORT = 4202;
const OUT = 'dist';
const dev = process.argv.includes('--dev');

// Standalone page uses Tailwind utilities. The host generates those classes itself;
// this stylesheet is only for serving the remote on its own.
const styles = startStyles(dev);
if (!dev) await styles.done;

const federation = await runEsBuildBuilder('federation.config.mjs', {
  outputPath: OUT,
  dev,
  watch: dev,
});

if (!dev) {
  await federation.close();
  process.exit(0);
}

await styles.done;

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

// A bare filename is not a valid import-map address. The browser stores it as null
// and then blocks the specifier ("blocked by a null value"). Root it at this page.
function asImportAddress(address) {
  if (typeof address !== 'string' || address === '' || /^(?:[a-z][a-z0-9+.-]*:|\/|\.\/|\.\.\/)/i.test(address)) {
    return address;
  }
  return `./${address}`;
}

function standaloneImportMap(raw) {
  const map = JSON.parse(raw);
  for (const scope of [map.imports, ...Object.values(map.scopes ?? {})]) {
    if (!scope) continue;
    for (const key of Object.keys(scope)) scope[key] = asImportAddress(scope[key]);
  }
  return JSON.stringify(map, null, 2);
}

// Standalone page: shared deps (e.g. @busly/core) are bare imports, so inject the build's
// import map, the way a federation host would provide it.
async function withImportMap() {
  const html = await readFile('index.html', 'utf8');
  const map = standaloneImportMap(await readFile(join(OUT, 'importmap.json'), 'utf8'));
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
  styles.stop();
  server.close();
  await federation.close();
  process.exit(0);
};

function startStyles(watch) {
  const output = join(OUT, 'styles.css');
  const args = ['--input', 'src/styles.css', '--output', output];
  if (watch) args.push('--watch');
  const child = spawn('node_modules/.bin/tailwindcss', args, { stdio: 'inherit' });
  let settled = false;
  const done = new Promise((resolve, reject) => {
    const finish = (err) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve();
    };
    child.on('error', finish);
    if (!watch) {
      child.on('exit', (code) => finish(code === 0 ? null : new Error(`tailwind exited ${code}`)));
      return;
    }
    const started = Date.now();
    const timer = setInterval(() => {
      stat(output)
        .then((info) => {
          if (info.isFile() && info.size > 0) {
            clearInterval(timer);
            finish();
          }
        })
        .catch(() => {
          if (Date.now() - started > 20000) {
            clearInterval(timer);
            finish(new Error('tailwind did not write styles.css'));
          }
        });
    }, 50);
    child.on('exit', (code) => {
      clearInterval(timer);
      finish(new Error(`tailwind exited ${code}`));
    });
  });
  return {
    done,
    stop() {
      child.kill();
    },
  };
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
