# superdream-update

超梦计划（SUPERDREAM PROJECT）的更新与发布仓库。

## 内容

| 文件 | 用途 |
|---|---|
| `site/index.html` | 官网单页（部署到 Cloudflare Pages，绑定 poylink.xyz） |
| `version.json` | 静默更新版本清单（Worker `/version.json` 转发） |
| `notice.json` | 应用内公告（Worker `/notice.json` 转发） |
| `cloudflare/worker.js` | Cloudflare Worker 代码（绑定 workdesk-api.poylink.xyz） |

## 发版流程（每次更新）

1. 更新 `site/index.html`（如官网有改动）
2. 更新 `version.json`：`version` +1、`url` 指向新包、`notes` 写更新说明
3. 如需公告：更新 `notice.json`
4. 打更新包（resources/app 的 zip，约 2MB），上传到 GitHub Releases 的 `latest` tag
5. 约 1 分钟内全网生效（Worker 缓存 60s）

## Cloudflare 部署（一次性）

- **Worker**：Cloudflare Dashboard → Workers 和 Pages → 创建 Worker → 粘贴 `cloudflare/worker.js` → 设置 → 域和路由 → 自定义域 `workdesk-api.poylink.xyz`
- **Pages**：Workers 和 Pages → 创建 → Pages → 连接 Git 仓库（本仓库）→ 构建输出目录 `site` → 自定义域 `poylink.xyz` / `www.poylink.xyz`

## 更新包打包含义

更新包只含 `resources/app` 内的应用文件（quick-launch-2077.html、main.js、preload.js、
各 html、package.json 等），**不含** Electron 运行时（358MB 永不变）。用户端启动时
检查 version.json → 后台下载 → 下次启动换包生效。
