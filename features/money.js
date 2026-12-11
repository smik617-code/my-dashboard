(function (G) {
  const DASH = G.DASH;
  const num = v => Math.max(0, Math.round(Number(v) || 0));
  const monthNow = () => DASH.kst().ymd.slice(0, 7);

  const CARD_COLORS = ["#007AFF", "#5856D6", "#32ADE6", "#FF2D55", "#AF52DE", "#FF9500", "#30B0A0", "#5E5CE6"];
  const cardGlyph = `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h4"/></svg>`;
  const wonComma = n => Math.round(Number(n) || 0).toLocaleString("ko-KR") + "원";
  const goalShort = n => {
    n = Math.round(Number(n) || 0);
    if (n >= 10000 && n % 10000 === 0) return (n / 10000).toLocaleString("ko-KR") + "만";
    if (n >= 10000) return Math.floor(n / 10000).toLocaleString("ko-KR") + "만";
    return n.toLocaleString("ko-KR");
  };
  const safeColor = (value, index) => /^#[0-9A-Fa-f]{6}$/.test(value || "") ? value : CARD_COLORS[index % CARD_COLORS.length];
  const cardLabel = name => String(name || "").replace(/^\(예시\)\s*/, "");
  const benefitOf = c => {
    if (num(c.benefitAmt)) return num(c.benefitAmt);
    const rate = Number(c.benefitRate) || 0;
    return rate && c.goal ? Math.round(c.goal * rate / 100) : 0;
  };

  const cards = {
    id: "cards",
    label: "카드 실적",
    ui: { month: "", filter: "all", modal: "", editId: "", draft: null },
    defaults() {
      const month = monthNow();
      return {
        cards: [
          { id: "c1", name: "(예시) 생활비 카드", goal: 300000, benefitAmt: 12250, benefitRate: 0, benefitMemo: "렌탈·관리비 1.3만↓", color: "#007AFF", example: true },
          { id: "c2", name: "(예시) 교통 카드", goal: 1000000, benefitAmt: 10375, benefitRate: 0, benefitMemo: "생활요금 10% · 마트 5%", color: "#5856D6", example: true }
        ],
        cardLogs: [
          { id: "l1", cardId: "c1", month, amount: 284875, memo: "(예시) 생활비", example: true },
          { id: "l2", cardId: "c2", month, amount: 207500, memo: "(예시) 교통", example: true }
        ]
      };
    },
    normalize(state) {
      if (!Array.isArray(state.cards)) state.cards = this.defaults().cards;
      state.cards = state.cards.filter(x => x && x.name).map((x, i) => ({
        id: String(x.id || DASH.uid()),
        name: String(x.name).trim().slice(0, 40),
        goal: num(x.goal),
        benefitAmt: num(x.benefitAmt),
        benefitRate: Math.min(100, Math.max(0, Number(x.benefitRate) || 0)),
        benefitMemo: String(x.benefitMemo || "").trim().slice(0, 40),
        color: safeColor(x.color, i),
        example: !!x.example
      }));
      if (!Array.isArray(state.cardLogs)) state.cardLogs = [];
      const ids = new Set(state.cards.map(c => c.id));
      state.cardLogs = state.cardLogs.filter(x => x && ids.has(x.cardId)).map(x => ({
        id: String(x.id || DASH.uid()),
        cardId: x.cardId,
        month: /^\d{4}-\d{2}$/.test(x.month) ? x.month : monthNow(),
        amount: num(x.amount),
        memo: String(x.memo || "").trim().slice(0, 40),
        example: !!x.example
      }));
    },
    spent(S, cardId, month) {
      return (S.cardLogs || []).filter(l => l.cardId === cardId && l.month === month).reduce((a, l) => a + l.amount, 0);
    },
    render(api) {
      const S = api.S;
      if (!this.ui.month) this.ui.month = monthNow();
      const month = this.ui.month;
      const [y, m] = month.split("-");
      const owner = (G.DASHBOARD_CONFIG && G.DASHBOARD_CONFIG.owner) || "승미";
      const list = S.cards || [];
      const logs = (S.cardLogs || []).filter(l => l.month === month);
      const total = logs.reduce((a, l) => a + l.amount, 0);
      const benefit = list.reduce((a, c) => a + benefitOf(c), 0);
      const leftN = list.filter(c => c.goal && this.spent(S, c.id, month) < c.goal).length;
      const benefitLine = list.map(c => `${DASH.esc(cardLabel(c.name))} ${wonComma(benefitOf(c))}`).join(" · ");
      const remainLine = list.map(c => {
        const remain = Math.max(0, c.goal - this.spent(S, c.id, month));
        return `${DASH.esc(cardLabel(c.name))}까지 ${wonComma(remain)}`;
      }).join(" · ");
      const shown = this.ui.filter === "all" || this.ui.filter === "log" ? list : list.filter(c => c.id === this.ui.filter);
      const tile = (c, i) => {
        const spent = this.spent(S, c.id, month);
        const pct = c.goal ? Math.round(spent / c.goal * 100) : 0;
        const width = Math.max(0, Math.min(100, pct));
        const remain = Math.max(0, c.goal - spent);
        const color = safeColor(c.color, i);
        return `<article class="perf-tile">
          <div class="perf-visual" style="background:linear-gradient(160deg, ${color} 0%, color-mix(in srgb, ${color} 62%, #000) 100%)">
            ${c.example ? `<span class="pill-tag perf-ex">예시</span>` : ""}
            <button type="button" class="perf-edit" data-act="fx" data-mod="cards" data-op="editopen" data-id="${c.id}" aria-label="카드 편집">편집</button>
            ${cardGlyph}
          </div>
          <div class="perf-body">
            <div class="perf-name-row"><span class="perf-name"><i class="perf-dot" style="background:${color}"></i>${DASH.esc(cardLabel(c.name))}</span><span class="perf-pct">${pct}%</span></div>
            <p class="perf-amt">${wonComma(spent)} <small>/ ${goalShort(c.goal)}</small></p>
            <div class="perf-gauge" aria-hidden="true"><i style="width:${width}%;background:${color}"></i></div>
            <div class="perf-foot"><span>${wonComma(remain)} 남음</span><span>혜택 ${wonComma(benefitOf(c))}</span></div>
            <p class="perf-memo">${DASH.esc(c.benefitMemo || "혜택 메모 없음")}</p>
          </div>
        </article>`;
      };
      const filters = `<div class="perf-filters" role="tablist">
        <button type="button" class="perf-pill${this.ui.filter === "all" ? " on" : ""}" data-act="fx" data-mod="cards" data-op="filter" data-val="all">한눈에</button>
        ${list.map((c, i) => `<button type="button" class="perf-pill${this.ui.filter === c.id ? " on" : ""}" data-act="fx" data-mod="cards" data-op="filter" data-val="${c.id}"><i class="perf-dot" style="background:${safeColor(c.color, i)}"></i>${DASH.esc(cardLabel(c.name))}</button>`).join("")}
        <button type="button" class="perf-pill${this.ui.filter === "log" ? " on" : ""}" data-act="fx" data-mod="cards" data-op="filter" data-val="log">기록 (${logs.length})</button>
      </div>`;
      const grid = `<div class="perf-grid">${shown.map((c, i) => tile(c, list.indexOf(c))).join("") || `<p class="sub">카드를 추가해 보세요.</p>`}</div>`;
      const logList = `<section class="card"><ul class="list">${logs.map(l => {
        const card = list.find(c => c.id === l.cardId);
        return `<li><span class="t">${DASH.esc(card ? cardLabel(card.name) : "카드")} · ${DASH.esc(l.memo || "기록")} ${DASH.ex(l)}</span><b class="due">${wonComma(l.amount)}</b><button class="x" type="button" data-act="fx" data-mod="cards" data-op="dellog" data-id="${l.id}">✕</button></li>`;
      }).join("") || `<li class="sub">이 달의 기록이 없어요.</li>`}</ul></section>`;
      const draft = this.ui.draft || {};
      const editing = this.ui.editId ? list.find(c => c.id === this.ui.editId) : null;
      const colorVal = safeColor(draft.color || (editing && editing.color), 0);
      const modal = this.ui.modal === "log" ? `<div class="modal-back"><form class="card modal" data-form="fx" data-mod="cards" data-op="addlog">
          <div class="card-h"><h2>기록 추가</h2><button type="button" class="btn ghost sm" data-act="fx" data-mod="cards" data-op="closemodal">닫기</button></div>
          <div class="stack">
            <select class="inp" name="cardId" aria-label="카드" required>${list.map(c => `<option value="${c.id}">${DASH.esc(cardLabel(c.name))}</option>`).join("")}</select>
            <input class="inp" type="number" name="amount" min="0" step="1" placeholder="사용 금액" required>
            <input class="inp" name="memo" maxlength="40" placeholder="메모">
            <button class="btn" type="submit">저장</button>
          </div>
        </form></div>` : this.ui.modal === "card" ? `<div class="modal-back"><form class="card modal" data-form="fx" data-mod="cards" data-op="${editing ? "editcard" : "addcard"}" data-id="${editing ? editing.id : ""}">
          <div class="card-h"><h2>${editing ? "카드 편집" : "카드 추가"}</h2><button type="button" class="btn ghost sm" data-act="fx" data-mod="cards" data-op="closemodal">닫기</button></div>
          <div class="stack">
            <input class="inp" name="name" maxlength="40" placeholder="카드명" required value="${DASH.esc(draft.name != null ? draft.name : (editing ? editing.name : ""))}">
            <input class="inp" type="number" name="goal" min="0" step="1000" placeholder="월 실적 목표액" required value="${draft.goal != null ? draft.goal : (editing ? editing.goal : "")}">
            <input class="inp" type="number" name="benefitRate" min="0" max="100" step="0.1" placeholder="예상 혜택률 %" value="${draft.benefitRate != null ? draft.benefitRate : (editing ? editing.benefitRate || "" : "")}">
            <input class="inp" type="number" name="benefitAmt" min="0" step="1" placeholder="혜택 금액 (원)" value="${draft.benefitAmt != null ? draft.benefitAmt : (editing ? editing.benefitAmt : "")}">
            <input class="inp" name="benefitMemo" maxlength="40" placeholder="혜택 메모" value="${DASH.esc(draft.benefitMemo != null ? draft.benefitMemo : (editing ? editing.benefitMemo || "" : ""))}">
            <div class="color-row">
              ${CARD_COLORS.map(c => `<button type="button" class="swatch${c.toLowerCase() === String(colorVal).toLowerCase() ? " on" : ""}" style="background:${c}" data-act="fx" data-mod="cards" data-op="swatch" data-val="${c}" aria-label="${c}"></button>`).join("")}
              <input class="color-input" type="color" name="color" value="${colorVal}" aria-label="카드 포인트 컬러">
            </div>
            <button class="btn" type="submit">저장</button>
            ${editing ? `<button type="button" class="btn ghost" data-act="fx" data-mod="cards" data-op="delcard" data-id="${editing.id}">카드 삭제</button>` : ""}
          </div>
        </form></div>` : "";
      return `<div class="stack perf-page">
        <section class="card perf-head">
          <div class="perf-head-row">
            <div class="perf-brand">
              <span class="perf-orb" aria-hidden="true">${cardGlyph}</span>
              <div class="month-nav">
                <button type="button" class="btn ghost sm" data-act="fx" data-mod="cards" data-op="prev" aria-label="이전 달">‹</button>
                <strong>${y}.${m}</strong>
                <button type="button" class="btn ghost sm" data-act="fx" data-mod="cards" data-op="next" aria-label="다음 달">›</button>
              </div>
              <h2>${DASH.esc(owner)}의 카드실적</h2>
            </div>
            <div class="perf-head-actions">
              <button type="button" class="btn sm" data-act="fx" data-mod="cards" data-op="openlog">+ 기록</button>
              <button type="button" class="btn ghost sm" data-act="fx" data-mod="cards" data-op="opencard">+ 카드</button>
            </div>
          </div>
        </section>
        <section class="card perf-sum">
          <div class="perf-sum-row">
            <div class="perf-emblem" aria-hidden="true">${cardGlyph}</div>
            <div class="perf-metrics">
              <div><span>이번 달 사용</span><b>${wonComma(total)}</b></div>
              <div><span>예상 혜택</span><b class="benefit-pill">${wonComma(benefit)}</b></div>
              <div><span>남은 미션</span><b>${leftN}개</b></div>
            </div>
          </div>
          <p class="perf-benefit-line">${benefitLine || "카드별 예상 혜택이 여기에 모여요."}</p>
        </section>
        ${filters}
        <section class="card perf-banner">
          <span class="perf-banner-ic" aria-hidden="true">${cardGlyph}</span>
          <p>${remainLine || "목표까지 남은 금액이 여기에 모여요."}</p>
        </section>
        ${this.ui.filter === "log" ? logList : grid}
        ${modal}
      </div>`;
    },
    readCard(v, fallbackColor) {
      const goal = num(v.goal);
      const rate = Math.min(100, Math.max(0, Number(v.benefitRate) || 0));
      let benefitAmt = num(v.benefitAmt);
      if (!benefitAmt && rate && goal) benefitAmt = Math.round(goal * rate / 100);
      const color = safeColor(v.color || fallbackColor, 0);
      return {
        name: (v.name || "").trim().slice(0, 40),
        goal,
        benefitAmt,
        benefitRate: rate,
        benefitMemo: (v.benefitMemo || "").trim().slice(0, 40),
        color
      };
    },
    handle(kind, el, api, v) {
      const S = api.S;
      const op = el.dataset.op;
      if (op === "prev") this.ui.month = DASH.shiftMonth(this.ui.month || monthNow(), -1);
      else if (op === "next") this.ui.month = DASH.shiftMonth(this.ui.month || monthNow(), 1);
      else if (op === "filter") this.ui.filter = el.dataset.val || "all";
      else if (op === "openlog") { this.ui.modal = "log"; this.ui.draft = null; }
      else if (op === "opencard") { this.ui.modal = "card"; this.ui.editId = ""; this.ui.draft = { color: "#007AFF" }; }
      else if (op === "editopen") {
        const c = (S.cards || []).find(x => x.id === el.dataset.id);
        if (!c) return false;
        this.ui.modal = "card";
        this.ui.editId = c.id;
        this.ui.draft = { name: c.name, goal: c.goal, benefitAmt: c.benefitAmt, benefitRate: c.benefitRate || "", benefitMemo: c.benefitMemo || "", color: c.color };
      }
      else if (op === "closemodal") { this.ui.modal = ""; this.ui.editId = ""; this.ui.draft = null; }
      else if (op === "swatch") {
        const form = el.closest("form");
        const draft = form ? Object.fromEntries(new FormData(form)) : {};
        draft.color = el.dataset.val;
        this.ui.draft = draft;
        this.ui.modal = "card";
      }
      else if (op === "delcard") {
        const id = el.dataset.id || this.ui.editId;
        S.cards = S.cards.filter(c => c.id !== id);
        S.cardLogs = S.cardLogs.filter(l => l.cardId !== id);
        if (this.ui.filter === id) this.ui.filter = "all";
        this.ui.modal = ""; this.ui.editId = ""; this.ui.draft = null;
      }
      else if (op === "dellog") S.cardLogs = S.cardLogs.filter(l => l.id !== el.dataset.id);
      else if (op === "addcard" && v) {
        const row = this.readCard(v, "#007AFF");
        if (!row.name) return false;
        S.cards.push(Object.assign({ id: DASH.uid(), example: false }, row));
        this.ui.modal = ""; this.ui.draft = null;
      }
      else if (op === "editcard" && v) {
        const c = S.cards.find(x => x.id === el.dataset.id);
        if (!c) return false;
        Object.assign(c, this.readCard(v, c.color), { example: false });
        this.ui.modal = ""; this.ui.editId = ""; this.ui.draft = null;
      }
      else if (op === "addlog" && v) {
        if (!v.cardId || !S.cards.some(c => c.id === v.cardId)) return false;
        S.cardLogs.push({ id: DASH.uid(), cardId: v.cardId, month: this.ui.month || monthNow(), amount: num(v.amount), memo: (v.memo || "").trim().slice(0, 40), example: false });
        this.ui.modal = "";
        this.ui.filter = "log";
      }
      else return false;
      return true;
    }
  };

  const nospend = {
    id: "nospend",
    label: "무지출 가계부",
    ui: { month: "", day: "" },
    defaults() {
      const today = DASH.kst().ymd;
      const month = today.slice(0, 7);
      const a = month + "-02";
      const b = month + "-03";
      const book = {};
      book[a] = { zero: true, items: [] };
      book[b] = { zero: false, items: [{ id: "n1", name: "(예시) 커피", amount: 4500, example: true }] };
      if (a !== today && b !== today) book[today] = book[today] || { zero: false, items: [] };
      return { nospend: book };
    },
    normalize(state) {
      const src = state.nospend && typeof state.nospend === "object" && !Array.isArray(state.nospend) ? state.nospend : {};
      const out = {};
      Object.keys(src).forEach(ymd => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return;
        const day = src[ymd] || {};
        const items = Array.isArray(day.items) ? day.items.filter(x => x && x.name).map(x => ({
          id: String(x.id || DASH.uid()),
          name: String(x.name).trim().slice(0, 40),
          amount: num(x.amount),
          example: !!x.example
        })) : [];
        out[ymd] = { zero: !!day.zero && items.reduce((a, i) => a + i.amount, 0) === 0, items };
      });
      state.nospend = out;
    },
    daySum(day) { return (day && day.items || []).reduce((a, i) => a + i.amount, 0); },
    isZero(day) { return !!day && (day.zero || (day.items && day.items.length > 0 && this.daySum(day) === 0)); },
    render(api) {
      const S = api.S;
      const today = DASH.kst().ymd;
      if (!this.ui.month) this.ui.month = today.slice(0, 7);
      if (!this.ui.day) this.ui.day = today;
      const month = this.ui.month;
      const [y, m] = month.split("-").map(Number);
      const days = Object.keys(S.nospend || {}).filter(k => k.startsWith(month));
      const zeroN = days.filter(k => this.isZero(S.nospend[k])).length;
      const spent = days.reduce((a, k) => a + this.daySum(S.nospend[k]), 0);
      const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const avg = dim ? Math.round(spent / dim) : 0;
      const week = ["일", "월", "화", "수", "목", "금", "토"].map((w, i) => `<span class="cal-wh${i === 0 ? " sun" : i === 6 ? " sat" : ""}">${w}</span>`).join("");
      const cells = DASH.monthCells(month).map(c => {
        const day = (S.nospend || {})[c.ymd];
        const sum = this.daySum(day);
        const zero = c.inMonth && this.isZero(day);
        const cls = ["cal-day", c.inMonth ? "" : "out", c.ymd === today ? "today" : "", c.ymd === this.ui.day ? "sel" : "", zero ? "zero" : ""].filter(Boolean).join(" ");
        return `<button type="button" class="${cls}" data-act="fx" data-mod="nospend" data-op="day" data-ymd="${c.ymd}"><span class="cal-n">${c.date}</span>${c.inMonth && sum ? `<span class="cal-hol">${Math.round(sum / 1000)}천</span>` : ""}${zero ? `<span class="cal-hol">무지출</span>` : ""}</button>`;
      }).join("");
      const cur = (S.nospend || {})[this.ui.day] || { zero: false, items: [] };
      const items = cur.items || [];
      return `<div class="stack"><section class="card">
        <div class="card-h"><h2>무지출 가계부</h2></div>
        <div class="month-nav">
          <button type="button" class="btn ghost sm" data-act="fx" data-mod="nospend" data-op="prev">이전</button>
          <strong>${y}년 ${m}월</strong>
          <button type="button" class="btn ghost sm" data-act="fx" data-mod="nospend" data-op="next">다음</button>
        </div>
        <div class="pay-totals">
          <div><span>무지출</span><b>${zeroN}일</b></div>
          <div><span>총 지출</span><b>${DASH.wonKo(spent)}</b></div>
          <div><span>일평균</span><b>${DASH.wonKo(avg)}</b></div>
        </div>
        <div class="cal-week">${week}</div>
        <div class="cal-grid">${cells}</div>
        <div class="cal-memo">
          <div class="card-h"><strong>${this.ui.day.replace(/-/g, ".")}</strong>
            <button type="button" class="btn ghost sm" data-act="fx" data-mod="nospend" data-op="zero" data-ymd="${this.ui.day}" aria-pressed="${cur.zero ? "true" : "false"}">${cur.zero ? "무지출 해제" : "무지출 체크"}</button>
          </div>
          <p class="sub">이 날 ${DASH.wonKo(this.daySum(cur))}${this.isZero(cur) ? " · 무지출" : ""}</p>
          <ul class="list">${items.map(i => `<li><span class="t">${DASH.esc(i.name)} ${DASH.ex(i)}</span><b class="due">${DASH.wonKo(i.amount)}</b><button class="x" type="button" data-act="fx" data-mod="nospend" data-op="del" data-id="${i.id}" data-ymd="${this.ui.day}">✕</button></li>`).join("") || '<li class="sub">지출 내역이 없어요.</li>'}</ul>
          <form class="row-add" data-form="fx" data-mod="nospend" data-op="add" data-ymd="${this.ui.day}">
            <input class="inp grow" name="name" maxlength="40" placeholder="항목 (예: 점심)" required>
            <input class="inp pay-num" type="number" name="amount" min="0" step="100" placeholder="금액" required>
            <button class="btn" type="submit">추가</button>
          </form>
        </div>
      </section></div>`;
    },
    handle(kind, el, api, v) {
      const S = api.S;
      const op = el.dataset.op;
      const ensure = ymd => { if (!S.nospend[ymd]) S.nospend[ymd] = { zero: false, items: [] }; return S.nospend[ymd]; };
      if (op === "prev" || op === "next") {
        this.ui.month = DASH.shiftMonth(this.ui.month || monthNow(), op === "prev" ? -1 : 1);
        this.ui.day = this.ui.month + "-01";
      } else if (op === "day") {
        this.ui.day = el.dataset.ymd;
        this.ui.month = this.ui.day.slice(0, 7);
      } else if (op === "zero") {
        const day = ensure(el.dataset.ymd);
        day.zero = !day.zero;
        if (day.zero) day.items = day.items.filter(i => i.amount === 0);
      } else if (op === "del") {
        const day = S.nospend[el.dataset.ymd];
        if (day) day.items = day.items.filter(i => i.id !== el.dataset.id);
      } else if (op === "add" && v) {
        const name = (v.name || "").trim().slice(0, 40);
        if (!name) return false;
        const day = ensure(el.dataset.ymd || this.ui.day);
        day.items.push({ id: DASH.uid(), name, amount: num(v.amount), example: false });
        if (num(v.amount) > 0) day.zero = false;
      } else return false;
      return true;
    }
  };

  const CATS = [["all", "전체"], ["ott", "OTT·콘텐츠"], ["ai", "AI·앱"], ["life", "통신·생활"], ["member", "멤버십"]];
  const catName = id => (CATS.find(c => c[0] === id) || ["", "기타"])[1];
  const subs = {
    id: "subs",
    label: "구독·고정비",
    ui: { cat: "all" },
    defaults() {
      const today = DASH.kst().ymd;
      return {
        subs: [
          { id: "b1", name: "(예시) 영상 구독", cat: "ott", monthly: 13500, billDay: 12, endDate: DASH.addDays(today, 5), example: true },
          { id: "b2", name: "(예시) 메모 앱", cat: "ai", monthly: 9900, billDay: 21, endDate: DASH.addDays(today, 18), example: true },
          { id: "b3", name: "(예시) 통신 요금", cat: "life", monthly: 45000, billDay: 25, endDate: DASH.addDays(today, 70), example: true }
        ]
      };
    },
    normalize(state) {
      if (!Array.isArray(state.subs)) state.subs = this.defaults().subs;
      state.subs = state.subs.filter(x => x && x.name).map(x => ({
        id: String(x.id || DASH.uid()),
        name: String(x.name).trim().slice(0, 40),
        cat: CATS.some(c => c[0] === x.cat) ? x.cat : "life",
        monthly: num(x.monthly),
        billDay: Math.min(28, Math.max(1, Math.round(Number(x.billDay) || 1))),
        endDate: /^\d{4}-\d{2}-\d{2}$/.test(x.endDate || "") ? x.endDate : "",
        example: !!x.example
      }));
    },
    nextBill(day) {
      const today = DASH.kst().ymd;
      const [y, m, d] = today.split("-").map(Number);
      let ymd = DASH.ymdUTC(y, m, day);
      if (ymd < today) ymd = DASH.addMonths(ymd, 1);
      return ymd;
    },
    render(api) {
      const S = api.S;
      const rows = (S.subs || []).filter(s => this.ui.cat === "all" || s.cat === this.ui.cat);
      const monthSum = (S.subs || []).reduce((a, s) => a + s.monthly, 0);
      const upcoming = (S.subs || []).map(s => ({ s, ymd: s.endDate || this.nextBill(s.billDay) })).sort((a, b) => a.ymd.localeCompare(b.ymd))[0];
      return `<div class="stack"><section class="card">
        <div class="card-h"><h2>구독·고정비</h2><div class="card-actions"><button type="button" class="btn ghost sm" data-act="ics">캘린더 파일</button>${api.editBtn("subs")}</div></div>
        <div class="pay-totals">
          <div><span>월 고정비</span><b>${DASH.wonKo(monthSum)}</b></div>
          <div><span>연간 환산</span><b>${DASH.wonKo(monthSum * 12)}</b></div>
          <div><span>다음 일정</span><b>${upcoming ? DASH.dday(upcoming.ymd) : "—"}</b></div>
        </div>
        ${DASH.segment("subs", "cat", this.ui.cat, CATS)}
        <ul class="list">${rows.map(s => `<li class="pay-row">
          <div class="pay-main">
            <div class="t">${DASH.esc(s.name)} ${DASH.ex(s)} <span class="pill-tag">${DASH.esc(catName(s.cat))}</span></div>
            ${api.isEdit("subs") ? `<form class="row-add" data-form="fx" data-mod="subs" data-op="edit" data-id="${s.id}">
              <input class="inp grow" name="name" value="${DASH.esc(s.name)}" required>
              <select class="inp" name="cat">${CATS.filter(c => c[0] !== "all").map(c => `<option value="${c[0]}"${c[0] === s.cat ? " selected" : ""}>${c[1]}</option>`).join("")}</select>
              <input class="inp pay-num" type="number" name="monthly" min="0" step="100" value="${s.monthly}">
              <input class="inp pay-num" type="number" name="billDay" min="1" max="28" value="${s.billDay}">
              <input class="inp" type="date" name="endDate" value="${s.endDate || ""}">
              <button class="btn" type="submit">저장</button>
            </form>` : `<p class="sub">매월 ${s.billDay}일 · ${DASH.wonKo(s.monthly)}${s.endDate ? ` · 종료 ${s.endDate.replace(/-/g, ".")} ${DASH.flag(s.endDate)}` : ""}</p>`}
          </div>
          <button class="x" type="button" data-act="fx" data-mod="subs" data-op="del" data-id="${s.id}">✕</button>
        </li>`).join("") || '<li class="sub">이 분류에 항목이 없어요.</li>'}</ul>
        <form class="row-add" data-form="fx" data-mod="subs" data-op="add">
          <input class="inp grow" name="name" maxlength="40" placeholder="이름 (예: 음악)" required>
          <select class="inp" name="cat" aria-label="분류">${CATS.filter(c => c[0] !== "all").map(c => `<option value="${c[0]}">${c[1]}</option>`).join("")}</select>
          <input class="inp pay-num" type="number" name="monthly" min="0" step="100" placeholder="월 금액" required>
          <input class="inp pay-num" type="number" name="billDay" min="1" max="28" placeholder="결제일" required>
          <input class="inp" type="date" name="endDate" aria-label="종료일">
          <button class="btn" type="submit">추가</button>
        </form>
        <p class="sub pay-note">종료·해지 예정은 7일 이내 빨강, 30일 이내 주황이에요. 캘린더 파일에 결제일과 종료일이 들어가요.</p>
      </section></div>`;
    },
    handle(kind, el, api, v) {
      const S = api.S;
      const op = el.dataset.op;
      const read = src => ({
        name: (src.name || "").trim().slice(0, 40),
        cat: CATS.some(c => c[0] === src.cat) ? src.cat : "life",
        monthly: num(src.monthly),
        billDay: Math.min(28, Math.max(1, Math.round(Number(src.billDay) || 1))),
        endDate: /^\d{4}-\d{2}-\d{2}$/.test(src.endDate || "") ? src.endDate : ""
      });
      if (op === "cat") this.ui.cat = el.dataset.val || "all";
      else if (op === "del") S.subs = S.subs.filter(s => s.id !== el.dataset.id);
      else if (op === "add" && v) {
        const row = read(v);
        if (!row.name) return false;
        S.subs.push(Object.assign({ id: DASH.uid(), example: false }, row));
      } else if (op === "edit" && v) {
        const s = S.subs.find(x => x.id === el.dataset.id);
        if (!s) return false;
        Object.assign(s, read(v), { example: false });
      } else return false;
      return true;
    }
  };

  G.DASH_ICS.push(S => {
    const out = [];
    (S.subs || []).forEach(item => {
      if (item.endDate) out.push(DASH.icsEvent("sub-end-" + item.id, "종료 · " + item.name, catName(item.cat), item.endDate));
      if (item.billDay) {
        const today = DASH.kst().ymd;
        let ymd = DASH.ymdUTC(+today.slice(0, 4), +today.slice(5, 7), item.billDay);
        if (ymd < today) ymd = DASH.addMonths(ymd, 1);
        out.push(DASH.icsEvent("sub-bill-" + item.id + "-" + ymd, "결제 · " + item.name, DASH.wonKo(item.monthly), ymd));
      }
    });
    return out;
  });

  const impulse = {
    id: "impulse",
    label: "충동구매 방지",
    ui: { tab: "hold" },
    defaults() {
      const now = Date.now();
      return {
        impulses: [
          { id: "i1", name: "(예시) 겨울 코트", price: 189000, memo: "(예시) 세일 중", link: "", status: "hold", createdAt: new Date(now - 2 * 3600 * 1000).toISOString(), example: true },
          { id: "i2", name: "(예시) 향수", price: 72000, memo: "", link: "", status: "skip", createdAt: new Date(now - 5 * 86400000).toISOString(), example: true },
          { id: "i3", name: "(예시) 텀블러", price: 28000, memo: "", link: "", status: "bought", createdAt: new Date(now - 8 * 86400000).toISOString(), example: true }
        ]
      };
    },
    normalize(state) {
      if (!Array.isArray(state.impulses)) state.impulses = this.defaults().impulses;
      state.impulses = state.impulses.filter(x => x && x.name).map(x => ({
        id: String(x.id || DASH.uid()),
        name: String(x.name).trim().slice(0, 40),
        price: num(x.price),
        memo: String(x.memo || "").trim().slice(0, 80),
        link: /^https?:\/\//.test(x.link || "") ? String(x.link).slice(0, 200) : "",
        status: x.status === "skip" || x.status === "bought" ? x.status : "hold",
        createdAt: x.createdAt || new Date().toISOString(),
        example: !!x.example
      }));
    },
    left(item) {
      const end = new Date(item.createdAt).getTime() + 72 * 3600 * 1000;
      const ms = end - Date.now();
      if (!Number.isFinite(ms) || ms <= 0) return "보류 끝";
      const h = Math.floor(ms / 3600000);
      const m = Math.floor((ms % 3600000) / 60000);
      return h + "시간 " + String(m).padStart(2, "0") + "분";
    },
    render(api) {
      const S = api.S;
      const all = S.impulses || [];
      const sum = st => all.filter(i => i.status === st).reduce((a, i) => a + i.price, 0);
      const hold = sum("hold"), skip = sum("skip"), bought = sum("bought");
      const risk = (hold + skip) ? Math.round(hold / (hold + skip) * 100) : (hold ? 100 : 0);
      const rows = all.filter(i => i.status === this.ui.tab);
      return `<div class="stack">
        <div class="grid">
          <section class="card"><div class="card-h"><h2>안 사고 지킨 돈</h2></div><div class="big good">${DASH.wonKo(skip)}</div><p class="sub">참은 금액</p></section>
          <section class="card"><div class="card-h"><h2>다 사면 나가는 돈</h2></div><div class="big bad">${DASH.wonKo(hold)}</div><p class="sub">고민 중 ${DASH.wonKo(hold)} · 결국 산 것 ${DASH.wonKo(bought)}</p></section>
        </div>
        <section class="card">
          <div class="card-h"><h2>충동구매 위험도</h2><span class="pill-tag">${risk}%</span></div>
          <div class="bar"><i class="${risk >= 60 ? "bad" : ""}" style="width:${risk}%"></i></div>
          <p class="sub">고민 중인 금액이 클수록 위험도가 올라가요. 참으면 내려가요.</p>
          ${DASH.segment("impulse", "tab", this.ui.tab, [["hold", "고민 중 (" + all.filter(i => i.status === "hold").length + ")"], ["skip", "참음 (" + all.filter(i => i.status === "skip").length + ")"], ["bought", "결국 삼 (" + all.filter(i => i.status === "bought").length + ")"]])}
          <ul class="list">${rows.map(i => `<li class="pay-row"><div class="pay-main">
            <div class="t">${DASH.esc(i.name)} ${DASH.ex(i)}</div>
            <p class="sub">${DASH.wonKo(i.price)}${i.memo ? " · " + DASH.esc(i.memo) : ""}${i.link ? ` · <a href="${DASH.esc(i.link)}" target="_blank" rel="noopener noreferrer">링크</a>` : ""}</p>
            ${i.status === "hold" ? `<p class="sub">72시간 보류 · ${this.left(i)}</p>
              <div class="move-actions">
                <button type="button" class="btn ghost sm" data-act="fx" data-mod="impulse" data-op="status" data-val="skip" data-id="${i.id}">참음</button>
                <button type="button" class="btn ghost sm" data-act="fx" data-mod="impulse" data-op="status" data-val="bought" data-id="${i.id}">결국 삼</button>
                <button type="button" class="btn ghost sm" data-act="fx" data-mod="impulse" data-op="del" data-id="${i.id}">삭제</button>
              </div>` : `<div class="move-actions"><button type="button" class="btn ghost sm" data-act="fx" data-mod="impulse" data-op="status" data-val="hold" data-id="${i.id}">다시 고민</button><button type="button" class="btn ghost sm" data-act="fx" data-mod="impulse" data-op="del" data-id="${i.id}">삭제</button></div>`}
          </div></li>`).join("") || '<li class="sub">이 목록이 비어 있어요.</li>'}</ul>
          <form class="row-add" data-form="fx" data-mod="impulse" data-op="add">
            <input class="inp grow" name="name" maxlength="40" placeholder="물건 이름" required>
            <input class="inp pay-num" type="number" name="price" min="0" step="1000" placeholder="가격" required>
            <input class="inp grow" name="memo" maxlength="80" placeholder="메모">
            <input class="inp grow" name="link" placeholder="https:// 링크 (선택)">
            <button class="btn" type="submit">+ 살까 말까 고민 등록</button>
          </form>
        </section>
      </div>`;
    },
    handle(kind, el, api, v) {
      const S = api.S;
      const op = el.dataset.op;
      if (op === "tab") this.ui.tab = el.dataset.val || "hold";
      else if (op === "status") {
        const item = S.impulses.find(i => i.id === el.dataset.id);
        if (item && ["hold", "skip", "bought"].includes(el.dataset.val)) item.status = el.dataset.val;
      } else if (op === "del") S.impulses = S.impulses.filter(i => i.id !== el.dataset.id);
      else if (op === "add" && v) {
        const name = (v.name || "").trim().slice(0, 40);
        if (!name) return false;
        const link = /^https?:\/\//.test(v.link || "") ? String(v.link).slice(0, 200) : "";
        S.impulses.unshift({ id: DASH.uid(), name, price: num(v.price), memo: (v.memo || "").trim().slice(0, 80), link, status: "hold", createdAt: new Date().toISOString(), example: false });
        this.ui.tab = "hold";
      } else return false;
      return true;
    }
  };

  [cards, nospend, subs, impulse].forEach(mod => G.DASH_MODULES.push(mod));
})(window);
