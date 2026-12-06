// Drop-in replacement for @supabase/supabase-js talking to api.pulseclient.xyz (Cloudflare D1 + Discord OAuth).
(function () {
  const SESSION_KEY = 'sb-pulse-d1-auth-token';

  function parseHashSession() {
    if (!window.location.hash || window.location.hash.length < 2) return null;
    const params = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = params.get('access_token');
    if (!accessToken) return null;
    const expiresIn = parseInt(params.get('expires_in') || '2592000', 10);
    return { accessToken, expiresAt: Math.floor(Date.now() / 1000) + expiresIn };
  }

  function decodeJwtClaims(token) {
    try {
      const payloadPart = token.split('.')[1];
      const b64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((payloadPart.length + 3) % 4);
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const claims = JSON.parse(new TextDecoder().decode(bytes));
      if (claims.exp && claims.exp < Math.floor(Date.now() / 1000)) return null;
      return claims;
    } catch {
      return null;
    }
  }

  function claimsToUser(claims) {
    if (!claims) return null;
    return {
      id: claims.sub,
      email: claims.email || '',
      discord_id: claims.discord_id || claims.user_metadata?.sub || '',
      role: 'authenticated',
      user_metadata: claims.user_metadata || {},
      app_metadata: claims.app_metadata || {},
      identities: claims.identities || [],
    };
  }

  function decodeJwtUser(token) {
    return claimsToUser(decodeJwtClaims(token));
  }

  function encodeVal(v) {
    if (v === null) return 'null';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    return String(v);
  }

  function createClient(baseUrl, publicKey) {
    const cleanBase = String(baseUrl || '').replace(/\/+$/, '');
    const authListeners = new Set();

    function readStoredSession() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (!raw) return null;
        const obj = JSON.parse(raw);
        if (!obj?.access_token) return null;
        const claims = decodeJwtClaims(obj.access_token);
        const user = claimsToUser(claims);
        if (!user) {
          localStorage.removeItem(SESSION_KEY);
          return null;
        }
        return {
          access_token: obj.access_token,
          token_type: 'bearer',
          expires_at: typeof claims.exp === 'number' ? claims.exp : undefined,
          user,
        };
      } catch {
        return null;
      }
    }

    function saveStoredSession(accessToken, user) {
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ access_token: accessToken, user }));
      } catch {}
    }

    // Consume #access_token=... immediately on load
    const hashTok = parseHashSession();
    if (hashTok) {
      const hashUser = decodeJwtUser(hashTok.accessToken);
      if (hashUser) {
        saveStoredSession(hashTok.accessToken, hashUser);
        try {
          history.replaceState(null, '', window.location.pathname + window.location.search);
        } catch {}
      }
    }

    function getAccessToken() {
      const sess = readStoredSession();
      return sess ? sess.access_token : '';
    }

    const auth = {
      async getSession() {
        return { data: { session: readStoredSession() }, error: null };
      },
      async refreshSession() {
        const sess = readStoredSession();
        if (!sess) return { data: { session: null }, error: null };
        try {
          const res = await fetch(`${cleanBase}/auth/v1/user`, {
            headers: { apikey: publicKey, Authorization: `Bearer ${sess.access_token}` },
          });
          if (!res.ok) return { data: { session: null }, error: { message: 'Session expired' } };
          const user = await res.json();
          const updated = { ...sess, user };
          saveStoredSession(sess.access_token, user);
          return { data: { session: updated }, error: null };
        } catch {
          return { data: { session: sess }, error: null };
        }
      },
      onAuthStateChange(callback) {
        if (typeof callback === 'function') {
          authListeners.add(callback);
          const cur = readStoredSession();
          if (cur) {
            setTimeout(() => {
              try { callback('SIGNED_IN', cur); } catch {}
            }, 0);
          }
        }
        return { data: { subscription: { unsubscribe: () => authListeners.delete(callback) } } };
      },
      async signInWithOAuth({ provider, options } = {}) {
        const redirectTo = (options && options.redirectTo) || (window.location.origin + window.location.pathname);
        const url = `${cleanBase}/auth/v1/authorize?provider=${encodeURIComponent(provider || 'discord')}&redirect_to=${encodeURIComponent(redirectTo)}`;
        window.location.assign(url);
        return { data: { url }, error: null };
      },
      async signOut() {
        const tok = getAccessToken();
        try { localStorage.removeItem(SESSION_KEY); } catch {}
        if (tok) {
          fetch(`${cleanBase}/auth/v1/logout`, {
            method: 'POST',
            headers: { apikey: publicKey, Authorization: `Bearer ${tok}` },
          }).catch(() => {});
        }
        for (const cb of authListeners) {
          try { cb('SIGNED_OUT', null); } catch {}
        }
        return { error: null };
      },
      getAccessToken,
    };

    function from(table) {
      const state = {
        method: 'GET',
        selectCols: '*',
        selectOpts: null,
        filters: [],
        orders: [],
        limitVal: null,
        singleMode: null,
        body: null,
        onConflict: null,
        mergeDuplicates: false,
      };

      const builder = {
        select(cols = '*', opts = null) {
          if (state.method === 'GET') {
            state.selectCols = cols || '*';
            state.selectOpts = opts || null;
          } else {
            state.returnRep = true;
          }
          return builder;
        },
        insert(rows) {
          state.method = 'POST';
          state.body = rows;
          return builder;
        },
        upsert(rows, opts = {}) {
          state.method = 'POST';
          state.body = rows;
          state.mergeDuplicates = true;
          if (opts && opts.onConflict) state.onConflict = opts.onConflict;
          return builder;
        },
        update(patch) {
          state.method = 'PATCH';
          state.body = patch;
          return builder;
        },
        delete() {
          state.method = 'DELETE';
          return builder;
        },
        eq(col, val) {
          state.filters.push([col, `eq.${encodeVal(val)}`]);
          return builder;
        },
        neq(col, val) {
          state.filters.push([col, `neq.${encodeVal(val)}`]);
          return builder;
        },
        like(col, pat) {
          state.filters.push([col, `like.${pat}`]);
          return builder;
        },
        ilike(col, pat) {
          state.filters.push([col, `ilike.${pat}`]);
          return builder;
        },
        or(expr) {
          if (expr) state.filters.push(['or', `(${expr.replace(/^\(([\s\S]*)\)$/, '$1')})`]);
          return builder;
        },
        order(col, opts = {}) {
          const dir = opts && opts.ascending === false ? 'desc' : 'asc';
          state.orders.push(`${col}.${dir}`);
          return builder;
        },
        limit(n) {
          state.limitVal = n;
          return builder;
        },
        single() {
          state.singleMode = 'single';
          return builder;
        },
        maybeSingle() {
          state.singleMode = 'maybeSingle';
          return builder;
        },
        async _exec() {
          const qs = new URLSearchParams();
          const isHeadCount = Boolean(state.selectOpts && state.selectOpts.head);
          const wantExactCount = Boolean(state.selectOpts && state.selectOpts.count === 'exact');

          if (state.method === 'GET') {
            qs.set('select', isHeadCount ? 'count' : (state.selectCols || '*'));
          }
          for (const [k, v] of state.filters) qs.append(k, v);
          if (state.orders.length > 0) qs.set('order', state.orders.join(','));
          if (state.limitVal !== null && state.limitVal !== undefined) qs.set('limit', String(state.limitVal));
          if (state.onConflict) qs.set('on_conflict', state.onConflict);

          const prefer = [];
          if (wantExactCount) prefer.push('count=exact');
          if (state.mergeDuplicates) prefer.push('resolution=merge-duplicates');
          if (state.returnRep || state.singleMode) prefer.push('return=representation');

          const headers = {
            apikey: publicKey,
            'Content-Type': 'application/json',
          };
          const tok = getAccessToken();
          if (tok) headers.Authorization = `Bearer ${tok}`;
          else headers.Authorization = `Bearer ${publicKey}`;
          if (prefer.length > 0) headers.Prefer = prefer.join(',');

          const qStr = qs.toString();
          const url = `${cleanBase}/rest/v1/${encodeURIComponent(table)}${qStr ? '?' + qStr : ''}`;
          try {
            const res = await fetch(url, {
              method: isHeadCount && state.method === 'GET' ? 'HEAD' : state.method,
              headers,
              body: state.body !== null ? JSON.stringify(state.body) : undefined,
            });

            let count = null;
            const cr = res.headers.get('Content-Range');
            if (cr && cr.includes('/')) {
              const parsed = parseInt(cr.split('/')[1], 10);
              if (Number.isFinite(parsed)) count = parsed;
            }

            if (!res.ok) {
              let errObj = { message: `HTTP ${res.status}` };
              try { errObj = await res.json(); } catch {}
              return { data: null, error: errObj, count };
            }

            if (res.status === 204 || isHeadCount) {
              return { data: null, error: null, count };
            }

            const rawText = await res.text();
            const json = rawText ? JSON.parse(rawText) : null;
            if (state.singleMode === 'single') {
              if (!Array.isArray(json) || json.length !== 1) {
                return { data: null, error: { message: 'Row not found or multiple rows' }, count };
              }
              return { data: json[0], error: null, count };
            }
            if (state.singleMode === 'maybeSingle') {
              return { data: Array.isArray(json) ? (json[0] || null) : json, error: null, count };
            }
            return { data: json, error: null, count };
          } catch (err) {
            return { data: null, error: { message: err.message || 'Network error' }, count: null };
          }
        },
        then(onFulfilled, onRejected) {
          return builder._exec().then(onFulfilled, onRejected);
        },
      };

      return builder;
    }

    function channel() {
      const ch = {
        on() { return ch; },
        subscribe() { return { unsubscribe() {} }; },
      };
      return ch;
    }

    return { auth, from, channel, getAccessToken };
  }

  window.supabase = { createClient };
})();
