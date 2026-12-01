// superdream update API (paste-safe version, ASCII only)
// routes: /version.json, /notice.json, /dl/<file>

const GH_USER = 'roypoy19900-code';
const GH_REPO = 'superdream-update';
const BRANCH = 'main';
const RELEASE_TAG = 'latest';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Cache-Control': 'public, max-age=60',
};

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const p = url.pathname;

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        },
      });
    }

    if (p.indexOf('/dl/') === 0) {
      const file = p.slice(4);
      const target = 'https://github.com/' + GH_USER + '/' + GH_REPO +
        '/releases/download/' + RELEASE_TAG + '/' + file;
      const r = await fetch(target, { redirect: 'follow' });
      if (!r.ok) {
        return new Response(JSON.stringify({ ok: false, error: 'asset not found', file: file }), {
          status: 404, headers: JSON_HEADERS,
        });
      }
      const resp = new Response(r.body, r);
      resp.headers.set('Access-Control-Allow-Origin', '*');
      return resp;
    }

    if (!/^\/[a-z0-9_-]+\.json$/.test(p)) {
      return new Response(JSON.stringify({ ok: false, error: 'not found' }), {
        status: 404, headers: JSON_HEADERS,
      });
    }

    const rawUrl = 'https://raw.githubusercontent.com/' + GH_USER + '/' + GH_REPO +
      '/' + BRANCH + p;
    const raw = await fetch(rawUrl, { cf: { cacheTtl: 60 } });
    if (!raw.ok) {
      return new Response(JSON.stringify({ ok: false, error: 'not found', path: p }), {
        status: 404, headers: JSON_HEADERS,
      });
    }
    return new Response(raw.body, { status: 200, headers: JSON_HEADERS });
  },
};
