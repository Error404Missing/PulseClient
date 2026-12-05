# PulseClient website

Static marketing site + dashboard for PulseClient, served by a Cloudflare Worker
(`worker.js`) from the generated `dist/` directory. The license/API backend is a
separate Worker (`pulse-api`) that also serves the API reference page from
`api_current.html`.

## Layout

| Path | What it is |
| --- | --- |
| `index.html` | Main SPA shell (auth gate, landing page, dashboard, admin panel). |
| `app.js` | All client logic (~400 KB, plain JS, no bundler). |
| `*.css` | Layered themes: `style.css` (base), then `glass2`, `hero-v2`, `redesign`, `polish`, `motion`, `refresh`, `alive`, `vivid`, `christmas`, page-specific ones. |
| `logs.html` / `logs.js` | `logs.pulseclient.xyz` viewer (also at `/logs`). |
| `api_current.html` | API reference page, mirror of the `pulse-api` gateway page. |
| `privacy/terms/cookies/licenses.html` | Legal pages, served at clean URLs by the Worker. |
| `404.html` | Branded not-found page (served by the Worker with status 404). |
| `worker.js` | Worker: HTTPS redirect, clean URLs, jar proxy, security headers, 404, cache policy. |
| `build.js` | Copies the site into `dist/` and hashes asset URLs. |
| `dist/` | Build output. This is what `wrangler` uploads as static assets; do not edit by hand. |

Ignored by the build (never public): `.git`, `.freebuff`, `.wrangler`,
`.cloud-attachments`, `_next`, `PulseClient/`, `design-concepts/`, `*.jar`,
`*.md`, `build.js`, `worker.js`, `wrangler.jsonc`, `vercel.json`, `.map` files.

## Build and deploy

```bash
node build.js                 # regenerate dist/
npx wrangler deploy           # or commit + push if the Worker is wired to the repo
```

`wrangler.jsonc` runs `node build.js` itself as the build command, so a plain
`wrangler deploy` is enough when wrangler is installed.

## Cache busting

`build.js` rewrites every `*.css?v=...` / `*.js?v=...` reference in the generated
HTML to a short hash of that file's content. The Worker serves those files with
`Cache-Control: public, max-age=31536000, immutable`, so:

- never edit `dist/` by hand;
- never bump `?v=` manually — the hash changes when the file changes;
- any HTML change is picked up because HTML is revalidated (`max-age=0`).

`api_current.html` is self-contained (no external CSS/JS) on purpose: it is
fetched by the `pulse-api` Worker and cached there.

## Security headers

`worker.js` adds to every response:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` (camera/mic/geolocation/payment/usb disabled)
- `Cross-Origin-Opener-Policy: same-origin-allow-popups`
- `Content-Security-Policy-Report-Only` — **report only**, because the pages use
  inline `<script>` blocks, inline `style=` attributes and inline `onerror=`
  handlers. Enforcing it today would break the site.

To switch CSP to enforcing: move inline scripts to files, replace inline event
handlers with `addEventListener`, then rename the header to
`Content-Security-Policy` and fix whatever the console reports.

## Known gaps (deliberately not automated here)

- No source bundling/minification; 20+ blocking CSS/JS requests. Cloudflare
  Auto Minify or a real bundler would shrink the first paint.
- Only 32 `aria-*` attributes across a 5 000-line page and no skip link —
  accessibility audit pending.
- No error tracking or uptime monitoring. `/verify` failing or a D1 outage is
  currently only visible through user reports.
- `verify`/`audit`/`admin` endpoints live in the separate `pulse-api` Worker,
  whose source is not in this repo.
