# 홈픽 데일리딜 (homepick-deals)

쿠팡 생필품·주방살림·가젯 특가의 **가격 등락과 할인율을 매일 저녁 다시 확인해 정리하는** 정적 사이트입니다.
GitHub Pages로 배포하며, 빌드 도구 없이 `index.html` · `style.css` · `app.js` · `data/deals.json` 네 파일로 동작합니다.

## 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 화면 구조(헤더 통계, 필터, TOP 3, 상품 그리드, 안내, 공정위 문구) |
| `style.css` | 모바일 우선 디자인(모바일 2열 / PC 자동 채움) |
| `app.js` | `data/deals.json`을 읽어 카드 렌더링·필터·정렬·등락 표시 |
| `data/deals.json` | 상품 목록과 가격 기록(`history`) |
| `scripts/update_price.py` | 오늘 확인한 가격을 `history`에 반영하고 할인율·업데이트 시각을 갱신 |

## 상품 데이터 형식

```json
{
  "id": "codi-lavender-30m-30",
  "name": "코디 라벤더 3겹 롤화장지, 30m, 30롤",
  "category": "생필품",
  "price": 12900,
  "originalPrice": 20900,
  "discountRate": 38,
  "rocket": true,
  "reviews": 206421,
  "image": "https://thumbnail.coupangcdn.com/...",
  "url": "https://link.coupang.com/a/...",
  "sourceUrl": "https://www.coupang.com/vp/products/...",
  "history": [{ "date": "2026-11-28", "price": 12900 }]
}
```

- `category`는 `생필품` · `주방·살림` · `가젯·특가` 중 하나입니다.
- `url`은 쿠팡 파트너스 간편 링크(`https://link.coupang.com/a/...`)입니다.
- `history`가 1건이면 카드에 `기준가 등록`, 2건 이상이면 직전 기록과 비교해 `내림`/`오름`/`변동 없음`으로 표시합니다.

## 매일 갱신

1. 쿠팡에서 상품별 현재 판매가·정가·상품평 수를 확인합니다. (파트너스 링크가 없는 신규 상품은 `partners.coupang.com` → 간편 링크 만들기에서 발급)
2. 아래 형식의 `today.json`을 만듭니다.

```json
[
  { "id": "codi-lavender-30m-30", "price": 12400 },
  { "id": "hatban-210g-24", "price": 26080, "originalPrice": 32890, "reviews": 594302 }
]
```

3. 실행합니다.

```bash
python3 scripts/update_price.py --input today.json
# 날짜 지정: --date 2026-11-29
# 품절·판매종료 상품 제외: --drop samdasoo-2l-12
```

4. `data/deals.json`을 커밋·푸시하면 1~2분 뒤 사이트에 반영됩니다.
   Pages 소스가 `gh-pages` 브랜치이므로 `git push origin main && git push origin main:gh-pages`로
   두 브랜치를 함께 올립니다(`bash deploy.sh` 한 번으로 같은 일이 됩니다).

같은 날짜 기록이 이미 있으면 덮어쓰므로 하루에 두 번 돌려도 기록이 늘지 않습니다.

## 배포

- GitHub Pages: `Settings → Pages → Source: Deploy from a branch → Branch: gh-pages, 폴더: / (root)`
  - Pages API(`POST /repos/.../pages`)는 현재 GitHub 앱 권한에서 403이라, `gh-pages` 브랜치를 처음 push할 때 GitHub가 자동으로 켭니다.
- 주소: `https://dhtmdgur02-cell.github.io/homepick-deals/`
- 상품 이미지는 쿠팡 썸네일 CDN을 직접 불러옵니다(`referrerpolicy="no-referrer"`).

## 표기 원칙

- 가격은 기준 시각의 쿠팡 판매가이며, 쿠폰·카드·와우할인에 따라 결제 금액이 달라질 수 있음을 화면에 적습니다.
- 쿠팡 파트너스 대가성 문구를 상단과 하단 두 곳에 표시합니다.
- 개인 구매 이력·배송지·이름 등 개인 정보는 사이트에 넣지 않습니다.
