#!/usr/bin/env bash
# 저장소에 사이트를 올리고 GitHub Pages를 켠다.
# 사용: ./deploy.sh   (저장소가 이미 만들어져 있어야 함)
set -euo pipefail

OWNER="dhtmdgur02-cell"
REPO="homepick-deals"
BRANCH="main"

cd "$(dirname "$0")"

if ! git rev-parse --git-dir >/dev/null 2>&1; then
  git init -q
  git checkout -q -b "$BRANCH"
fi

if ! git remote get-url origin >/dev/null 2>&1; then
  git remote add origin "https://github.com/${OWNER}/${REPO}.git"
fi

git add -A
if ! git diff --cached --quiet; then
  git commit -q -m "chore: 사이트 배포 $(date +%F)"
fi

git branch -M "$BRANCH"
git push -u origin "$BRANCH"

# Pages 활성화 (이미 켜져 있으면 409가 나며 무시해도 됨)
gh api -X POST "/repos/${OWNER}/${REPO}/pages" \
  -f 'source[branch]='"${BRANCH}" -f 'source[path]=/' >/dev/null 2>&1 \
  && echo "pages: enabled" || echo "pages: API로 켜지 못했습니다(이미 켜졌거나 권한 부족) — Settings → Pages에서 main /(root) 확인"

echo "site: https://${OWNER}.github.io/${REPO}/"
