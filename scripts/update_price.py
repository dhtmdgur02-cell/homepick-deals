#!/usr/bin/env python3
"""오늘 확인한 쿠팡 가격을 data/deals.json 의 가격 기록에 반영한다.

사용 예
  python3 scripts/update_price.py --input today.json
  python3 scripts/update_price.py --input today.json --date 2026-11-29
  python3 scripts/update_price.py --input today.json --drop samdasoo-2l-12

today.json 형식 (확인한 상품만 넣으면 된다)
[
  {"id": "codi-lavender-30m-30", "price": 12400},
  {"id": "hatban-210g-24", "price": 26080, "originalPrice": 32890, "reviews": 594302},
  {"id": "new-item-id", "name": "상품명", "category": "생필품", "price": 9900,
   "originalPrice": 12900, "rocket": true, "reviews": 1200,
   "image": "https://...", "url": "https://link.coupang.com/a/..."}
]

- 같은 날짜 기록이 이미 있으면 덮어쓴다(하루에 두 번 돌려도 기록이 늘지 않음).
- 할인율은 originalPrice 가 있을 때만 다시 계산한다.
- --drop 으로 품절·판매종료 상품을 목록에서 뺀다.
"""

import argparse
import json
import os
from datetime import datetime, timedelta, timezone

KST = timezone(timedelta(hours=9))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(ROOT, "data", "deals.json")


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def save(path, data):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", help="오늘 확인한 가격 JSON 파일")
    ap.add_argument("--date", help="기록 날짜 (YYYY-MM-DD, 기본: 오늘)")
    ap.add_argument("--drop", action="append", default=[], help="목록에서 뺄 상품 id")
    args = ap.parse_args()

    now = datetime.now(KST)
    day = args.date or now.strftime("%Y-%m-%d")
    data = load(DATA_PATH)
    items = data.get("items", [])
    by_id = {item["id"]: item for item in items}

    if args.drop:
        items = [item for item in items if item["id"] not in set(args.drop)]
        by_id = {item["id"]: item for item in items}

    observations = []
    if args.input:
        observations = load(args.input)

    down = up = same = new = 0
    for obs in observations:
        item = by_id.get(obs["id"])
        if item is None:
            if not obs.get("name"):
                print("skip (unknown id, no name):", obs["id"])
                continue
            item = {
                "id": obs["id"],
                "name": obs["name"],
                "category": obs.get("category", "생필품"),
                "rocket": bool(obs.get("rocket")),
                "reviews": obs.get("reviews"),
                "image": obs.get("image", ""),
                "url": obs.get("url", ""),
                "history": [],
            }
            items.append(item)
            by_id[item["id"]] = item
            new += 1

        if obs.get("price") is None:
            continue
        price = int(obs["price"])
        history = item.setdefault("history", [])
        previous = [h for h in history if h["date"] != day]
        before = max(previous, key=lambda h: h["date"]) if previous else None

        history[:] = sorted(
            [h for h in previous if h["date"] <= day] + [{"date": day, "price": price}],
            key=lambda h: h["date"],
        )
        item["price"] = price
        if obs.get("originalPrice"):
            item["originalPrice"] = int(obs["originalPrice"])
        if item.get("originalPrice") and item["originalPrice"] > price:
            item["discountRate"] = round((1 - price / item["originalPrice"]) * 100)
        elif item.get("originalPrice"):
            item["discountRate"] = 0
        for key in ("name", "category", "rocket", "reviews", "image", "url"):
            if key in obs and obs[key] not in (None, ""):
                item[key] = obs[key]

        if before is None:
            same += 1
        elif price < before["price"]:
            down += 1
        elif price > before["price"]:
            up += 1
        else:
            same += 1

    data["items"] = items
    data["updatedAt"] = now.isoformat(timespec="seconds")
    save(DATA_PATH, data)

    print(f"updated: {len(observations)} observation(s) -> {DATA_PATH}")
    print(f"  내림 {down} · 오름 {up} · 변동없음/첫기록 {same} · 신규 {new} · 전체 {len(items)}개")
    if args.drop:
        print(f"  제외: {', '.join(args.drop)}")


if __name__ == "__main__":
    main()
