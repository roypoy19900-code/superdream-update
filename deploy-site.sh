#!/usr/bin/env bash
# 把 site/index.html 推到 Cloudflare Worker「superdream-update」（静态资源）
#
# 用法：
#   export CLOUDFLARE_API_TOKEN=<你的 token>
#   bash deploy-site.sh
#
# 注意：官网不是 Pages 项目，而是 Workers Static Assets。
# 所以往 GitHub 推代码不会自动上线，必须跑一次本脚本（或用 wrangler deploy）。
set -euo pipefail
cd "$(dirname "$0")"

if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  echo "缺少 CLOUDFLARE_API_TOKEN" >&2
  exit 1
fi
export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-b8925896a264a50591c583354af1139b}"

cp ../site/index.html worker-site/public/index.html
echo "→ 已同步 site/index.html ($(wc -c < worker-site/public/index.html) bytes)"
grep -o 'meta name="build" content="[^"]*"' worker-site/public/index.html || true

cd worker-site
npx --yes wrangler@4 deploy
echo "→ 完成：https://superdream.poylink.xyz"
