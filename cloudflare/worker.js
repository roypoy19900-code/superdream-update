/**
 * 超梦计划 更新 API Worker
 * 绑定自定义域：workdesk-api.poylink.xyz
 *
 * 路由：
 *   /version.json  → GitHub raw（缓存 60s，发版 1 分钟内全网生效）
 *   /notice.json   → GitHub raw（缓存 60s）
 *   /dl/<file>     → GitHub Releases 资产（跟随重定向，固定 tag: latest）
 *
 * 发版流程：
 *   1. 更新仓库里的 version.json / notice.json
 *   2. 在 GitHub Releases 上传更新包到 tag「latest」（覆盖式）
 *   无需改动本 Worker。
 */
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

    // /dl/xxx → GitHub Releases 资产转发
    if (p.startsWith('/dl/')) {
      const file = p.slice(4);
      const target = `https://github.com/${GH_USER}/${GH_REPO}/releases/download/${RELEASE_TAG}/${file}`;
      const r = await fetch(target, { redirect: 'follow' });
      if (!r.ok) {
        return new Response(JSON.stringify({ ok: false, error: 'asset not found', file }), {
          status: 404, headers: JSON_HEADERS,
        });
      }
      const resp = new Response(r.body, r);
      resp.headers.set('Access-Control-Allow-Origin', '*');
      return resp;
    }

    // 其它路径 → raw 文件转发（仅允许 .json，防止被当开放代理）
    if (!/^\/[a-z0-9_-]+\.json$/.test(p)) {
      return new Response(JSON.stringify({ ok: false, error: 'not found' }), {
        status: 404, headers: JSON_HEADERS,
      });
    }
    const raw = await fetch(
      `https://raw.githubusercontent.com/${GH_USER}/${GH_REPO}/${BRANCH}${p}`,
      { cf: { cacheTtl: 60 } }
    );
    if (!raw.ok) {
      return new Response(JSON.stringify({ ok: false, error: 'not found', path: p }), {
        status: 404, headers: JSON_HEADERS,
      });
    }
    return new Response(raw.body, { status: 200, headers: JSON_HEADERS });
  }
};
