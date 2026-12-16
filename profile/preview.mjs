import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = Number(process.env.PORT || 4321);

function buildPreviewHtml(readmeHtml) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>GitHub Profile README Preview</title>
  <style>
    :root {
      color-scheme: light dark;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background: #0d1117;
      color: #e6edf3;
      padding: 24px 20px 64px;
    }
    .toolbar {
      max-width: 960px;
      margin: 0 auto 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 18px;
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 12px;
    }
    .toolbar h1 {
      font-size: 16px;
      margin: 0;
      font-weight: 600;
    }
    .toolbar p {
      margin: 2px 0 0;
      font-size: 12.5px;
      color: #8b949e;
    }
    .buttons {
      display: flex;
      gap: 8px;
    }
    button {
      border: 1px solid #30363d;
      background: #21262d;
      color: #e6edf3;
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    button.active {
      background: #e1141a;
      border-color: #e1141a;
      color: #ffffff;
    }
    .stage {
      display: grid;
      grid-template-columns: 1fr;
      gap: 28px;
      max-width: 1840px;
      margin: 0 auto;
    }
    .stage.split {
      grid-template-columns: repeat(auto-fit, minmax(760px, 1fr));
    }
    .gh-frame {
      width: 100%;
      max-width: 896px;
      margin: 0 auto;
      border-radius: 12px;
      padding: 24px 28px;
      border: 1px solid #30363d;
    }
    .gh-frame.light {
      background: #ffffff;
      color: #1f2328;
      border-color: #d0d7de;
    }
    .gh-frame.dark {
      background: #0d1117;
      color: #e6edf3;
      border-color: #30363d;
    }
    .gh-label {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      margin-bottom: 16px;
      opacity: 0.7;
    }
    .readme p {
      margin: 0 0 12px;
    }
    .readme a {
      text-decoration: none;
    }
    .readme img {
      height: auto;
      vertical-align: top;
    }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="toolbar">
    <div>
      <h1>GitHub Profile README Preview</h1>
      <p>Rendered at GitHub README width (896px) with Light &amp; Dark SVG variants</p>
    </div>
    <div class="buttons">
      <button id="btn-both" class="active" onclick="setMode('both')">Side-by-Side / Both</button>
      <button id="btn-dark" onclick="setMode('dark')">Dark Mode</button>
      <button id="btn-light" onclick="setMode('light')">Light Mode</button>
    </div>
  </div>
  <div id="stage" class="stage">
    <section id="panel-dark" class="gh-frame dark">
      <div class="gh-label">GitHub Dark Mode</div>
      <div class="readme">${readmeHtml.replace(/-light\.svg/g, '-dark.svg')}</div>
    </section>
    <section id="panel-light" class="gh-frame light">
      <div class="gh-label">GitHub Light Mode</div>
      <div class="readme">${readmeHtml.replace(/-dark\.svg/g, '-light.svg')}</div>
    </section>
  </div>
  <script>
    function setMode(mode) {
      const dark = document.getElementById('panel-dark');
      const light = document.getElementById('panel-light');
      const stage = document.getElementById('stage');
      document.querySelectorAll('.buttons button').forEach(b => b.classList.remove('active'));
      document.getElementById('btn-' + mode).classList.add('active');
      if (mode === 'both') {
        dark.classList.remove('hidden');
        light.classList.remove('hidden');
        stage.classList.add('split');
      } else if (mode === 'dark') {
        dark.classList.remove('hidden');
        light.classList.add('hidden');
        stage.classList.remove('split');
      } else {
        light.classList.remove('hidden');
        dark.classList.add('hidden');
        stage.classList.remove('split');
      }
    }
  </script>
</body>
</html>`;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    if (reqUrl.pathname === '/' || reqUrl.pathname === '/index.html') {
      const readme = await fs.readFile(path.join(ROOT, 'README.md'), 'utf8');
      // Strip <picture> and <source> in preview panels so explicit dark/light src forces each theme
      const imgsOnly = readme
        .replace(/<picture>\s*<source[^>]*>\s*<source[^>]*>\s*/g, '')
        .replace(/<\/picture>/g, '');
      res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
      res.end(buildPreviewHtml(imgsOnly));
      return;
    }

    const safeRel = path.normalize(reqUrl.pathname).replace(/^(\.\.[/\\])+/, '');
    const filePath = path.join(ROOT, safeRel);
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}`);
});
