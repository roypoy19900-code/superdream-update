# superdream-update

超梦计划（SUPERDREAM PROJECT）的更新与发布仓库。

## 内容

| 文件 | 用途 |
|---|---|
| `site/index.html` | 官网单页（Cloudflare 项目 `superdream-update`，域名 `superdream.poylink.xyz`） |
| `version.json` | 静默更新版本清单（Worker `/version.json` 转发） |
| `notice.json` | 应用内公告（Worker `/notice.json` 转发） |
| `cloudflare/worker.js` | Cloudflare Worker 代码（带中文注释的可读版） |
| `cloudflare/worker.paste.js` | 同上，**纯 ASCII 粘贴版**（后台编辑器实际部署的就是这份） |

## 当前下载地址

| 通道 | 地址 | 状态 |
|---|---|---|
| 直链（Worker 反代 GitHub Releases） | `https://workdesk-api.poylink.xyz/dl/SuperdreamProject-Setup-1.0.0.exe` | ✅ 已上线（2026-12-01） |
| GitHub Releases 原始地址 | `https://github.com/roypoy19900-code/superdream-update/releases/download/latest/SuperdreamProject-Setup-1.0.0.exe` | 已上传（132,655,812 B） |
| 网盘备份 | 见官网通道 B（提取码 xdnt） | 可用 |

安装包 sha256：`ebe022efee9454d85dfb60b82dd1a9f66f29cc9b9db722e313837bfb51436568`

> 官网下载区自带连通性探测：`/version.json` 通 → 直链按钮点亮；不通 → 按钮置灰并引导走网盘。
> Worker 部署完成后无需改站点代码，刷新即自动点亮。

## Cloudflare 现状（2026-12-01）

| 资源 | 名称 | 域名 | 类型 | 状态 |
|---|---|---|---|---|
| Worker | `superdream-api` | `workdesk-api.poylink.xyz` | 手写脚本（模块） | 已上线：更新 API + 直链 |
| Worker | `superdream-update` | `superdream.poylink.xyz` | **Workers Static Assets**（不是 Pages！） | 已上线：官网 |
| 根域 | — | `poylink.xyz` | — | 不使用 |

官网正式地址：**https://superdream.poylink.xyz**

### 关键：官网不会随 git push 自动上线

`superdream-update` 是 Workers Static Assets，**没有连 Git**。推仓库只是备份，线上不会更新，必须跑一次部署：

```bash
export CLOUDFLARE_API_TOKEN=<token>
bash deploy/deploy-site.sh
```

脚本做两件事：把 `site/index.html` 拷进 `worker-site/public/`，再 `wrangler deploy`（配置见 `worker-site/wrangler.toml`）。

### 验证线上版本

```bash
curl -s --noproxy '*' https://superdream.poylink.xyz/ | grep -o 'meta name="build" content="[^"]*"'
curl -s --noproxy '*' https://workdesk-api.poylink.xyz/version.json
curl -sI --noproxy '*' -L https://workdesk-api.poylink.xyz/dl/SuperdreamProject-Setup-1.0.0.exe | grep -i content-length
```

正常应依次返回：当前 build 标记、版本 JSON、`132655812`。

> 本站域名的 curl 需要 `--noproxy '*'`：本机代理会拦截 Cloudflare 域名并返回 000。

## 发版流程（每次更新）

1. 更新 `site/index.html`（如官网有改动）
2. 更新 `version.json`：`version` +1、`url` 指向新包、`notes` 写更新说明
3. 如需公告：更新 `notice.json`
4. 打更新包（resources/app 的 zip，约 2MB），上传到 GitHub Releases 的 `latest` tag
5. 约 1 分钟内全网生效（Worker 缓存 60s）

## Cloudflare 部署（一次性）

- **Worker**：Cloudflare Dashboard → Workers 和 Pages → 创建 Worker（选 Hello World，**不要** Connect to GitHub）→ 名字 `superdream-api` → Edit code → 全选删除模板 → 粘贴 `cloudflare/worker.paste.js` → Deploy → 设置 → 域和路由 → 添加 → 自定义域 `workdesk-api.poylink.xyz`
- **Pages / 官网**：Workers 和 Pages → 创建 → 连接 Git 仓库（本仓库）→ 构建输出目录 `site` → 自定义域 `superdream.poylink.xyz`（根域不使用）

判断 Worker 部署成功的标志：`/version.json` 返回版本 JSON，根路径 `/` 返回 `{"ok":false,"error":"not found"}`（只放行 `/dl/*` 与 `*.json`）。

> 踩过的坑：在后台编辑器里粘贴代码前必须 `Ctrl+A` 全选删除原模板，否则残留的 `export default` 会与粘贴内容冲突，报 `Invalid or unexpected token`（报错行号会远大于文件实际行数，可据此判断是残留而非语法问题）。

## 更新包打包含义

更新包只含 `resources/app` 内的应用文件（quick-launch-2077.html、main.js、preload.js、
各 html、package.json 等），**不含** Electron 运行时（358MB 永不变）。用户端启动时
检查 version.json → 后台下载 → 下次启动换包生效。
