(function () {
  "use strict";

  var state = { category: "전체", sort: "discount", items: [] };

  var grid = document.getElementById("grid");
  var empty = document.getElementById("empty");
  var top3 = document.getElementById("top3");
  var filters = document.getElementById("filters");
  var sortSelect = document.getElementById("sort");
  var statUpdated = document.getElementById("stat-updated");
  var statCount = document.getElementById("stat-count");
  var statBest = document.getElementById("stat-best");

  function won(n) {
    return Number(n).toLocaleString("ko-KR") + "원";
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function discountOf(item) {
    if (typeof item.discountRate === "number") return item.discountRate;
    if (!item.originalPrice || item.originalPrice <= item.price) return 0;
    return Math.round((1 - item.price / item.originalPrice) * 100);
  }

  function historyOf(item) {
    return Array.isArray(item.history) ? item.history.slice().sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    }) : [];
  }

  // 어제(혹은 마지막 기록) 대비 가격 변화 표시
  function changeMarkup(item) {
    var h = historyOf(item);
    if (h.length < 2) {
      return '<span class="tag tag-new">기준가 등록</span>오늘 첫 기록';
    }
    var prev = h[h.length - 2];
    var diff = item.price - prev.price;
    if (diff === 0) {
      return '<span class="tag tag-same">변동 없음</span>지난 기록과 같아요';
    }
    var pct = Math.round((Math.abs(diff) / prev.price) * 100);
    if (diff < 0) {
      return '<span class="tag tag-down">내림</span>' + won(Math.abs(diff)) + " 내려갔어요 (" + pct + "%)";
    }
    return '<span class="tag tag-up">오름</span>' + won(diff) + " 올랐어요 (" + pct + "%)";
  }

  function cardMarkup(item) {
    var off = discountOf(item);
    var hasOrig = item.originalPrice && item.originalPrice > item.price;
    var url = escapeHtml(item.url);
    return [
      '<article class="card">',
      '  <a class="thumb" href="' + url + '" target="_blank" rel="noopener sponsored" aria-label="' + escapeHtml(item.name) + ' 쿠팡에서 보기">',
      '    <img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer">',
      off > 0 ? '    <span class="badge-off">' + off + "% 할인</span>" : "",
      "  </a>",
      '  <div class="body">',
      '    <div class="badges">',
      '      <span class="cat">' + escapeHtml(item.category) + "</span>",
      item.rocket ? '      <span class="rocket">로켓배송</span>' : "",
      "    </div>",
      '    <h2 class="name">' + escapeHtml(item.name) + "</h2>",
      '    <div class="price">',
      hasOrig ? '      <span class="orig">' + won(item.originalPrice) + "</span>" : "",
      '      <span class="now">' + won(item.price) + "</span>",
      "    </div>",
      '    <div class="change">' + changeMarkup(item) + "</div>",
      item.reviews ? '    <div class="reviews">상품평 ' + Number(item.reviews).toLocaleString("ko-KR") + "개</div>" : "",
      '    <a class="cta" href="' + url + '" target="_blank" rel="noopener sponsored">쿠팡에서 최저가 보기</a>',
      "  </div>",
      "</article>"
    ].join("");
  }

  function visibleItems() {
    var list = state.items.filter(function (item) {
      return state.category === "전체" || item.category === state.category;
    });
    var sort = state.sort;
    return list.sort(function (a, b) {
      if (sort === "price-asc") return a.price - b.price;
      if (sort === "price-desc") return b.price - a.price;
      if (sort === "reviews") return (b.reviews || 0) - (a.reviews || 0);
      var d = discountOf(b) - discountOf(a);
      return d !== 0 ? d : a.price - b.price;
    });
  }

  function render() {
    var list = visibleItems();
    grid.innerHTML = list.map(cardMarkup).join("");
    empty.hidden = list.length > 0;
  }

  function renderTop3() {
    var top = state.items.slice().sort(function (a, b) {
      var d = discountOf(b) - discountOf(a);
      return d !== 0 ? d : a.price - b.price;
    }).slice(0, 3);
    if (!top.length) {
      top3.hidden = true;
      return;
    }
    top3.hidden = false;
    top3.innerHTML =
      "<h2>오늘의 할인 TOP 3</h2><ol>" +
      top.map(function (item, i) {
        return [
          "<li>",
          '  <span class="rank">' + (i + 1) + "</span>",
          '  <a class="thumb-link" href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener sponsored">',
          '    <img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer">',
          "  </a>",
          '  <a class="text-link" href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener sponsored">',
          '    <span class="t-name">' + escapeHtml(item.name) + "</span>",
          '    <span class="t-price">' + won(item.originalPrice) + " → " + won(item.price) + "</span>",
          "  </a>",
          '  <span class="t-off">' + discountOf(item) + "%</span>",
          "</li>"
        ].join("");
      }).join("") +
      "</ol>";
  }

  function renderStats(data) {
    var best = state.items.reduce(function (acc, item) {
      var d = discountOf(item);
      return d > acc ? d : acc;
    }, 0);
    var when = data.updatedAt ? new Date(data.updatedAt) : null;
    statUpdated.textContent = when && !isNaN(when)
      ? when.getFullYear() + ". " + (when.getMonth() + 1) + ". " + when.getDate() + ". " +
        String(when.getHours()).padStart(2, "0") + ":" + String(when.getMinutes()).padStart(2, "0")
      : "—";
    statCount.textContent = state.items.length + "개";
    statBest.textContent = best > 0 ? best + "%" : "—";
  }

  filters.addEventListener("click", function (e) {
    var btn = e.target.closest(".chip");
    if (!btn) return;
    state.category = btn.dataset.category || "전체";
    Array.prototype.forEach.call(filters.querySelectorAll(".chip"), function (el) {
      el.classList.toggle("is-active", el === btn);
    });
    render();
  });

  sortSelect.addEventListener("change", function () {
    state.sort = sortSelect.value;
    render();
  });

  fetch("data/deals.json", { cache: "no-store" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      state.items = Array.isArray(data.items) ? data.items : [];
      renderStats(data);
      renderTop3();
      render();
    })
    .catch(function (err) {
      empty.hidden = false;
      empty.textContent = "상품 목록을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.";
      console.error(err);
    });
})();
