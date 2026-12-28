// Open every built page in headless Chrome and check what a visitor would see.
// Usage: node scripts/check-site.mjs <built-site-dir>
// Exits 1 with a list of problems if any check fails. Run by scripts/check-site.sh.
//
// Checks, per page:
//   all widths      no sideways scrolling (incl. 320px, WCAG reflow); no JS errors; every <img> loads
//   1280            text contrast as drawn, 4.5:1 (3:1 for large text), WCAG 1.4.3
//                   short pages don't scroll (no min-height overflow), no scroll bar on pages that can't scroll
//   desktop widths  the content column is 48rem (768px) and centred (layout-masonry pages)
//                   gallery tiles are square
//   1280            site style rules: one h1, title is 'Emran Poh' or 'Page | Emran Poh', no text below 13px,
//                   no bold (600+), no uppercase, no text or box shadows, no left-border accent bars
//   once            internal links and asset references point at files that exist
import { chromium, webkit, firefox } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = resolve(process.argv[2] || '_site');
const DESKTOP = [1280, 1512, 2560];
const PHONE = 390;
const NARROW = 320; // smallest phones and 400% zoom (WCAG 1.4.10 reflow)
const COLUMN = 768;
const SKIP = [/^\/googleb[0-9a-f]+\.html$/, /^\/404\.html$/];

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain',
  '.mp4': 'video/mp4', '.ico': 'image/x-icon' };

// Map a URL path to a file in the built site the way GitHub Pages does.
function fileFor(urlPath) {
  let p = decodeURIComponent(urlPath.split(/[?#]/)[0]);
  const f = join(root, p);
  for (const c of [f, join(f, 'index.html'), f + '.html']) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
}

const server = createServer(async (req, res) => {
  const f = fileFor(req.url);
  if (!f) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' });
  res.end(await readFile(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

function walk(dir) {
  return readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const pages = walk(root).filter(f => f.endsWith('.html'))
  .map(f => '/' + f.slice(root.length + 1).replace(/index\.html$/, ''))
  .filter(u => !SKIP.some(re => re.test(u)))
  .sort();

const problems = [];
const add = (page, msg) => problems.push(`${page}  ${msg}`);

// Progress bar (see ~/.claude/CLAUDE.md), only if the helper exists.
let job = null;
const progress = (...a) => { try { return execFileSync('progress', a, { encoding: 'utf8' }).trim(); } catch { return null; } };
job = progress('start', 'site checks', String(pages.length));

// ENGINE=webkit (Safari's engine) or ENGINE=firefox runs the same checks there; default is installed Chrome.
const ENGINE = process.env.ENGINE || 'chromium';
const browser = ENGINE === 'webkit' ? await webkit.launch({ headless: true })
  : ENGINE === 'firefox' ? await firefox.launch({ headless: true })
  : await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext();

for (const url of pages) {
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  const badRequests = [];
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(base)) badRequests.push(r.url().slice(base.length)); });

  // Redirect stubs (meta refresh) have no layout to check. Skip them before opening: in WebKit and
  // Firefox the refresh to a PDF starts a download and the page never finishes loading.
  const stub = fileFor(url);
  const isRedirect = stub && /http-equiv="refresh"/i.test(await readFile(stub, 'utf8'));
  for (const w of isRedirect ? [] : [...DESKTOP, PHONE, NARROW]) {
    await page.setViewportSize({ width: w, height: 900 });
    const resp = await page.goto(base + url, { waitUntil: 'load' });
    if (!resp || resp.status() >= 400) { add(url, `HTTP ${resp && resp.status()}`); break; }
    // Redirect stubs (meta refresh) have no layout to check.
    if (await page.$('meta[http-equiv="refresh"]')) break;
    // Load lazy images so every one is checked.
    await page.$$eval('img[loading="lazy"]', imgs => imgs.forEach(i => (i.loading = 'eager')));
    await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(150);

    const r = await page.evaluate(({ w, COLUMN }) => {
      const out = [];
      const de = document.documentElement;
      if (de.scrollWidth > de.clientWidth + 1) out.push(`scrolls sideways (${de.scrollWidth}px content in ${de.clientWidth}px)`);
      // A short page must not scroll: if the page is taller than the window only because the wrapper's
      // min-height pushed it there (not its content), a min-height rule and the header spacer add up wrong.
      const wrap = document.querySelector('.desktop-wrapper');
      const redirect = document.querySelector('meta[http-equiv="refresh"]');
      if (wrap && !redirect && de.scrollHeight > innerHeight + 1) {
        const min = parseFloat(getComputedStyle(wrap).minHeight) || 0;
        if (wrap.getBoundingClientRect().height <= min + 1) out.push(`scrolls ${de.scrollHeight - innerHeight}px with nothing to scroll to (wrapper min-height ${Math.round(min)}px)`);
      }
      const bar = document.querySelector('.scroll-progress');
      if (bar && getComputedStyle(bar).display !== 'none' && de.scrollHeight <= innerHeight + 1) out.push('scroll bar shown on a page that does not scroll');
      for (const img of document.images) {
        if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) out.push(`image does not load: ${img.getAttribute('src')}`);
      }
      // Text contrast as drawn (WCAG 1.4.3): own text of each visible element against the
      // background behind it, with every ancestor's opacity applied. Hidden (opacity 0) text is skipped.
      if (w === 1280) {
        document.getAnimations().forEach(an => { try { an.finish(); } catch (e) {} }); // measure the settled page, not the load fade-in
        const rgb = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (m) { const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v[3] ?? 1]; }
          const n = c.match(/color\(srgb ([^)]+)\)/); if (n) { const v = n[1].split(/[ /]+/).filter(Boolean).map(Number); return [v[0] * 255, v[1] * 255, v[2] * 255, v[3] ?? 1]; } return null; };
        const lum = ([r, g, b]) => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const behind = e => { const layers = []; for (let n = e; n; n = n.parentElement) { const cs = getComputedStyle(n);
            if (cs.backgroundImage !== 'none') return null; // text over a picture: can't judge here
            const c = rgb(cs.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; } }
          let base = [255, 255, 255]; for (const c of layers.reverse()) base = base.map((v, i) => c[i] * c[3] + v * (1 - c[3])); return base; };
        const seen = new Set();
        for (const e of document.querySelectorAll('body *')) {
          if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
          const r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest('.visually-hidden, .skip-link')) continue;
          const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue;
          let op = 1; for (let n = e; n; n = n.parentElement) op *= parseFloat(getComputedStyle(n).opacity); if (op === 0) continue;
          const fg = rgb(cs.color), bg = behind(e); if (!fg || !bg) continue;
          const a = fg[3] * op, col = fg.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a));
          const L1 = lum(col), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
          const px = parseFloat(cs.fontSize), large = px >= 24 || (parseInt(cs.fontWeight) >= 700 && px >= 18.66), need = large ? 3 : 4.5;
          const key = e.tagName + '.' + e.className;
          if (ratio < need && !seen.has(key)) { seen.add(key); out.push(`text contrast ${ratio.toFixed(2)}:1, needs ${need}:1 ("${e.textContent.trim().slice(0, 30)}", ${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]})`); }
        }
      }

      // Site style rules (AUDIT.md, decisions): checked once per page as drawn.
      if (w === 1280) {
        const h1s = document.querySelectorAll('h1').length;
        if (h1s !== 1) out.push(`style: ${h1s} h1 elements, expected 1`);
        const t = document.title;
        if (!(t === 'Emran Poh' || /^[^|]+ \| Emran Poh$/.test(t))) out.push(`style: page title "${t}" is not "Emran Poh" or "Page | Emran Poh"`);
        const seenStyle = new Set();
        const flag = (e, msg) => { const k = msg + e.tagName + '.' + String(e.className).split(' ')[0]; if (seenStyle.has(k)) return; seenStyle.add(k);
          out.push(`style: ${msg} (${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} "${(e.textContent || '').trim().slice(0, 24)}")`); };
        for (const e of document.querySelectorAll('body *')) {
          if (e.closest('script, style, svg, noscript, template, .visually-hidden, .skip-link')) continue;
          const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
          const cs = getComputedStyle(e);
          if (cs.visibility === 'hidden' || cs.display === 'none') continue;
          const ownText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
          if (ownText) {
            if (parseFloat(cs.fontSize) < 12.99 && !e.closest('sub, sup')) flag(e, `text is ${parseFloat(cs.fontSize)}px, minimum is 13px`);
            if (parseInt(cs.fontWeight) >= 600) flag(e, `font weight ${cs.fontWeight}, the site uses regular weight only`);
            if (cs.textTransform === 'uppercase') flag(e, 'uppercase text');
          }
          if (cs.textShadow !== 'none') flag(e, 'text shadow');
          if (cs.boxShadow !== 'none') flag(e, 'box shadow');
          const bl = parseFloat(cs.borderLeftWidth) > 0 && cs.borderLeftStyle !== 'none';
          const bo = ['Top', 'Right', 'Bottom'].some(side => parseFloat(cs['border' + side + 'Width']) > 0 && cs['border' + side + 'Style'] !== 'none');
          if (bl && !bo) flag(e, 'left-border accent bar');
        }
      }
      if (w > 768) {
        const main = document.querySelector('body.layout-masonry .main-column main.content');
        if (main) {
          const b = main.getBoundingClientRect(), cs = getComputedStyle(main);
          const inner = b.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
          const left = b.left + parseFloat(cs.paddingLeft), right = de.clientWidth - (b.right - parseFloat(cs.paddingRight));
          if (Math.abs(inner - COLUMN) > 2) out.push(`content column is ${Math.round(inner)}px, expected ${COLUMN}px`);
          else if (Math.abs(left - right) > 2) out.push(`content column is off-centre (${Math.round(left)}px left, ${Math.round(right)}px right)`);
        }
        for (const t of document.querySelectorAll('.gallery-strip-thumb')) {
          const tb = t.getBoundingClientRect();
          if (tb.width > 0 && Math.abs(tb.height - tb.width) > 2) {
            out.push(`tile not square (${Math.round(tb.width)}x${Math.round(tb.height)}): ${t.getAttribute('src') || ''}`);
            break; // one per page is enough
          }
        }
      }
      return out;
    }, { w, COLUMN });
    for (const m of r) add(url, `@${w}px: ${m}`);
  }

  // Internal links and assets (checked once, from the HTML).
  const refs = await page.$$eval('a[href], link[href], script[src], img[src], source[src], video[src]', els =>
    els.map(e => e.getAttribute('href') ?? e.getAttribute('src')));
  for (const ref of new Set(refs)) {
    if (!ref || !ref.startsWith('/') || ref.startsWith('//')) continue;
    if (!fileFor(ref)) add(url, `broken link: ${ref}`);
  }
  for (const b of new Set(badRequests)) add(url, `request failed: ${b}`);
  for (const e of new Set(errors)) add(url, `JS error: ${e.slice(0, 160)}`);
  await page.close();
  if (job) progress('step', job, '1', url);
}

await browser.close();
server.close();

// Collapse the same message repeated across widths.
const unique = [...new Set(problems)];
if (unique.length) {
  if (job) progress('fail', job, `${unique.length} problems`);
  console.error(`\nSite checks FAILED, ${unique.length} problem(s) on ${pages.length} pages:\n`);
  for (const p of unique) console.error('  ' + p);
  process.exit(1);
}
if (job) progress('done', job, `${pages.length} pages ok`);
console.log(`Site checks passed: ${pages.length} pages at ${[...DESKTOP, PHONE, NARROW].join(', ')}px${ENGINE === 'chromium' ? '' : ' in ' + ENGINE}.`);
