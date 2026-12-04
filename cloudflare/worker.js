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
    // 两个关键改造（2026-12-05，为了解决「迅雷下载慢 / 资源数 1/1」）：
    //   ① 透传 Range 头 → 上游返回 206，迅雷等下载器才能开多线程分段下载
    //      （不透传的话它只能单连接整文件拉，这正是「资源数 1/1」的由来）
    //   ② cf.cacheEverything → 132MB 的 exe 缓存在 Cloudflare 边缘节点，
    //      第一个用户下完之后所有人本地取，不再实时跨境回源 GitHub
    //      （.exe 不在 Cloudflare 默认可缓存扩展名列表里，必须显式开）
    if (p.startsWith('/dl/')) {
      const file = p.slice(4);
      const target = `https://github.com/${GH_USER}/${GH_REPO}/releases/download/${RELEASE_TAG}/${file}`;
      const range = request.headers.get('range');
      const init = { redirect: 'follow', cf: { cacheEverything: true, cacheTtl: 2592000 } };
      if (range) init.headers = { Range: range };
      const r = await fetch(target, init);
      if (!r.ok) {
        return new Response(JSON.stringify({ ok: false, error: 'asset not found', file }), {
          status: 404, headers: JSON_HEADERS,
        });
      }
      const h = new Headers(r.headers);
      h.set('Access-Control-Allow-Origin', '*');
      h.set('Accept-Ranges', 'bytes');
      h.set('Cache-Control', 'public, max-age=2592000');
      // HEAD 探测（下载器常先问大小）：只回头，不回体
      if (request.method === 'HEAD') return new Response(null, { status: r.status, headers: h });
      return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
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
