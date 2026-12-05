// Static files that carry a ?v= cache-busting query in the HTML: safe to cache
// for a year, because build.js rewrites ?v= to a content hash on every build.
const IMMUTABLE_RE = /\.(?:css|mjs|js|woff2?|ttf|otf)$/i;
// Images / media are referenced from several places without a version query,
// so they get a long but recoverable TTL instead.
const MEDIA_RE = /\.(?:png|jpe?g|webp|avif|gif|svg|ico|mp3|mp4|webm)$/i;
// Binaries are served as downloads (this replaced the old vercel.json headers).
const DOWNLOAD_TYPES = {
  '.exe': 'application/octet-stream',
  '.msi': 'application/x-msi',
  '.bat': 'application/x-bat',
  '.cmd': 'application/x-bat'
};

// Applied to every response. CSP is Report-Only on purpose: the pages still use
// inline scripts, inline style attributes and inline event handlers, so an
// enforcing policy would break the site. Switch it to `Content-Security-Policy`
// once those are gone and the browser console shows no violations.
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'Content-Security-Policy-Report-Only': [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' https:",
    "connect-src 'self' https://api.pulseclient.xyz https://pulseclient.xyz",
    "frame-src https://discord.com https://discordapp.com"
  ].join('; ')
};

function harden(response) {
  const secured = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  });
  for (const name of Object.keys(SECURITY_HEADERS)) {
    if (!secured.headers.has(name)) secured.headers.set(name, SECURITY_HEADERS[name]);
  }
  return secured;
}

// Serves dist/404.html with a real 404 status for HTML navigations.
async function notFoundPage(request, env) {
  const pageUrl = new URL(request.url);
  pageUrl.pathname = '/404.html';
  const page = await env.ASSETS.fetch(new Request(pageUrl.toString(), request));
  if (page.status !== 200) return null;

  const headers = new Headers();
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  return harden(new Response(request.method === 'HEAD' ? null : page.body, {
    status: 404,
    headers
  }));
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 0. Force HTTPS (Cloudflare "Always Use HTTPS" equivalent, enforced in code)
    if (url.protocol === 'http:') {
      url.protocol = 'https:';
      const status = request.method === 'GET' || request.method === 'HEAD' ? 301 : 308;
      return Response.redirect(url.toString(), status);
    }

    // 1. Clean URLs for the legal pages
    const LEGAL_ROUTES = {
      '/privacy': '/privacy.html',
      '/terms': '/terms.html',
      '/cookies': '/cookies.html',
      '/licenses': '/licenses.html'
    };
    const cleanPath = url.pathname.replace(/\/+$/, '') || '/';
    if (LEGAL_ROUTES[cleanPath]) {
      const pageUrl = new URL(request.url);
      pageUrl.pathname = LEGAL_ROUTES[cleanPath];
      return harden(await env.ASSETS.fetch(new Request(pageUrl.toString(), request)));
    }

    // 2. Logs routing rewrite (replaces vercel.json rewrite)
    if (url.hostname.startsWith('logs.') || url.pathname === '/logs') {
      const logsUrl = new URL(request.url);
      logsUrl.pathname = '/logs.html';
      return harden(await env.ASSETS.fetch(new Request(logsUrl.toString(), request)));
    }

    // 3. Direct streaming for .jar files (bypasses 25MB Cloudflare asset limit by fetching directly from GitHub Raw)
    if (url.pathname.endsWith('.jar')) {
      const jarTargetUrl = 'https://raw.githubusercontent.com/Error404Missing/PulseClient/main/PulseClient-Fabric-1.21.11.jar?t=' + Math.floor(Date.now() / 60000);

      const upstream = await fetch(jarTargetUrl, {
        headers: {
          'User-Agent': request.headers.get('User-Agent') || 'PulseClient-Download-Proxy'
        },
        cf: {
          cacheEverything: false,
          cacheTtl: 0
        }
      });

      if (!upstream.ok) {
        // Fallback: Redirect directly to GitHub raw if upstream stream fails
        return Response.redirect(jarTargetUrl, 302);
      }

      const filename = url.pathname.split('/').pop() || 'PulseClient-Fabric-1.21.11.jar';
      const responseHeaders = new Headers(upstream.headers);
      responseHeaders.set('Content-Type', 'application/java-archive');
      responseHeaders.set('Content-Disposition', `attachment; filename="${filename}"`);
      responseHeaders.set('Cache-Control', 'public, max-age=0, must-revalidate');
      responseHeaders.set('Access-Control-Allow-Origin', '*');

      return harden(new Response(upstream.body, {
        status: 200,
        headers: responseHeaders
      }));
    }

    // 4. Serve all other static assets (HTML, CSS, JS, images) via native Cloudflare Static Assets
    const assetResponse = await env.ASSETS.fetch(request);
    const method = request.method;

    // 4a. Branded 404 for page navigations instead of Cloudflare's bare page.
    if (assetResponse.status === 404 && (method === 'GET' || method === 'HEAD')) {
      const accept = request.headers.get('Accept') || '';
      if (accept.includes('text/html')) {
        const branded = await notFoundPage(request, env);
        if (branded) return branded;
      }
    }

    // 4b. Executables: force a download with a real filename.
    const dot = url.pathname.lastIndexOf('.');
    const extension = dot === -1 ? '' : url.pathname.slice(dot).toLowerCase();
    if (DOWNLOAD_TYPES[extension] && (method === 'GET' || method === 'HEAD') && assetResponse.status === 200) {
      const filename = url.pathname.split('/').pop() || 'download' + extension;
      const download = new Response(assetResponse.body, assetResponse);
      download.headers.set('Content-Type', DOWNLOAD_TYPES[extension]);
      download.headers.set('Content-Disposition', `attachment; filename="${filename}"`);
      download.headers.set('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
      return harden(download);
    }

    if ((method === 'GET' || method === 'HEAD') && assetResponse.status === 200) {
      // HTML and other documents keep revalidating; only immutable assets are cached long.
      if (IMMUTABLE_RE.test(url.pathname)) {
        const cached = new Response(assetResponse.body, assetResponse);
        cached.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        return harden(cached);
      }
      if (MEDIA_RE.test(url.pathname)) {
        const cached = new Response(assetResponse.body, assetResponse);
        cached.headers.set('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
        return harden(cached);
      }
    }

    return harden(assetResponse);
  }
};
