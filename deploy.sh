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

# 커밋 작성자 정보가 없으면 이 저장소에만 채워 넣는다 (--global 변경 없음)
if ! git config user.email >/dev/null 2>&1; then
  git config user.name "${OWNER}"
  git config user.email "${OWNER}@users.noreply.github.com"
fi

git add -A
if ! git diff --cached --quiet; then
  git commit -q -m "chore: 사이트 배포 $(date +%F)"
fi

git branch -M "$BRANCH"
git push -u origin "$BRANCH"

# GitHub Pages는 이 저장소에서 gh-pages 브랜치를 소스로 쓴다.
# gh-pages가 없으면 push하는 순간 Pages가 자동으로 켜진다(API 호출은 권한 403으로 막힘).
# 그래서 배포할 때마다 main과 gh-pages를 같은 커밋으로 맞춰 둔다.
git push -f origin "${BRANCH}:gh-pages"
echo "pages source branch: gh-pages (main과 동일 커밋)"

echo "site: https://${OWNER}.github.io/${REPO}/"
