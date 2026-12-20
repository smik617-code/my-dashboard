(function(){
  const KEY = "seungmi-dashboard-v1";
  const D = window.DASHBOARD_CONFIG;
  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const uid = () => "x" + Math.random().toString(36).slice(2, 9);
  const OLD_ROUTINE_IDS = new Set(["r1", "r2", "r3", "r4", "r5", "r6", "r7"]);

  const baseNav = (D.navItems && D.navItems.length) ? D.navItems.slice() : [
    { id: "home", icon: "🏠", label: "홈" },
    { id: "routine", icon: "⏰", label: "하루 루틴" },
    { id: "blog", icon: "📝", label: "블로그" },
    { id: "wedding", icon: "💍", label: "결혼 준비" },
    { id: "move", icon: "🏡", label: "입주 일정" },
    { id: "market", icon: "📈", label: "시장 브리핑" }
  ];
  (window.DASH_MODULES || []).forEach(m => {
    if (!m || m.nav === false || !m.id || !m.label) return;
    if (!baseNav.some(i => i.id === m.id)) baseNav.push({ id: m.id, label: m.label, icon: "•" });
  });
  const NAV_ITEMS = baseNav;
  const NAV_GROUPS = [
    { label: "오늘", ids: ["home", "routine"] },
    { label: "재무·소비", ids: ["cards", "nospend", "subs", "impulse"] },
    { label: "생활·케어", ids: ["fridge", "beauty", "pet"] },
    { label: "프로젝트", ids: ["blog", "wedding", "move", "market"] }
  ];
  const MOBILE_TABS = [
    { id: "home", label: "홈" },
    { id: "cards", label: "카드" },
    { id: "fridge", label: "냉장고" },
    { id: "blog", label: "블로그" },
    { id: "menu", label: "전체 메뉴" }
  ];
  const NAV_IDS = NAV_ITEMS.map(i => i.id);
  const navMeta = id => NAV_ITEMS.find(i => i.id === id) || { id, icon: "•", label: id };
  const icon = (name, size = 22) => {
    const paths = {
      home: '<path d="M4 10.75 12 4l8 6.75V20a1 1 0 0 1-1 1h-5.2v-6.1H10.2V21H5a1 1 0 0 1-1-1Z"/>',
      routine: '<circle cx="12" cy="12" r="8"/><path d="M12 8.2V12l2.8 1.8"/>',
      blog: '<path d="M7 3.75h7.1L19.25 9v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.75a1 1 0 0 1 1-1Z"/><path d="M14 3.75V9h5.2"/><path d="M8.6 13h6.8M8.6 16.2h4.6"/>',
      wedding: '<path d="M12 19.2s-6.4-3.9-6.4-7.7a3.5 3.5 0 0 1 6.4-1.9 3.5 3.5 0 0 1 6.4 1.9c0 3.8-6.4 7.7-6.4 7.7Z"/>',
      move: '<path d="M3.8 8.2 12 4.2l8.2 4L12 12.2 3.8 8.2Z"/><path d="M3.8 8.2V16L12 20l8.2-4V8.2"/><path d="M12 12.2V20"/>',
      market: '<path d="M4 19.5V5"/><path d="M4 19.5h16"/><path d="M7.2 15.2 10.6 11l3 2.4 4.2-5.2"/><path d="M14.2 8.2H17.8v3.6"/>',
      cards: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M3.5 10h17"/>',
      nospend: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/>',
      subs: '<path d="M6 7h12v3.5H6zM6 13.5h12V17H6z"/>',
      impulse: '<circle cx="12" cy="12" r="8"/><path d="M10 9.5v5M14 9.5v5"/>',
      fridge: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 10h12M9 6.5v1.5M9 13.5v3"/>',
      beauty: '<path d="M9 3h6v3.5H9zM8 6.5h8l.8 14H7.2z"/>',
      pet: '<circle cx="7.2" cy="8" r="1.7"/><circle cx="12" cy="6.2" r="1.7"/><circle cx="16.8" cy="8" r="1.7"/><path d="M8.2 13.2c.4 2.6 1.8 4.2 3.8 4.2s3.4-1.6 3.8-4.2c-1 .8-2.3 1.2-3.8 1.2s-2.8-.4-3.8-1.2z"/>',
      menu: '<path d="M5 7h14M5 12h14M5 17h14"/>',
      pin: '<path d="M9 4h6"/><path d="M10 4 9.2 9.2 6.4 11.4V13h11.2v-1.6L14.8 9.2 14 4"/><path d="M12 13v7"/>',
      mark: '<circle cx="12" cy="12" r="3.2"/>'
    };
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.mark}</svg>`;
  };
  const PIN_SVG = icon("pin", 15);
  function syncNav(state) {
    const known = new Set(NAV_IDS);
    let pinned = Array.isArray(state.navPinned) ? state.navPinned.filter(id => known.has(id)) : [];
    const seen = new Set();
    pinned = pinned.filter(id => seen.has(id) ? false : (seen.add(id) || true));
    let order = Array.isArray(state.navOrder) ? state.navOrder.filter(id => known.has(id) && !seen.has(id) && (seen.add(id) || true)) : [];
    NAV_IDS.forEach(id => { if (!seen.has(id)) order.push(id); });
    state.navPinned = pinned;
    state.navOrder = order;
    return state;
  }
  function navButton(id, label, on, withPin) {
    const pinned = (S.navPinned || []).includes(id);
    return `<div class="nav-item${on ? " active" : ""}${pinned ? " pinned" : ""}" data-id="${esc(id)}">
      <button type="button" class="nav-go" data-view="${esc(id)}"><span class="ic">${icon(id)}</span><span class="lb">${esc(label || navMeta(id).label)}</span></button>
      ${withPin ? `<button type="button" class="nav-pin" data-id="${esc(id)}" aria-label="${pinned ? "고정 해제" : "메뉴 고정"}" aria-pressed="${pinned ? "true" : "false"}" title="${pinned ? "고정 해제" : "위에 고정"}">${PIN_SVG}</button>` : ""}
    </div>`;
  }
  function renderNav() {
    const box = document.getElementById("nav-list");
    if (!box) return;
    const mobile = window.matchMedia("(max-width:760px)").matches;
    if (mobile) {
      const primary = new Set(["home", "cards", "fridge", "blog"]);
      box.innerHTML = MOBILE_TABS.map(tab => {
        if (tab.id === "menu") {
          const on = !primary.has(view);
          return `<div class="nav-item${on ? " active" : ""}"><button type="button" class="nav-go" data-view="menu"><span class="ic">${icon("menu")}</span><span class="lb">전체 메뉴</span></button></div>`;
        }
        return navButton(tab.id, tab.label, view === tab.id, false);
      }).join("");
    } else {
      box.innerHTML = NAV_GROUPS.map(group => `<div class="nav-group"><div class="nav-label">${esc(group.label)}</div>${group.ids.filter(id => NAV_IDS.includes(id)).map(id => navButton(id, navMeta(id).label, view === id, true)).join("")}</div>`).join("");
    }
    const sheet = document.getElementById("sheet-body");
    if (sheet) {
      sheet.innerHTML = NAV_GROUPS.map(group => `<section class="sheet-sec"><h3>${esc(group.label)}</h3><div class="sheet-grid">${group.ids.filter(id => NAV_IDS.includes(id)).map(id => `<button type="button" class="sheet-item${view === id ? " on" : ""}" data-view="${esc(id)}"><span class="ic">${icon(id, 22)}</span><span>${esc(navMeta(id).label)}</span></button>`).join("")}</div></section>`).join("");
    }
  }
  function setSheet(open) {
    const back = document.getElementById("sheet-back");
    if (!back) return;
    back.hidden = !open;
    document.body.classList.toggle("sheet-open", !!open);
  }
  function togglePin(id) {
    if (!NAV_IDS.includes(id)) return;
    const pinned = S.navPinned.indexOf(id);
    if (pinned >= 0) {
      S.navPinned.splice(pinned, 1);
      S.navOrder.unshift(id);
    } else {
      S.navOrder = S.navOrder.filter(x => x !== id);
      S.navPinned.push(id);
    }
    syncNav(S); save(); renderNav();
  }
  function applyNavDom() {
    const box = document.getElementById("nav-list");
    if (!box) return;
    [...S.navPinned, ...S.navOrder].forEach(id => {
      const el = box.querySelector('.nav-item[data-id="' + CSS.escape(id) + '"]');
      if (el) box.appendChild(el);
    });
  }

  const DEFAULT = () => {
    const base = {
    routineWeekday: clone(D.routineWeekday || []),
    routineWeekend: clone(D.routineWeekend || []),
    routineSplit: true,
    checks: {},
    revenue: clone(D.revenue),
    sponsors: clone(D.sponsors),
    weddingTodo: clone(D.weddingTodo),
    moveTodo: clone(D.moveTodo),
    moveSavePct: 0,
    moveBalancePct: 0,
    wedding: clone(D.wedding),
    moveIn: clone(D.moveIn),
    blogName: D.blogName,
    navOrder: NAV_IDS.slice(),
    navPinned: [],
    calMemos: {},
    weddingPay: [],
    movePay: [],
    campaignLocal: { overrides: {}, added: [], deleted: [] },
    theme: "light"
  };
    (window.DASH_MODULES || []).forEach(mod => { if (mod.defaults) Object.assign(base, mod.defaults()); });
    return base;
  };
  const clampPct = v => Math.min(100, Math.max(0, Math.round(Number(v) || 0)));
  const LEGACY_MOVE = new Set(["h1", "h2", "h3", "h4"]);

  function normalizeCalMemos(src) {
    const out = {};
    if (!src || typeof src !== "object" || Array.isArray(src)) return out;
    Object.keys(src).forEach(ymd => {
      const items = [];
      const push = (id, text) => {
        const v = String(text || "").trim().slice(0, 80);
        if (v) items.push({ id: id || uid(), text: v });
      };
      const raw = src[ymd];
      if (Array.isArray(raw)) raw.forEach(x => {
        if (typeof x === "string") push("", x);
        else if (x && typeof x === "object") push(x.id, x.text || x.title);
      });
      else if (typeof raw === "string") push("", raw);
      if (items.length) out[ymd] = items;
    });
    return out;
  }
  function memoItems(ymd) {
    const raw = (S.calMemos || {})[ymd];
    return Array.isArray(raw) ? raw.slice() : [];
  }
  function setMemoItems(ymd, items) {
    if (!S.calMemos) S.calMemos = {};
    if (items && items.length) S.calMemos[ymd] = items;
    else delete S.calMemos[ymd];
  }
  const CAMPAIGN_FIELDS = ["site", "campaign", "status", "announceDate", "reviewDeadline", "offer", "memo"];
  const CAMPAIGN_STATUSES = ["신청완료", "선정", "미선정", "리뷰 작성 중", "등록 완료"];
  function campaignDateValue(v) {
    if (v == null) return "";
    const s = String(v).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
  }
  function campaignText(v, max) {
    return String(v == null ? "" : v).trim().slice(0, max || 200);
  }
  function campaignLocalBlank() {
    return { overrides: {}, added: [], deleted: [] };
  }
  function normalizeCampaignFields(src, partial) {
    const out = {};
    if (!src || typeof src !== "object") return out;
    CAMPAIGN_FIELDS.forEach(field => {
      if (partial && !Object.prototype.hasOwnProperty.call(src, field)) return;
      if (field === "announceDate" || field === "reviewDeadline") out[field] = campaignDateValue(src[field]);
      else if (field === "status") {
        const status = campaignText(src[field], 20);
        out[field] = status || "신청완료";
      } else if (field === "memo") out[field] = campaignText(src[field], 400);
      else if (field === "offer") out[field] = campaignText(src[field], 160);
      else out[field] = campaignText(src[field], 120);
    });
    return out;
  }
  function normalizeCampaignLocal(src) {
    const out = campaignLocalBlank();
    if (!src || typeof src !== "object" || Array.isArray(src)) return out;
    if (src.overrides && typeof src.overrides === "object" && !Array.isArray(src.overrides)) {
      Object.keys(src.overrides).forEach(key => {
        const id = String(key || "").trim();
        if (!id) return;
        const fields = normalizeCampaignFields(src.overrides[key], true);
        if (Object.keys(fields).length) out.overrides[id] = fields;
      });
    }
    if (Array.isArray(src.added)) {
      const seen = new Set();
      src.added.forEach(item => {
        if (!item || typeof item !== "object") return;
        const fields = normalizeCampaignFields(item, false);
        if (!fields.campaign) return;
        let id = String(item.id || "").trim();
        if (!id || seen.has(id)) id = "a" + uid();
        seen.add(id);
        out.added.push(Object.assign({ id }, fields));
      });
    }
    if (Array.isArray(src.deleted)) {
      const seen = new Set();
      src.deleted.forEach(key => {
        const id = String(key || "").trim();
        if (!id || seen.has(id)) return;
        seen.add(id);
        out.deleted.push(id);
      });
    }
    return out;
  }
  function migrate(state, raw) {
    const fromOld = raw && !raw.routineSplit && !Array.isArray(raw.routineWeekday) && !Array.isArray(raw.routineWeekend);
    if (fromOld && Array.isArray(raw.routine)) {
      state.routineWeekday = raw.routine.filter(i => i && i.id && !OLD_ROUTINE_IDS.has(i.id));
      state.routineWeekend = [];
    }
    if (!Array.isArray(state.routineWeekday)) state.routineWeekday = [];
    if (!Array.isArray(state.routineWeekend)) state.routineWeekend = [];
    state.routineSplit = true;
    delete state.routine;
    const items = Array.isArray(state.moveTodo) ? state.moveTodo : [];
    const onlyLegacy = items.length > 0 && items.every(i => LEGACY_MOVE.has(i.id));
    if (onlyLegacy || items.length === 0) state.moveTodo = clone(D.moveTodo);
    state.moveSavePct = clampPct(state.moveSavePct);
    state.moveBalancePct = clampPct(state.moveBalancePct);
    if (!state.wedding || !state.wedding.date) state.wedding = clone(D.wedding);
    if (!state.moveIn || !state.moveIn.date) state.moveIn = clone(D.moveIn);
    if (!state.blogName) state.blogName = D.blogName;
    state.calMemos = normalizeCalMemos(state.calMemos);
    state.weddingPay = normalizePays(state.weddingPay);
    state.movePay = normalizePays(state.movePay);
    state.campaignLocal = normalizeCampaignLocal(state.campaignLocal);
    state.theme = state.theme === "dark" ? "dark" : "light";
    (window.DASH_MODULES || []).forEach(mod => { if (mod.normalize) mod.normalize(state); });
    syncNav(state);
    return state;
  }
  let S;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    S = migrate(Object.assign(DEFAULT(), raw || {}), raw);
  } catch (e) { S = syncNav(DEFAULT()); }
  const save = opts => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (!(opts && opts.remote) && window.DASH_SYNC && DASH_SYNC.onLocalChange) DASH_SYNC.onLocalChange();
  };

  let editAll = false;
  let calCursor = null, calSelected = null, bulkDraft = "", bulkMsg = "";
  const editSec = {};
  let revenueOpen = false;
  const isEdit = sec => editAll || !!editSec[sec];
  const editBtn = sec => {
    const on = isEdit(sec);
    return `<button class="btn ghost sm" type="button" data-act="editsec" data-sec="${sec}">${on ? "완료" : "편집"}</button>`;
  };

  // ---- KST date helpers
  const kst = () => {
    const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    const g = t => p.find(x => x.type === t).value;
    return { ymd: `${g("year")}-${g("month")}-${g("day")}`, hh: +g("hour") % 24, mm: +g("minute") };
  };
  const dayNum = ymd => { const [y, m, d] = ymd.split("-").map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 864e5); };
  const dday = ymd => { const n = dayNum(ymd) - dayNum(kst().ymd); return n === 0 ? "D-DAY" : n > 0 ? "D-" + n : "D+" + (-n); };
  const daysLeft = ymd => dayNum(ymd) - dayNum(kst().ymd);
  const won = n => (+n || 0).toLocaleString("ko-KR") + "원";
  const weekPart = () => {
    const [y, m, d] = kst().ymd.split("-").map(Number);
    const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const weekend = wd === 0 || wd === 6;
    return { weekend, kind: weekend ? "weekend" : "weekday", label: weekend ? "주말" : "평일", listKey: weekend ? "routineWeekend" : "routineWeekday" };
  };

  function header() {
    const t = kst(), [y, m, d] = t.ymd.split("-").map(Number);
    const wd = ["일", "월", "화", "수", "목", "금", "토"][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    const hi = t.hh < 5 ? "늦은 시간이에요" : t.hh < 12 ? "좋은 아침이에요" : t.hh < 18 ? "좋은 오후예요" : "좋은 저녁이에요";
    const title = view === "home" ? D.owner : (navMeta(view).label || "대시보드");
    const dateEl = document.getElementById("date");
    const greetEl = document.getElementById("greet");
    const subEl = document.getElementById("greet-sub");
    const compactEl = document.getElementById("compact-title");
    if (dateEl) dateEl.textContent = `${y}년 ${m}월 ${d}일 ${wd}요일`;
    if (greetEl) greetEl.textContent = title;
    if (compactEl) compactEl.textContent = title;
    if (subEl) subEl.textContent = view === "home" ? hi : `${D.owner} 님, ${hi}`;
    const b = document.getElementById("edit-all");
    if (b) {
      b.textContent = editAll ? "편집 마치기" : "전체 편집";
      b.classList.toggle("ghost", !editAll);
    }
    applyTheme();
  }
  function applyTheme() {
    const dark = S && S.theme === "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#000000" : "#F2F2F7");
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.setAttribute("aria-label", dark ? "라이트 모드로 전환" : "다크 모드로 전환");
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
    }
  }
  function featureApi() {
    return { S, esc, uid, isEdit, editBtn };
  }
  function runFeature(kind, el, v) {
    const mod = (window.DASH_MODULES || []).find(m => m.id === (el.dataset && el.dataset.mod));
    if (!mod || !mod.handle) return false;
    return mod.handle(kind, el, featureApi(), v);
  }

  // ---- routine
  const todayChecks = () => S.checks[kst().ymd] || (S.checks[kst().ymd] = {});
  const listOf = key => (S[key] || []).slice().sort((a, b) => (a.time || "").localeCompare(b.time || ""));
  function routineStats(listKey) {
    const key = listKey || weekPart().listKey;
    const items = S[key] || [], c = todayChecks(), done = items.filter(i => c[i.id]).length;
    const t = kst(), now = String(t.hh).padStart(2, "0") + ":" + String(t.mm).padStart(2, "0");
    const left = listOf(key).filter(i => !c[i.id]);
    const next = left.find(i => i.time >= now) || left[0] || null;
    return { done, total: items.length, pct: items.length ? Math.round(done / items.length * 100) : 0, next, empty: !items.length };
  }
  function routinePane(kind, title, opts) {
    const full = !!(opts && opts.full);
    const listKey = kind === "weekend" ? "routineWeekend" : "routineWeekday";
    const sec = "routine-" + kind;
    const editing = full || isEdit(sec) || isEdit("routine");
    const st = routineStats(listKey), c = todayChecks();
    const today = weekPart().kind === kind;
    const rows = listOf(listKey).map(i => `<li class="${today && st.next && st.next.id === i.id ? "next" : ""}">
      <input type="checkbox" class="chk" data-act="rchk" data-id="${i.id}" ${c[i.id] ? "checked" : ""}>
      ${editing
        ? `<input class="inp time-inp" type="time" data-act="rtime" data-list="${listKey}" data-id="${i.id}" value="${esc(i.time || "")}">
           <span class="t ${c[i.id] ? "done" : ""}"><input class="inp edit-inline" data-act="rtitle" data-list="${listKey}" data-id="${i.id}" value="${esc(i.title || "")}" placeholder="항목 이름"></span>
           <button class="x" data-act="rdel" data-list="${listKey}" data-id="${i.id}" title="삭제">✕</button>`
        : `<span class="tm">${esc(i.time)}</span><span class="t ${c[i.id] ? "done" : ""}">${esc(i.title)}</span>`}
    </li>`).join("");
    const empty = `<li class="empty-msg"><div class="sub">아직 루틴이 없어요. ${kind === "weekend" ? "주말" : "평일"}에 하는 일을 추가해 보세요.</div></li>`;
    const addForm = `<form class="row-add" data-form="routine" data-kind="${kind}">
      <input class="inp" type="time" name="time" required value="09:00">
      <input class="inp grow" name="title" placeholder="항목 이름 (예: 블로그 글 쓰기)" required>
      <button class="btn" type="submit">추가</button>
    </form>`;
    return `<section class="card routine-pane ${kind}${today ? " is-today" : ""}">
      <div class="card-h"><h2>${title}</h2><div class="card-actions">${today ? '<span class="pill-tag accent">오늘</span>' : ""}<span class="pill-tag">${st.total ? `${st.done} / ${st.total} 완료` : "비어 있음"}</span>${full ? "" : editBtn(sec)}</div></div>
      ${st.total ? `<div class="bar"><i style="width:${st.pct}%"></i></div><div class="sub">오늘 ${st.pct}% 달성 · 체크는 날짜별로 따로 저장돼요</div>` : ""}
      ${today && st.next ? `<div class="info next-info"><b>다음 할 일</b> · ${esc(st.next.time)} ${esc(st.next.title)}</div>` : today && st.total && !st.next ? `<div class="info">오늘 루틴을 모두 마쳤어요.</div>` : ""}
      <ul class="list">${rows || empty}</ul>
      ${(full || editing || !st.total) ? addForm : ""}</section>`;
  }

  const HOLIDAYS = {
    "2026-01-01": "신정", "2026-02-16": "설날 연휴", "2026-02-17": "설날", "2026-02-18": "설날 연휴",
    "2026-03-01": "삼일절", "2026-03-02": "대체공휴일", "2026-05-05": "어린이날",
    "2026-05-24": "부처님오신날", "2026-05-25": "대체공휴일", "2026-06-06": "현충일",
    "2026-08-15": "광복절", "2026-08-17": "대체공휴일",
    "2026-09-24": "추석 연휴", "2026-09-25": "추석", "2026-09-26": "추석 연휴",
    "2026-10-03": "개천절", "2026-10-05": "대체공휴일", "2026-10-09": "한글날", "2026-12-25": "크리스마스",
    "2027-01-01": "신정", "2027-02-05": "설날 연휴", "2027-02-06": "설날", "2027-02-07": "설날 연휴", "2027-02-08": "대체공휴일",
    "2027-03-01": "삼일절", "2027-05-05": "어린이날", "2027-05-13": "부처님오신날",
    "2027-06-06": "현충일", "2027-06-07": "대체공휴일",
    "2027-08-15": "광복절", "2027-08-16": "대체공휴일",
    "2027-09-14": "추석 연휴", "2027-09-15": "추석", "2027-09-16": "추석 연휴",
    "2027-10-03": "개천절", "2027-10-04": "대체공휴일", "2027-10-09": "한글날", "2027-10-11": "대체공휴일",
    "2027-12-25": "크리스마스", "2027-12-27": "대체공휴일"
  };
  const pad2 = n => String(n).padStart(2, "0");
  const ymdUTC = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;
  function calYm() { if (!calCursor) calCursor = kst().ymd.slice(0, 7); return calCursor; }
  function shiftMonth(ym, delta) {
    const [y, m] = ym.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
    return dt.getUTCFullYear() + "-" + pad2(dt.getUTCMonth() + 1);
  }
  function monthCells(ym) {
    const [y, m] = ym.split("-").map(Number);
    const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells = [];
    for (let i = 0; i < firstDow; i++) {
      const dt = new Date(Date.UTC(y, m - 1, 1 - (firstDow - i)));
      cells.push({ ymd: ymdUTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()), inMonth: false, date: dt.getUTCDate() });
    }
    for (let d = 1; d <= dim; d++) cells.push({ ymd: ymdUTC(y, m, d), inMonth: true, date: d });
    while (cells.length % 7) {
      const last = cells[cells.length - 1].ymd.split("-").map(Number);
      const dt = new Date(Date.UTC(last[0], last[1] - 1, last[2] + 1));
      cells.push({ ymd: ymdUTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()), inMonth: false, date: dt.getUTCDate() });
    }
    return cells;
  }
  function calendarCard() {
    const ym = calYm(), [y, m] = ym.split("-").map(Number);
    const today = kst().ymd, selected = calSelected || today;
    const on = isEdit("cal");
    const week = ["일", "월", "화", "수", "목", "금", "토"].map((w, i) => `<span class="cal-wh${i === 0 ? " sun" : i === 6 ? " sat" : ""}">${w}</span>`).join("");
    const days = monthCells(ym).map(c => {
      const dow = new Date(c.ymd + "T00:00:00+09:00").getDay();
      const hol = HOLIDAYS[c.ymd];
      const has = memoItems(c.ymd).length > 0;
      const cls = [
        "cal-day",
        c.inMonth ? "" : "out",
        c.ymd === today ? "today" : "",
        c.ymd === selected ? "sel" : "",
        dow === 0 || hol ? "sun" : dow === 6 ? "sat" : "",
        has ? "has-memo" : ""
      ].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" data-act="calday" data-ymd="${c.ymd}" aria-label="${c.ymd}${hol ? " " + hol : ""}${has ? " 메모 있음" : ""}">
        <span class="cal-n">${c.date}</span>${hol && c.inMonth ? `<span class="cal-hol">${esc(hol)}</span>` : ""}
        ${has ? '<span class="cal-dot" aria-hidden="true"></span>' : ""}</button>`;
    }).join("");
    const selLabel = selected.replace(/^(\d+)-(\d+)-(\d+)$/, "$1년 $2월 $3일");
    const hol = HOLIDAYS[selected] ? ` · ${HOLIDAYS[selected]}` : "";
    const items = memoItems(selected);
    const list = items.map(i => `<li>
      ${on ? `<input class="inp edit-inline" data-act="calmemoedit" data-ymd="${selected}" data-id="${esc(i.id)}" value="${esc(i.text)}" maxlength="80">
        <button class="x" type="button" data-act="calmemodel" data-ymd="${selected}" data-id="${esc(i.id)}" title="삭제">✕</button>`
        : `<span class="t">${esc(i.text)}</span>`}
    </li>`).join("") || '<li class="sub">이 날짜에 적어 둔 일정이 없어요.</li>';
    return `<section class="card routine-cal">
      <div class="card-h">
        <h2>${y}년 ${m}월</h2>
        <div class="card-actions">
          <button type="button" class="btn ghost sm" data-act="ics">캘린더 파일</button>
          <a class="btn ghost sm" href="https://timetreeapp.com/" target="_blank" rel="noopener noreferrer">타임트리 열기</a>
          <button type="button" class="btn ghost sm" data-act="calprev" aria-label="이전 달">이전</button>
          <button type="button" class="btn ghost sm" data-act="calnext" aria-label="다음 달">다음</button>
          ${editBtn("cal")}
        </div>
      </div>
      <div class="cal-week">${week}</div>
      <div class="cal-grid">${days}</div>
      <div class="cal-memo">
        <div class="cal-memo-h"><strong>${selLabel}${hol} 일정 메모</strong></div>
        <p class="sub">타임트리 일정을 여기에 적어 두면 해당 날짜에 점이 표시돼요. 자동 연동은 되지 않으며, 이 브라우저에만 저장돼요.</p>
        <ul class="list cal-memo-list">${list}</ul>
        ${on ? `<form class="row-add" data-form="calmemo" data-ymd="${selected}"><input class="inp grow" name="title" maxlength="80" placeholder="일정 메모 추가 (예: 14:00 미팅)" required><button class="btn" type="submit">추가</button></form>` : ""}
      </div>
    </section>`;
  }

  function parseRoutineLine(line) {
    const s = String(line).normalize("NFKC").replace(/[\u200B-\u200D\uFEFF\u00A0]/g, " ").replace(/[\s]+/g, " ").trim();
    if (!s) return null;
    const m = s.match(/^[\[(]?(평일|주말)[\])]?[\s:,\-]*(\d{1,2})\s*[:：.]\s*(\d{2})\s*[\s,\-]*(.+)$/);
    if (!m) return { error: true };
    const h = +m[2], min = +(m[3] || 0), title = m[4].trim();
    if (h > 23 || min > 59 || !title) return { error: true };
    return { kind: m[1] === "주말" ? "weekend" : "weekday", time: pad2(h) + ":" + pad2(min), title };
  }
  function routineToText() {
    const lines = [];
    listOf("routineWeekday").forEach(i => lines.push("평일 " + (i.time || "") + " " + (i.title || "")));
    listOf("routineWeekend").forEach(i => lines.push("주말 " + (i.time || "") + " " + (i.title || "")));
    return lines.join("\n");
  }
  function applyBulkRoutine(text, mode) {
    const lines = String(text || "").split(/\r?\n/);
    const add = { weekday: [], weekend: [] };
    let ok = 0, skip = 0;
    lines.forEach(line => {
      const p = parseRoutineLine(line);
      if (p == null) return;
      if (p.error) { skip += 1; return; }
      add[p.kind].push({ id: uid(), time: p.time, title: p.title });
      ok += 1;
    });
    const replace = mode !== "add";
    ["weekday", "weekend"].forEach(kind => {
      if (!add[kind].length && replace && !String(text).includes(kind === "weekend" ? "주말" : "평일")) return;
      const key = kind === "weekend" ? "routineWeekend" : "routineWeekday";
      S[key] = replace ? add[kind] : S[key].concat(add[kind]);
    });
    return { ok, skip };
  }
  function bulkRoutineCard() {
    return `<section class="card routine-bulk">
      <div class="card-h"><h2>한 번에 입력</h2>
        <button type="button" class="btn ghost sm" data-act="rcopy">현재 루틴 복사</button>
      </div>
      <p class="sub">한 줄에 <code>평일 07:00 기상</code> 또는 <code>주말 09:00 늦잠</code>처럼 적어 주세요. 일요일 알림이 오면 여기에 붙여 넣으면 돼요.</p>
      <form data-form="routineBulk">
        <textarea class="bulk-area" name="text" rows="6" placeholder="평일 07:00 기상&#10;주말 09:00 늦잠">${esc(bulkDraft)}</textarea>
        <div class="bulk-actions">
          <div class="segment fit" role="radiogroup" aria-label="입력 방식">
            <label class="segment-btn"><input type="radio" name="mode" value="replace" checked>기존 목록 교체</label>
            <label class="segment-btn"><input type="radio" name="mode" value="add">추가</label>
          </div>
          <button class="btn" type="submit">적용</button>
        </div>
      </form>
      ${bulkMsg ? `<p class="info" style="margin-top:12px">${esc(bulkMsg)}</p>` : ""}
    </section>`;
  }
  function routineBoard(full) {
    return `<div class="stack">${calendarCard()}${bulkRoutineCard()}<div class="routine-split">${routinePane("weekday", "평일 루틴", { full })}${routinePane("weekend", "주말 루틴", { full })}</div></div>`;
  }


  // ---- blog
  const STAT = ["대기", "진행중", "완료", "지연"];
  const cls = s => s === "완료" ? "done" : s === "지연" ? "late" : s === "대기" ? "wait" : "";
  const curMonth = () => kst().ymd.slice(0, 7);
  function chart() {
    const rev = S.revenue.slice().sort((a, b) => a.month.localeCompare(b.month)).slice(-8);
    const max = Math.max(1, ...rev.map(r => +r.amount || 0));
    return `<div class="chart">${rev.map(r => `<div class="col ${r.month === curMonth() ? "cur" : ""}"><span class="v">${Math.round((+r.amount || 0) / 1000)}천</span><div class="b" style="height:${Math.max(2, (+r.amount || 0) / max * 100 * .8)}%"></div><span class="m">${esc(r.month.slice(2))}</span></div>`).join("")}</div>`;
  }
  function monthLabel(ym) {
    const m = String(ym || "").match(/^(\d{4})-(\d{2})$/);
    return m ? `${+m[1]}년 ${+m[2]}월` : (ym || "월");
  }
  function blogRevenueCard() {
    const on = isEdit("revenue");
    const rev = S.revenue.slice().sort((a, b) => b.month.localeCompare(a.month));
    const total = S.revenue.reduce((a, r) => a + (+r.amount || 0), 0);
    const rows = rev.map(r => on
      ? `<li class="rev-row rev-edit">
          <label class="sub" for="rev-m-${esc(r.id)}">월</label>
          <input class="inp" id="rev-m-${esc(r.id)}" type="month" data-act="rmonth" data-id="${r.id}" value="${esc(r.month)}">
          <label class="sub" for="rev-a-${esc(r.id)}">수익 (원)</label>
          <input class="inp" id="rev-a-${esc(r.id)}" type="number" min="0" step="1000" data-act="ramt" data-id="${r.id}" value="${+r.amount || 0}">
          <button class="x" data-act="revdel" data-id="${r.id}" title="삭제">✕</button>
        </li>`
      : `<li class="rev-row"><span class="rev-name">${esc(monthLabel(r.month))}</span><span class="rev-amt">${won(r.amount)}</span></li>`
    ).join("");
    const add = on ? `<form class="row-add" data-form="revenue"><input class="inp" type="month" name="month" required value="${curMonth()}"><input class="inp grow" type="number" name="amount" min="0" step="1000" placeholder="수익 (원)" required><button class="btn">저장</button></form>` : "";
    return `<section class="card" id="blog-revenue"><div class="card-h"><h2>월별 수익</h2><div class="card-actions"><span class="pill-tag">예시 데이터</span>${editBtn("revenue")}</div></div>
      <div class="sub">${on ? `<input class="inp edit-inline" data-act="bname" value="${esc(S.blogName)}" placeholder="블로그 이름">` : esc(S.blogName)} · 누적 ${won(total)}</div>${chart()}
      <details class="rev-fold"${revenueOpen ? " open" : ""}>
        <summary>월별 내역</summary>
        <div class="rev-body">${rows ? `<ul class="rev-list">${rows}</ul>` : '<p class="sub">아직 수익 기록이 없어요.</p>'}${add}</div>
      </details></section>`;
  }
  function sponsorCard() {
    const on = isEdit("sponsors");
    const rows = S.sponsors.slice().sort((a, b) => (a.due || "").localeCompare(b.due || ""));
    return `<section class="card"><div class="card-h"><h2>협찬 · 체험단 현황</h2><div class="card-actions"><span class="pill-tag">${S.sponsors.filter(s => s.status !== "완료").length}건 진행 중</span>${editBtn("sponsors")}</div></div>
      <div class="tbl-wrap"><table><thead><tr><th>이름</th><th>마감</th><th>상태</th>${on ? "<th></th>" : ""}</tr></thead><tbody>
      ${rows.map(s => `<tr>
        <td data-label="이름">${on ? `<input class="inp edit-inline" data-act="sname" data-id="${s.id}" value="${esc(s.name)}">` : esc(s.name)}</td>
        <td data-label="마감">${on ? `<input class="inp" type="date" data-act="sdue" data-id="${s.id}" value="${esc(s.due || "")}">` : esc(s.due || "")}</td>
        <td data-label="상태"><button class="badge ${cls(s.status)}" data-act="sstat" data-id="${s.id}" title="눌러서 상태 바꾸기">${esc(s.status)}</button></td>
        ${on ? `<td data-label=""><button class="x" data-act="sdel" data-id="${s.id}" title="삭제">✕</button></td>` : ""}</tr>`).join("") || '<tr><td colspan="4" class="sub">등록된 협찬이 없어요.</td></tr>'}
      </tbody></table></div>
      <div class="sub" style="margin-top:8px">상태 뱃지를 누르면 대기 → 진행중 → 완료 → 지연 순으로 바뀌어요.</div>
      ${on ? `<form class="row-add" data-form="sponsor"><input class="inp grow" name="name" placeholder="협찬/체험단 이름" required><input class="inp" type="date" name="due"><button class="btn">추가</button></form>` : ""}</section>`;
  }

  // ---- blog campaigns (data/campaigns.json + local edits)
  // campaigns[]: site, campaign, status, announceDate, reviewDeadline, offer, memo
  // status: 신청완료 | 선정 | 미선정 | 리뷰 작성 중 | 등록 완료
  // announceDate, reviewDeadline: YYYY-MM-DD, or "" / null when unknown
  let campaignCache = null, campaignError = null, campaignLoading = false, campaignFilter = "all";
  let campaignModal = "", campaignEditKey = "";
  const CAMPAIGN_CLOSED = new Set(["등록 완료", "미선정"]);
  const CAMPAIGN_BADGE = {
    "신청완료": "apply",
    "선정": "pick",
    "미선정": "muted",
    "리뷰 작성 중": "write",
    "등록 완료": "done"
  };
  const normDate = v => campaignDateValue(v);
  const showText = v => {
    if (v == null) return "—";
    const s = String(v).trim();
    return s ? esc(s) : "—";
  };
  const showDate = v => {
    if (v == null || String(v).trim() === "") return "—";
    const s = String(v).trim();
    return esc(normDate(s) ? s.replace(/-/g, ".") : s);
  };
  function campaignStore() {
    if (!S.campaignLocal) S.campaignLocal = campaignLocalBlank();
    return S.campaignLocal;
  }
  const campAttr = key => esc(encodeURIComponent(String(key || "")));
  const campId = raw => {
    try { return decodeURIComponent(String(raw || "")); } catch (e) { return String(raw || ""); }
  };
  function campaignBaseKey(c) {
    const id = c && c.id != null ? String(c.id).trim() : "";
    if (id) return "id:" + id;
    const site = String((c && c.site) || "").trim().replace(/\s+/g, " ");
    const name = String((c && c.campaign) || "").trim().replace(/\s+/g, " ");
    return "b:" + site + "\n" + name;
  }
  function campaignMatchKey(c) {
    const site = String((c && c.site) || "").trim().replace(/\s+/g, " ");
    const name = String((c && c.campaign) || "").trim().replace(/\s+/g, " ");
    return site + "\n" + name;
  }
  function campaignFieldsOf(c) {
    return normalizeCampaignFields(c || {}, false);
  }
  function keyedBaseCampaigns(list) {
    const counts = {};
    return (list || []).map(raw => {
      const base = campaignFieldsOf(raw);
      let key = campaignBaseKey(raw);
      counts[key] = (counts[key] || 0) + 1;
      if (counts[key] > 1) key = key + "#" + counts[key];
      return { key, match: campaignMatchKey(base), base, raw };
    });
  }
  function mergedCampaigns() {
    const store = campaignStore();
    const deleted = new Set(store.deleted || []);
    const overrides = store.overrides || {};
    const seenKeys = new Set();
    const seenMatch = new Set();
    const out = [];
    keyedBaseCampaigns(campaignCache && campaignCache.campaigns).forEach(row => {
      if (deleted.has(row.key) || seenKeys.has(row.key)) return;
      seenKeys.add(row.key);
      seenMatch.add(row.match);
      const ov = overrides[row.key] || {};
      const merged = Object.assign({}, row.base, ov);
      if (!merged.campaign) merged.campaign = row.base.campaign;
      out.push(Object.assign(merged, { _key: row.key, _source: "base", _base: row.base }));
    });
    (store.added || []).forEach(item => {
      if (!item || deleted.has(item.id) || seenKeys.has(item.id)) return;
      const match = campaignMatchKey(item);
      if (seenMatch.has(match)) return;
      seenKeys.add(item.id);
      seenMatch.add(match);
      out.push(Object.assign(campaignFieldsOf(item), { id: item.id, _key: item.id, _source: "local" }));
    });
    return out;
  }
  function findMergedCampaign(key) {
    return mergedCampaigns().find(c => c._key === key) || null;
  }
  function writeCampaignOverride(key, next) {
    const store = campaignStore();
    const row = keyedBaseCampaigns(campaignCache && campaignCache.campaigns).find(item => item.key === key);
    if (!row) return;
    const fields = {};
    CAMPAIGN_FIELDS.forEach(field => {
      const value = field === "announceDate" || field === "reviewDeadline" ? campaignDateValue(next[field]) : String(next[field] == null ? "" : next[field]).trim();
      const base = field === "announceDate" || field === "reviewDeadline" ? campaignDateValue(row.base[field]) : String(row.base[field] == null ? "" : row.base[field]).trim();
      if (value !== base) fields[field] = field === "status" ? (value || row.base.status || "신청완료") : value;
    });
    if (Object.keys(fields).length) store.overrides[key] = fields;
    else delete store.overrides[key];
  }
  function setCampaignStatus(key, status) {
    const next = String(status || "").trim();
    if (!next) return false;
    const item = findMergedCampaign(key);
    if (!item) return false;
    if (item._source === "local") {
      const added = campaignStore().added.find(x => x.id === key);
      if (!added) return false;
      added.status = next;
      return true;
    }
    writeCampaignOverride(key, Object.assign({}, item, { status: next }));
    return true;
  }
  function saveCampaignItem(key, values) {
    const fields = normalizeCampaignFields(values, false);
    if (!fields.campaign) return false;
    if (!fields.site) fields.site = "직접 제안";
    if (!fields.status) fields.status = "신청완료";
    if (!key) {
      campaignStore().added.push(Object.assign({ id: "a" + uid() }, fields));
      return true;
    }
    const item = findMergedCampaign(key);
    if (!item) return false;
    if (item._source === "local") {
      const added = campaignStore().added.find(x => x.id === key);
      if (!added) return false;
      Object.assign(added, fields);
      return true;
    }
    writeCampaignOverride(key, fields);
    return true;
  }
  function deleteCampaignItem(key) {
    const store = campaignStore();
    const item = findMergedCampaign(key);
    if (!item) return false;
    if (item._source === "local") {
      store.added = store.added.filter(x => x.id !== key);
      store.deleted = store.deleted.filter(x => x !== key);
    } else if (store.deleted.indexOf(key) < 0) {
      store.deleted.push(key);
    }
    delete store.overrides[key];
    return true;
  }
  function closeCampaignModal() {
    campaignModal = "";
    campaignEditKey = "";
  }
  function campaignUrgency(c) {
    const status = String((c && c.status) || "").trim();
    const deadline = normDate(c && c.reviewDeadline);
    if (!deadline || CAMPAIGN_CLOSED.has(status)) return "";
    const left = daysLeft(deadline);
    if (left < 0) return "overdue";
    if (left <= 3) return "soon";
    return "";
  }
  function urgencyFlag(c) {
    const urg = campaignUrgency(c);
    const deadline = normDate(c && c.reviewDeadline);
    if (!urg || !deadline) return "";
    const left = daysLeft(deadline);
    if (urg === "overdue") return `<span class="camp-flag overdue">${-left}일 지남</span>`;
    return `<span class="camp-flag soon">${left === 0 ? "오늘 마감" : "D-" + left}</span>`;
  }
  function sortCampaigns(list) {
    const rank = c => {
      const closed = CAMPAIGN_CLOSED.has(String(c.status || "").trim()) ? 1 : 0;
      const date = normDate(c.reviewDeadline) || normDate(c.announceDate) || "9999-99-99";
      return { closed, date, name: String(c.campaign || "") };
    };
    return list.slice().sort((a, b) => {
      const ra = rank(a), rb = rank(b);
      if (ra.closed !== rb.closed) return ra.closed - rb.closed;
      if (ra.date !== rb.date) return ra.date < rb.date ? -1 : 1;
      return ra.name.localeCompare(rb.name, "ko");
    });
  }
  function campaignMatches(c) {
    const status = String((c && c.status) || "").trim();
    const closed = CAMPAIGN_CLOSED.has(status);
    const urg = campaignUrgency(c);
    if (campaignFilter === "active") return !closed;
    if (campaignFilter === "due") return urg === "soon" || urg === "overdue";
    if (campaignFilter === "closed") return closed;
    return true;
  }
  function campaignFilterBar() {
    const items = [["all", "전체"], ["active", "진행"], ["due", "마감"], ["closed", "완료"]];
    return `<div class="segment" role="tablist" aria-label="체험단 필터">${items.map(([id, label]) =>
      `<button type="button" class="segment-btn${campaignFilter === id ? " on" : ""}" role="tab" aria-selected="${campaignFilter === id}" data-act="campfilter" data-filter="${id}">${label}</button>`
    ).join("")}</div>`;
  }
  function campaignStatusSelect(c) {
    const status = String((c && c.status) || "").trim();
    const badgeCls = CAMPAIGN_BADGE[status] || "";
    const options = CAMPAIGN_STATUSES.slice();
    if (status && options.indexOf(status) < 0) options.unshift(status);
    return `<select class="badge camp-status ${badgeCls}" data-act="campstat" data-id="${campAttr(c._key)}" aria-label="${esc(c.campaign || "체험단")} 상태">${options.map(label =>
      `<option value="${esc(label)}"${label === status ? " selected" : ""}>${esc(label)}</option>`
    ).join("")}</select>`;
  }
  function campaignActions(c) {
    return `<div class="camp-acts">
      <button type="button" class="btn ghost sm" data-act="campedit" data-id="${campAttr(c._key)}">편집</button>
      <button type="button" class="btn ghost sm camp-del" data-act="campdel" data-id="${campAttr(c._key)}">삭제</button>
    </div>`;
  }
  function campaignFormModal() {
    if (!campaignModal) return "";
    const editing = campaignModal === "edit" ? findMergedCampaign(campaignEditKey) : null;
    if (campaignModal === "edit" && !editing) return "";
    const draft = editing || { site: "", campaign: "", status: "신청완료", announceDate: "", reviewDeadline: "", offer: "", memo: "" };
    const status = String(draft.status || "신청완료").trim() || "신청완료";
    const options = CAMPAIGN_STATUSES.slice();
    if (status && options.indexOf(status) < 0) options.unshift(status);
    return `<div class="modal-back camp-back" data-act="campclose">
      <form class="card modal camp-modal" data-form="campaign" data-id="${editing ? campAttr(editing._key) : ""}">
        <div class="card-h"><h2>${editing ? "체험단 편집" : "체험단 추가"}</h2><button type="button" class="btn ghost sm" data-act="campclose">닫기</button></div>
        <div class="camp-form">
          <label>사이트<input class="inp" name="site" maxlength="120" value="${esc(draft.site || "")}" placeholder="예: 리뷰노트"></label>
          <label>캠페인명<input class="inp" name="campaign" maxlength="120" required value="${esc(draft.campaign || "")}" placeholder="캠페인 이름"></label>
          <label>상태<select class="inp" name="status">${options.map(label => `<option value="${esc(label)}"${label === status ? " selected" : ""}>${esc(label)}</option>`).join("")}</select></label>
          <label>발표일<input class="inp" type="date" name="announceDate" value="${esc(normDate(draft.announceDate))}"></label>
          <label>리뷰 마감일<input class="inp" type="date" name="reviewDeadline" value="${esc(normDate(draft.reviewDeadline))}"></label>
          <label>제공 내역<input class="inp" name="offer" maxlength="160" value="${esc(draft.offer || "")}" placeholder="제공 내역"></label>
          <label class="camp-form-memo">메모<textarea class="inp camp-memo-inp" name="memo" maxlength="400" rows="3" placeholder="메모">${esc(draft.memo || "")}</textarea></label>
        </div>
        <div class="camp-form-actions">
          <button class="btn" type="submit">저장</button>
          ${editing ? `<button type="button" class="btn ghost camp-del" data-act="campdel" data-id="${campAttr(editing._key)}">삭제</button>` : ""}
        </div>
      </form>
    </div>`;
  }
  function loadCampaigns() {
    if (campaignLoading) return;
    campaignLoading = true;
    fetch("data/campaigns.json", { cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error("missing"); return r.json(); })
      .then(data => {
        if (!data || !Array.isArray(data.campaigns)) throw new Error("shape");
        campaignCache = data;
        campaignError = null;
      })
      .catch(() => { campaignError = true; campaignCache = null; })
      .finally(() => { campaignLoading = false; if (view === "blog" && !campaignModal) render(); });
  }
  function campaignSection() {
    if (!campaignCache && !campaignError && !campaignLoading) loadCampaigns();
    const addBtn = `<button type="button" class="btn sm" data-act="campadd">+ 체험단 추가</button>`;
    if (!campaignCache && !campaignError) {
      return `<section class="card" id="blog-campaigns"><div class="card-h"><h2>블로그 체험단 현황</h2></div>
        <p class="sub">체험단 목록을 불러오는 중이에요.</p></section>`;
    }
    const list = sortCampaigns(mergedCampaigns());
    const shown = list.filter(campaignMatches);
    const soonN = list.filter(c => campaignUrgency(c) === "soon").length;
    const lateN = list.filter(c => campaignUrgency(c) === "overdue").length;
    const active = list.filter(c => !CAMPAIGN_CLOSED.has(String(c.status || "").trim())).length;
    const pill = (soonN || lateN) ? `확인할 마감 ${soonN + lateN}건` : `진행 ${active}건`;
    const hint = `<p class="sub camp-hint">상태 뱃지를 누르면 바로 바꿀 수 있어요. 편집·추가로 목록을 고칠 수 있고, 내용은 이 브라우저와 공유 동기화에 저장돼요. 마감 3일 이내는 주황, 지난 마감은 빨강으로 표시해요.</p>`;
    const error = campaignError ? `<p class="camp-error" role="alert">체험단 목록을 불러오지 못했어요. 저장소의 <code>data/campaigns.json</code>이 올바른 JSON인지 확인해 주세요.</p>` : "";
    const head = `<div class="card-h"><h2>블로그 체험단 현황</h2><div class="card-actions"><span class="pill-tag">${list.length ? esc(pill) : "0건"}</span>${icsBtn()}${addBtn}</div></div>`;
    if (!list.length) {
      return `<section class="card" id="blog-campaigns">${head}${error}${hint}
        <div class="info">아직 등록된 체험단이 없어요. + 체험단 추가로 넣거나, <code>data/campaigns.json</code>이 갱신되면 여기에 보여요.</div>${campaignFormModal()}</section>`;
    }
    const plain = html => String(html).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    const metaRow = (label, value, always) => (always || (plain(value) && plain(value) !== "—")) ? `<div><dt>${label}</dt><dd>${value}</dd></div>` : "";
    const rows = shown.map(c => {
      const urg = campaignUrgency(c);
      const badge = campaignStatusSelect(c);
      const deadline = `${showDate(c.reviewDeadline)}${urgencyFlag(c)}`;
      return { c, urg, badge, deadline, site: showText(c.site), name: showText(c.campaign), announce: showDate(c.announceDate), offer: showText(c.offer), memo: showText(c.memo), acts: campaignActions(c) };
    });
    const table = `<div class="tbl-wrap camp-table-wrap"><table class="camp-table"><thead><tr>
      <th>사이트</th><th>캠페인명</th><th>상태</th><th>발표일</th><th>리뷰 마감일</th><th>제공 내역</th><th>메모</th><th></th>
    </tr></thead><tbody>${rows.map(r => `<tr${r.urg ? ` class="camp-${r.urg}"` : ""}>
      <td>${r.site}</td><td>${r.name}</td><td>${r.badge}</td><td>${r.announce}</td><td>${r.deadline}</td><td>${r.offer}</td><td>${r.memo}</td><td>${r.acts}</td>
    </tr>`).join("")}</tbody></table></div>`;
    const cards = `<div class="camp-cards">${rows.map(r => {
      const memoPlain = plain(r.memo);
      const memo = memoPlain && memoPlain !== "—" ? `<p class="camp-memo">${r.memo}</p>` : "";
      return `<article class="camp-card${r.urg ? " " + r.urg : ""}">
        <div class="camp-card-h"><p class="camp-site">${r.site}</p>${r.badge}</div>
        <h3 class="camp-name">${r.name}</h3>
        <dl class="camp-meta">${metaRow("발표일", r.announce, true)}${metaRow("리뷰 마감", r.deadline, true)}${metaRow("제공 내역", r.offer, false)}</dl>
        ${memo}${r.acts}
      </article>`;
    }).join("")}</div>`;
    const body = shown.length ? `${table}${cards}` : `<div class="info">이 조건에 해당하는 체험단이 없어요.</div>`;
    return `<section class="card" id="blog-campaigns">${head}${error}${campaignFilterBar()}${hint}${body}${campaignFormModal()}</section>`;
  }

  // ---- todo lists (wedding / move)
  function todoCard(listKey, title, formName, sec, withTip) {
    const on = isEdit(sec);
    const arr = S[listKey], done = arr.filter(i => i.done).length;
    const rows = arr.slice().sort((a, b) => (a.due || "9").localeCompare(b.due || "9")).map(i => `<li>
      <input type="checkbox" class="chk" data-act="tchk" data-list="${listKey}" data-id="${i.id}" ${i.done ? "checked" : ""}>
      <span class="t ${i.done ? "done" : ""}">${on
        ? `<input class="inp edit-inline" data-act="ttitle" data-list="${listKey}" data-id="${i.id}" value="${esc(i.title)}">${withTip ? `<input class="inp edit-inline sub-inp" data-act="ttip" data-list="${listKey}" data-id="${i.id}" value="${esc(i.tip || "")}" placeholder="메모 (선택)">` : ""}`
        : `${esc(i.title)}${i.tip ? `<div class="sub">${esc(i.tip)}</div>` : ""}`}</span>
      ${on ? `<input class="inp due-inp" data-act="tdue" data-list="${listKey}" data-id="${i.id}" value="${esc(i.due || "")}" placeholder="기한">`
        : `<span class="sub due">${esc((i.due || "").replace(/-/g, "."))}</span>`}
      ${on ? `<button class="x" data-act="tdel" data-list="${listKey}" data-id="${i.id}" title="삭제">✕</button>` : ""}</li>`).join("");
    return `<section class="card"><div class="card-h"><h2>${title}</h2><div class="card-actions"><span class="pill-tag">${done} / ${arr.length} 완료</span>${editBtn(sec)}</div></div>
      <div class="bar"><i style="width:${arr.length ? Math.round(done / arr.length * 100) : 0}%"></i></div>
      <ul class="list" style="margin-top:8px">${rows || '<li class="sub">항목을 추가해 보세요.</li>'}</ul>
      ${on ? `<form class="row-add" data-form="${formName}"><input class="inp grow" name="title" placeholder="할 일 추가" required>${withTip ? '<input class="inp" name="tip" placeholder="메모 (선택)">' : ""}<input class="inp" name="due" placeholder="기한 (예: 2027-01-31)" style="width:170px"><button class="btn">추가</button></form>` : ""}</section>`;
  }
  const PARTNER = "윤택";
  const payDoneOpen = {};
  function normalizePays(src) {
    if (!Array.isArray(src)) return [];
    return src.filter(x => x && typeof x === "object").map(x => ({
      id: String(x.id || uid()),
      title: String(x.title || "").trim().slice(0, 80),
      mine: Math.max(0, Math.round(Number(x.mine) || 0)),
      partner: Math.max(0, Math.round(Number(x.partner) || 0)),
      done: !!x.done
    })).filter(x => x.title);
  }
  function wonKo(n) {
    n = Math.round(Number(n) || 0);
    if (!n) return "0원";
    const sign = n < 0 ? "-" : "";
    n = Math.abs(n);
    const eok = Math.floor(n / 1e8);
    const man = Math.floor((n % 1e8) / 1e4);
    const rest = n % 1e4;
    const parts = [];
    if (eok) parts.push(eok.toLocaleString("ko-KR") + "억");
    if (man) parts.push(man.toLocaleString("ko-KR") + "만");
    if (rest) parts.push(rest.toLocaleString("ko-KR"));
    return sign + parts.join(" ") + " 원";
  }
  function payTotals(listKey) {
    const arr = S[listKey] || [];
    return arr.reduce((a, i) => {
      a.mine += i.mine || 0;
      a.partner += i.partner || 0;
      return a;
    }, { mine: 0, partner: 0, sum: 0 });
  }
  function syncPayTotals(listKey) {
    const tot = payTotals(listKey);
    tot.sum = tot.mine + tot.partner;
    document.querySelectorAll(`[data-pay-mine="${listKey}"]`).forEach(el => { el.textContent = wonKo(tot.mine); });
    document.querySelectorAll(`[data-pay-partner="${listKey}"]`).forEach(el => { el.textContent = wonKo(tot.partner); });
    document.querySelectorAll(`[data-pay-sum="${listKey}"]`).forEach(el => { el.textContent = wonKo(tot.sum); });
    (S[listKey] || []).forEach(i => {
      document.querySelectorAll(`[data-pay-row="${CSS.escape(i.id)}"]`).forEach(el => { el.textContent = wonKo((i.mine || 0) + (i.partner || 0)); });
    });
  }
  function payRow(listKey, i, on) {
    const sum = (i.mine || 0) + (i.partner || 0);
    return `<li class="pay-row${i.done ? " is-done" : ""}">
      <input type="checkbox" class="chk" data-act="paychk" data-list="${listKey}" data-id="${i.id}" ${i.done ? "checked" : ""} aria-label="납부 완료">
      <div class="pay-main">
        ${on ? `<input class="inp edit-inline" data-act="paytitle" data-list="${listKey}" data-id="${i.id}" value="${esc(i.title)}" maxlength="80">` : `<div class="t ${i.done ? "done" : ""}">${esc(i.title)}</div>`}
        <div class="pay-amts">
          <label>${esc(D.owner)}<input class="inp pay-num" type="number" min="0" step="10000" inputmode="numeric" data-act="payamt" data-field="mine" data-list="${listKey}" data-id="${i.id}" value="${i.mine || 0}" aria-label="${esc(D.owner)} 금액"></label>
          <label>${esc(PARTNER)}<input class="inp pay-num" type="number" min="0" step="10000" inputmode="numeric" data-act="payamt" data-field="partner" data-list="${listKey}" data-id="${i.id}" value="${i.partner || 0}" aria-label="${esc(PARTNER)} 금액"></label>
        </div>
        <div class="pay-ko" data-pay-row="${esc(i.id)}">${wonKo(sum)}</div>
      </div>
      ${on ? `<button class="x" type="button" data-act="paydel" data-list="${listKey}" data-id="${i.id}" title="삭제">✕</button>` : ""}
    </li>`;
  }
  function payCard(listKey, title) {
    const on = isEdit(listKey);
    const arr = S[listKey] || [];
    const openItems = arr.filter(i => !i.done);
    const doneItems = arr.filter(i => i.done);
    const tot = payTotals(listKey);
    tot.sum = tot.mine + tot.partner;
    const doneBlock = doneItems.length ? `<details class="pay-done rev-fold" data-list="${listKey}"${payDoneOpen[listKey] ? " open" : ""}>
      <summary>완료 ${doneItems.length}건</summary>
      <ul class="list pay-list">${doneItems.map(i => payRow(listKey, i, on)).join("")}</ul>
    </details>` : "";
    return `<section class="card pay-card">
      <div class="card-h"><h2>${esc(title)}</h2><div class="card-actions"><span class="pill-tag" data-pay-sum="${listKey}">${wonKo(tot.sum)}</span>${editBtn(listKey)}</div></div>
      <div class="pay-totals">
        <div><span>${esc(D.owner)}</span><b data-pay-mine="${listKey}">${wonKo(tot.mine)}</b></div>
        <div><span>${esc(PARTNER)}</span><b data-pay-partner="${listKey}">${wonKo(tot.partner)}</b></div>
        <div><span>합계</span><b data-pay-sum="${listKey}">${wonKo(tot.sum)}</b></div>
      </div>
      <ul class="list pay-list">${openItems.map(i => payRow(listKey, i, on)).join("") || '<li class="sub">진행 중인 분담 항목이 없어요.</li>'}</ul>
      ${doneBlock}
      ${on ? `<form class="row-add" data-form="pay" data-list="${listKey}">
        <input class="inp grow" name="title" placeholder="항목 이름 (예: 스드메)" maxlength="80" required>
        <input class="inp pay-num" type="number" name="mine" min="0" step="10000" inputmode="numeric" placeholder="${esc(D.owner)} 금액" aria-label="${esc(D.owner)} 금액">
        <input class="inp pay-num" type="number" name="partner" min="0" step="10000" inputmode="numeric" placeholder="${esc(PARTNER)} 금액" aria-label="${esc(PARTNER)} 금액">
        <button class="btn" type="submit">추가</button>
      </form>` : `<p class="sub pay-note">금액은 이 브라우저에만 저장돼요. 편집에서 항목을 넣고 지울 수 있어요.</p>`}
    </section>`;
  }
  function timeProgress(target, yearsBack) {
    const start = shiftYmd(target, -yearsBack);
    if (!start || !/^\d{4}-\d{2}-\d{2}$/.test(String(target || ""))) return { pct: 0, start: "" };
    const total = dayNum(target) - dayNum(start);
    const elapsed = dayNum(kst().ymd) - dayNum(start);
    const pct = total <= 0 ? 100 : Math.min(100, Math.max(0, Math.round(elapsed / total * 100)));
    return { pct, start };
  }
  function shiftYmd(ymd, years) {
    const m = String(ymd || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return "";
    const dt = new Date(Date.UTC(+m[1] + years, +m[2] - 1, +m[3]));
    return ymdUTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }
  function progressBlock(label, target, yearsBack) {
    const prog = timeProgress(target, yearsBack);
    const startLabel = (prog.start || "").replace(/-/g, ".");
    return `<div class="progress-label"><span>${label}</span><strong>${prog.pct}%</strong></div>
      <div class="bar"><i style="width:${prog.pct}%"></i></div>
      ${startLabel ? `<p class="sub dday-note">${startLabel}부터 이날까지 지난 비율이에요.</p>` : ""}`;
  }
  function icsBtn() {
    return `<button type="button" class="btn ghost sm" data-act="ics">캘린더 파일</button>`;
  }
  function icsEscape(s) {
    return String(s || "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  }
  function icsFold(line) {
    const enc = new TextEncoder();
    const out = [];
    let rest = line, first = true;
    while (rest) {
      let take = rest.length;
      const limit = first ? 73 : 72;
      while (take > 1 && enc.encode(rest.slice(0, take)).length > limit) take -= 1;
      out.push((first ? "" : " ") + rest.slice(0, take));
      rest = rest.slice(take);
      first = false;
    }
    return out.join("\r\n");
  }
  function icsStamp() {
    return new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  }
  function asYmd(v) {
    const s = String(v || "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    if (/^\d{4}-\d{2}$/.test(s)) return s + "-01";
    return "";
  }
  function icsDate(ymd) { return ymd.replace(/-/g, ""); }
  function nextYmd(ymd) {
    const [y, m, d] = ymd.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + 1));
    return ymdUTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }
  function wallParts(ymd, time, plusHours) {
    const [y, m, d] = ymd.split("-").map(Number);
    const [hh, mm] = String(time || "12:00").split(":").map(n => parseInt(n, 10) || 0);
    const dt = new Date(Date.UTC(y, m - 1, d, hh + (plusHours || 0), mm));
    return ymdUTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()).replace(/-/g, "") + "T" + pad2(dt.getUTCHours()) + pad2(dt.getUTCMinutes()) + "00";
  }
  function vevent(uid, summary, description, start, end, timed) {
    const lines = [
      "BEGIN:VEVENT",
      "UID:" + uid,
      "DTSTAMP:" + icsStamp(),
      timed ? "DTSTART;TZID=Asia/Seoul:" + start : "DTSTART;VALUE=DATE:" + start,
      timed ? "DTEND;TZID=Asia/Seoul:" + end : "DTEND;VALUE=DATE:" + end,
      "SUMMARY:" + icsEscape(summary)
    ];
    if (description) lines.push("DESCRIPTION:" + icsEscape(description));
    lines.push("END:VEVENT");
    return lines;
  }
  function buildIcs(campaigns) {
    const events = [];
    const w = S.wedding || {};
    if (asYmd(w.date)) {
      events.push(vevent("wedding-ceremony@seungmi-dashboard", "결혼식" + (w.venue ? " · " + w.venue : ""), "승미 대시보드", wallParts(w.date, w.time || "12:00", 0), wallParts(w.date, w.time || "12:00", 2), true));
    }
    (S.weddingTodo || []).forEach(item => {
      const ymd = asYmd(item.due);
      if (!ymd || !item.title) return;
      events.push(vevent("wedding-" + item.id + "@seungmi-dashboard", "결혼 준비 · " + item.title, item.done ? "완료" : "", icsDate(ymd), icsDate(nextYmd(ymd)), false));
    });
    const move = S.moveIn || {};
    if (asYmd(move.date)) {
      events.push(vevent("move-in@seungmi-dashboard", "입주" + (move.place ? " · " + move.place : ""), move.note || "승미 대시보드", icsDate(move.date), icsDate(nextYmd(move.date)), false));
    }
    (S.moveTodo || []).forEach(item => {
      const ymd = asYmd(item.due);
      if (!ymd || !item.title) return;
      events.push(vevent("move-" + item.id + "@seungmi-dashboard", "입주 준비 · " + item.title, item.tip || "", icsDate(ymd), icsDate(nextYmd(ymd)), false));
    });
    (campaigns || []).forEach(c => {
      const ymd = asYmd(c && c.reviewDeadline);
      if (!ymd) return;
      const name = String(c.campaign || "체험단").trim();
      let h = 0;
      const key = [c.site, name, ymd].join("|");
      for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
      const desc = [c.site, c.status, c.offer, c.memo].filter(Boolean).join("\n");
      events.push(vevent("camp-" + h.toString(16) + "@seungmi-dashboard", "체험단 마감 · " + name, desc, icsDate(ymd), icsDate(nextYmd(ymd)), false));
    });
    (window.DASH_ICS || []).forEach(fn => { try { (fn(S) || []).forEach(lines => events.push(lines)); } catch (err) {} });
    const zone = ["BEGIN:VTIMEZONE", "TZID:Asia/Seoul", "X-LIC-LOCATION:Asia/Seoul", "BEGIN:STANDARD", "TZOFFSETFROM:+0900", "TZOFFSETTO:+0900", "TZNAME:KST", "DTSTART:19700101T000000", "END:STANDARD", "END:VTIMEZONE"];
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Seungmi Dashboard//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:승미 대시보드", "X-WR-TIMEZONE:Asia/Seoul"].concat(zone, events.flat(), ["END:VCALENDAR"]);
    return lines.map(icsFold).join("\r\n") + "\r\n";
  }
  function saveIcsFile(text) {
    const blob = new Blob([text], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "seungmi-calendar.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  function downloadIcs() {
    const emit = () => saveIcsFile(buildIcs(mergedCampaigns()));
    if (campaignCache || campaignError) { emit(); return; }
    fetch("data/campaigns.json", { cache: "no-store" })
      .then(r => r.ok ? r.json() : { campaigns: [] })
      .then(data => {
        campaignCache = data && Array.isArray(data.campaigns) ? data : { campaigns: [] };
        campaignError = null;
        emit();
      })
      .catch(() => { campaignError = true; emit(); });
  }
  function weddingCountCard() {
    const w = S.wedding, n = daysLeft(w.date), on = isEdit("weddingMeta");
    return `<section class="card"><div class="card-h"><h2>결혼 준비 D-day</h2><div class="card-actions">${icsBtn()}${editBtn("weddingMeta")}</div></div>
      <div class="big">${dday(w.date)}</div>
      ${on ? `<form class="row-add meta-form" data-form="weddingMeta">
        <input class="inp" type="date" name="date" required value="${esc(w.date)}">
        <input class="inp" type="time" name="time" required value="${esc(w.time || "12:00")}">
        <input class="inp grow" name="venue" required value="${esc(w.venue || "")}" placeholder="예식 장소">
        <button class="btn">저장</button></form>`
        : `<div class="sub" style="margin-top:6px">${esc((w.date || "").replace(/-/g, "."))} ${esc(w.time || "")} · ${esc(w.venue || "")}</div>`}
      ${progressBlock("예식일까지", w.date, 1)}
      <div class="info">${n > 0 ? `결혼식까지 ${n}일 남았어요 (약 ${Math.floor(n / 7)}주).` : n === 0 ? "오늘이 결혼식이에요." : "결혼을 축하해요."}</div></section>`;
  }
  function moveCountCard() {
    const m = S.moveIn, n = daysLeft(m.date), pct = clampPct(S.moveBalancePct), on = isEdit("moveMeta");
    const months = n > 0 ? `기준일(${(m.date || "").replace(/-/g, ".")})까지 약 ${Math.round(n / 30.4)}개월 남았어요.` : n === 0 ? "오늘이 입주 기준일이에요." : "입주 기준일을 지났어요.";
    return `<section class="card move-hero">
      <div class="card-h"><h2>입주까지</h2><div class="card-actions"><span class="pill-tag">대략</span>${icsBtn()}${editBtn("moveMeta")}</div></div>
      <div class="big">${dday(m.date)}</div>
      ${on ? `<form class="row-add meta-form" data-form="moveMeta">
        <input class="inp" type="date" name="date" required value="${esc(m.date)}">
        <input class="inp grow" name="note" value="${esc(m.note || "")}" placeholder="입주 메모 (대략적인 날짜 등)">
        <input class="inp grow" name="place" value="${esc(m.place || "")}" placeholder="단지 이름 (동호수는 넣지 마세요)">
        <button class="btn">저장</button></form>`
        : `<div class="sub" style="margin-top:6px">${esc(m.note || "")}</div>`}
      ${progressBlock("입주일까지", m.date, 2)}
      <div class="progress-label"><span>잔금 준비 진행률</span><strong id="balance-pct-label">${pct}%</strong></div>
      <div class="bar"><i id="balance-pct-bar" style="width:${pct}%"></i></div>
      <p class="tagline">오늘도 우리 집에 한 걸음 가까이</p>
      <div class="info">${on ? "" : esc(m.place || "")}${on ? months : (m.place ? "<br>" : "") + months}</div></section>`;
  }
  function pctCard(key, title) {
    const pct = clampPct(S[key]);
    return `<section class="card pct-card" data-pct-key="${key}">
      <div class="card-h"><h2>${esc(title)}</h2></div>
      <div class="big"><span data-pct-num="${key}">${pct}</span><small>%</small></div>
      <div class="bar"><i data-pct-bar="${key}" style="width:${pct}%"></i></div>
      <div class="pct-row">
        <input class="pct-slider" type="range" min="0" max="100" step="1" value="${pct}" data-act="mpct" data-key="${key}" aria-label="${esc(title)}">
        <input class="inp pct-num" type="number" min="0" max="100" step="1" value="${pct}" data-act="mpct" data-key="${key}" aria-label="${esc(title)} 숫자">
      </div>
      <div class="sub">이 막대는 진행률만 저장해요. 분담 금액은 아래 카드에, 이 브라우저에만 남아요.</div></section>`;
  }
  function moveChecklistCard() {
    const base = todoCard("moveTodo", "옵션 · 입주 준비 체크리스트", "move", "moveTodo", true);
    const url = D.cheongyakUrl || "https://cheongyak-after.smik617.chatgpt.site/";
    return base.replace("</section>", `<p class="sub" style="margin:8px 0 0">항목 이름은 청약당첨된 후 사이트의 옵션·입주 준비 목록을 참고했어요. 금액은 넣지 않았어요.</p>
      <div class="move-actions">
        <a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">청약당첨된 후 사이트 열기</a>
      </div>
      <div class="info">체크리스트에는 금액을 넣지 않았어요. 분담 금액은 위 카드에 적으면 이 브라우저에만 저장돼요.</div></section>`);
  }
  function syncPctUI(key, pct) {
    document.querySelectorAll(`[data-pct-num="${key}"]`).forEach(el => { el.textContent = pct; });
    document.querySelectorAll(`[data-pct-bar="${key}"]`).forEach(el => { el.style.width = pct + "%"; });
    document.querySelectorAll(`[data-act="mpct"][data-key="${key}"]`).forEach(el => { if (el !== document.activeElement) el.value = pct; });
    if (key === "moveBalancePct") {
      const lab = document.getElementById("balance-pct-label");
      const bar = document.getElementById("balance-pct-bar");
      if (lab) lab.textContent = pct + "%";
      if (bar) bar.style.width = pct + "%";
    }
  }
  function blogToolsCard() {
    const tools = Array.isArray(D.blogTools) ? D.blogTools : [];
    const buttons = tools.map(tool =>
      `<a class="btn ghost" href="${esc(tool.url)}" target="_blank" rel="noopener noreferrer">${esc(tool.name)}</a>`
    ).join("");
    if (!buttons) return "";
    return `<section class="card"><div class="card-h"><h2>블로그 분석 바로가기</h2></div>
      <div class="move-actions">${buttons}</div>
      <div class="sub" style="margin-top:10px">새 탭에서 열려요. 지수는 각 사이트에서 확인하고, 대시보드에는 넣지 않아요.</div></section>`;
  }


  // ---- market briefing
  let marketCache = null, marketError = null, marketLoading = false;
  const marketOpen = new Set();
  function colorChg(text) {
    return esc(text).replace(/([+-]\s*[\d,.]+(?:%|억|조)?)/g, m => {
      const up = m.trim().charAt(0) === "+";
      return `<span class="${up ? "chg-up" : "chg-down"}">${m}</span>`;
    });
  }
  function formatUpdated(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return esc(iso);
    const p = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
    const g = t => (p.find(x => x.type === t) || {}).value || "";
    return `${g("year")}년 ${g("month")}월 ${g("day")}일 ${g("weekday")} ${g("hour")}:${g("minute")}`.replace("요일", "");
  }
  function loadMarket() {
    if (marketLoading) return;
    marketLoading = true;
    fetch("data/market.json", { cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error("missing"); return r.json(); })
      .then(data => { marketCache = data; marketError = null; })
      .catch(() => { marketError = true; marketCache = null; })
      .finally(() => { marketLoading = false; if (view === "market") render(); });
  }
  function marketView() {
    if (!marketCache && !marketError && !marketLoading) loadMarket();
    if (!marketCache && !marketError) {
      return `<section class="card"><div class="card-h"><h2>시장 브리핑</h2></div><p class="sub">브리핑을 불러오는 중이에요.</p></section>`;
    }
    if (marketError || !marketCache) {
      return `<section class="card"><div class="card-h"><h2>시장 브리핑</h2></div>
        <p class="info">브리핑 파일을 아직 불러오지 못했어요. 잠시 후 다시 열어 보시거나, 저장소의 <code>data/market.json</code>이 있는지 확인해 주세요.</p></section>`;
    }
    const d = marketCache;
    const sections = Array.isArray(d.sections) ? d.sections : [];
    if (!marketOpen.size && sections.length) marketOpen.add(0);
    const cards = sections.map((sec, i) => {
      const open = marketOpen.has(i);
      const items = (sec.items || []).map(it => `<li>${colorChg(it)}</li>`).join("");
      const sources = (sec.sources || []).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label || s.url)}</a>`).join(" · ");
      return `<section class="card market-acc${open ? " open" : ""}">
        <button type="button" class="market-acc-h" data-act="mktog" data-i="${i}" aria-expanded="${open ? "true" : "false"}">
          <h2>${esc(sec.title || "섹션")}</h2><span class="market-caret" aria-hidden="true"></span>
        </button>
        <div class="market-acc-b"${open ? "" : " hidden"}>
          <ul class="market-items">${items || '<li class="sub">내용이 없어요.</li>'}</ul>
          ${sources ? `<div class="market-src">출처 ${sources}</div>` : ""}
        </div></section>`;
    }).join("");
    const updated = formatUpdated(d.updatedAt);
    return `<div class="stack market-page">
      <section class="card market-hero">
        <div class="card-h"><h2>${esc(d.title || "시장 브리핑")}</h2></div>
        ${updated ? `<div class="sub">마지막 업데이트 · ${updated} (Asia/Seoul)</div>` : `<div class="sub">마지막 업데이트 시각이 없어요.</div>`}
      </section>
      <div class="market-grid">${cards || '<section class="card"><p class="sub">표시할 섹션이 없어요.</p></section>'}</div>
      ${d.disclaimer ? `<p class="info market-disc">${esc(d.disclaimer)}</p>` : ""}
    </div>`;
  }

  // ---- views
  const views = {
    home() {
      const part = weekPart(), st = routineStats(part.listKey);
      const sp = S.sponsors.filter(s => s.status === "진행중" || s.status === "지연").length;
      const m = S.revenue.find(r => r.month === curMonth());
      const emptyMsg = st.empty ? `${part.label} 루틴을 아직 만들지 않았어요` : st.next ? `다음: ${esc(st.next.time)} ${esc(st.next.title)}` : "모두 완료";
      const ic = name => `<span class="widget-ic">${icon(name, 16)}</span>`;
      const extra = (window.DASH_MODULES || []).filter(m => m.homeHtml).map(m => m.homeHtml(featureApi())).join("");
      return extra + `<div class="grid home-sum">
        <section class="card"><div class="card-h"><h2>${ic("routine")}오늘 루틴</h2><span class="pill-tag">${part.label}${st.total ? ` · ${st.done}/${st.total}` : ""}</span></div><div class="big">${st.empty ? "—" : st.pct}${st.empty ? "" : "<small>%</small>"}</div>${st.empty ? "" : `<div class="bar"><i style="width:${st.pct}%"></i></div>`}<div class="sub">${emptyMsg}</div></section>
        <section class="card"><div class="card-h"><h2>${ic("wedding")}결혼식</h2><span class="pill-tag">${(S.wedding.date || "").replace(/-/g, ".")}</span></div><div class="big">${dday(S.wedding.date)}</div><div class="sub">${esc(S.wedding.venue || "")}</div></section>
        <section class="card"><div class="card-h"><h2>${ic("move")}입주</h2><span class="pill-tag">${(S.moveIn.date || "").slice(0, 7).replace("-", ".")}경</span></div><div class="big">${dday(S.moveIn.date)}</div><div class="sub">대략 기준일 ${(S.moveIn.date || "").replace(/-/g, ".")}</div></section>
        <section class="card"><div class="card-h"><h2>${ic("blog")}블로그</h2><span class="pill-tag">예시</span></div><div class="big">${sp}<small>건 진행 · 지연</small></div><div class="sub">이번 달 수익 ${m ? won(m.amount) : "아직 입력 없음"}</div></section>
      </div>
      <div class="home-today">${routinePane(part.kind, `오늘의 ${part.label} 루틴`, { full: false })}</div>`;
    },
    routine: () => routineBoard(true),
    blog: () => `<div class="stack">${blogToolsCard()}${campaignSection()}${blogRevenueCard()}${sponsorCard()}</div>`,
    wedding: () => `<div class="stack">${weddingCountCard()}${payCard("weddingPay", "결혼 준비 분담")}${todoCard("weddingTodo", "결혼 준비 체크리스트", "wedding", "weddingTodo", false)}</div>`,
    move: () => `<div class="stack">${moveCountCard()}<div class="pct-grid">${pctCard("moveSavePct", "이번 달 저축 진행률")}${pctCard("moveBalancePct", "잔금 준비 진행률")}</div>${payCard("movePay", "입주 분담")}${moveChecklistCard()}</div>`,
    market: () => marketView()
  };
  (window.DASH_MODULES || []).forEach(mod => {
    if (!mod.id || typeof mod.render !== "function" || mod.nav === false) return;
    views[mod.id] = () => mod.render(featureApi());
  });

  // ---- render & events
  let hashView = (location.hash || "#home").replace(/^#/, "").split("?")[0].split("&")[0];
  let view = hashView || "home";
  if (!views[view]) view = "home";
  let pendingToast = null;
  if (window.DASH_CARDS && DASH_CARDS.consumeLink) {
    const linked = DASH_CARDS.consumeLink(S);
    if (linked && linked.view && views[linked.view]) view = linked.view;
    if (linked && (linked.message || (linked.undoIds && linked.undoIds.length))) save();
    if (linked && linked.message) pendingToast = linked;
  }
  function render() {
    header();
    renderNav();
    document.getElementById("view").innerHTML = views[view]();
  }
  let navIgnoreClick = false;
  document.getElementById("nav").addEventListener("click", e => {
    const pin = e.target.closest(".nav-pin");
    if (pin) { e.preventDefault(); togglePin(pin.dataset.id); return; }
    if (navIgnoreClick) { navIgnoreClick = false; e.preventDefault(); return; }
    const b = e.target.closest(".nav-item, .nav-go"); if (!b) return;
    const id = b.dataset.view;
    if (id === "menu") { setSheet(true); return; }
    if (!id || !views[id]) return;
    view = id; location.hash = view; hideToast(); render();
    const mobileNav = window.matchMedia("(max-width:760px)").matches;
    const shell = document.getElementById("shell");
    if (mobileNav) window.scrollTo(0, 0);
    else if (shell) shell.scrollTo(0, 0);
  });

  // ---- nav drag (pointer events: mouse + touch)
  (function setupNavDrag() {
    const box = document.getElementById("nav-list");
    if (!box) return;
    let drag = null;
    const isTouch = e => e.pointerType === "touch" || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    const horizontal = () => window.matchMedia("(max-width:760px)").matches;
    const clearDrag = e => {
      if (!drag || (e && drag.pointerId !== e.pointerId)) return;
      if (drag.timer) clearTimeout(drag.timer);
      if (drag.started && drag.el) {
        drag.el.classList.remove("dragging");
        box.classList.remove("is-dragging");
        try { drag.el.releasePointerCapture(drag.pointerId); } catch (err) {}
        save();
        if (drag.moved) navIgnoreClick = true;
      }
      drag = null;
    };
    const begin = () => {
      if (!drag || drag.started) return;
      drag.started = true;
      drag.el.classList.add("dragging");
      box.classList.add("is-dragging");
      try { drag.el.setPointerCapture(drag.pointerId); } catch (err) {}
    };
    box.addEventListener("pointerdown", e => {
      if (e.target.closest(".nav-group") || window.matchMedia("(max-width:760px)").matches) return;
      if (e.button != null && e.button !== 0) return;
      if (e.target.closest(".nav-pin")) return;
      const item = e.target.closest(".nav-item");
      if (!item || item.classList.contains("pinned")) return;
      const id = item.dataset.id;
      if (!S.navOrder.includes(id)) return;
      drag = { id, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, el: item, started: false, moved: false, timer: null };
      if (isTouch(e)) drag.timer = setTimeout(begin, 320);
    });
    box.addEventListener("pointermove", e => {
      if (!drag || drag.pointerId !== e.pointerId) return;
      const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY, dist = Math.hypot(dx, dy);
      if (!drag.started) {
        if (drag.timer && dist > 10) { clearTimeout(drag.timer); drag = null; return; }
        if (!drag.timer && dist > 5) begin();
        else return;
      }
      e.preventDefault();
      const unpinned = S.navOrder.slice();
      const point = horizontal() ? e.clientX : e.clientY;
      let target = unpinned.length - 1;
      for (let i = 0; i < unpinned.length; i++) {
        const el = box.querySelector('.nav-item[data-id="' + CSS.escape(unpinned[i]) + '"]');
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const mid = horizontal() ? r.left + r.width / 2 : r.top + r.height / 2;
        if (point < mid) { target = i; break; }
      }
      const from = unpinned.indexOf(drag.id);
      if (from < 0 || from === target) return;
      unpinned.splice(from, 1);
      unpinned.splice(target, 0, drag.id);
      S.navOrder = unpinned;
      drag.moved = true;
      applyNavDom();
    });
    box.addEventListener("pointerup", clearDrag);
    box.addEventListener("pointercancel", clearDrag);
    box.addEventListener("lostpointercapture", e => { if (drag && drag.started) clearDrag(e); });
  })();
  const find = (arr, id) => arr.find(x => x.id === id);
  const root = document.getElementById("view");
  root.addEventListener("toggle", e => {
    const d = e.target;
    if (!d || !d.classList) return;
    if (d.classList.contains("pay-done")) { payDoneOpen[d.dataset.list] = !!d.open; return; }
    if (!d.classList.contains("rev-fold")) return;
    revenueOpen = !!d.open;
  }, true);
  root.addEventListener("change", e => {
    const t = e.target, a = t.dataset.act; if (!a) return;
    if (a === "mpct") return;
    if (a === "rchk") todayChecks()[t.dataset.id] = t.checked;
    else if (a === "tchk") find(S[t.dataset.list], t.dataset.id).done = t.checked;
    else if (a === "rtitle") { const v = t.value.trim(), item = find(S[t.dataset.list], t.dataset.id); if (item && v) item.title = v; }
    else if (a === "rtime") { const v = t.value, item = find(S[t.dataset.list], t.dataset.id); if (item && v) item.time = v; }
    else if (a === "ramt") find(S.revenue, t.dataset.id).amount = Math.max(0, +t.value || 0);
    else if (a === "rmonth") { const v = t.value; if (v) find(S.revenue, t.dataset.id).month = v; }
    else if (a === "sname") { const v = t.value.trim(); if (v) find(S.sponsors, t.dataset.id).name = v; }
    else if (a === "sdue") find(S.sponsors, t.dataset.id).due = t.value;
    else if (a === "ttitle") { const v = t.value.trim(), item = find(S[t.dataset.list], t.dataset.id); if (item && v) item.title = v; }
    else if (a === "tdue") { const item = find(S[t.dataset.list], t.dataset.id); if (item) item.due = t.value.trim(); }
    else if (a === "ttip") { const item = find(S[t.dataset.list], t.dataset.id); if (item) item.tip = t.value.trim(); }
    else if (a === "bname") { const v = t.value.trim(); if (v) S.blogName = v; }
    else if (a === "paychk") { const item = find(S[t.dataset.list], t.dataset.id); if (item) item.done = t.checked; }
    else if (a === "paytitle") { const v = t.value.trim().slice(0, 80), item = find(S[t.dataset.list], t.dataset.id); if (item && v) item.title = v; }
    else if (a === "fx") {
      const res = runFeature("change", t);
      if (!res) return;
      save(); render();
      return;
    }
    else if (a === "campstat") {
      if (!setCampaignStatus(campId(t.dataset.id), t.value)) return;
    }
    else if (a === "calmemoedit") {
      const ymd = t.dataset.ymd, v = t.value.trim().slice(0, 80);
      const items = memoItems(ymd);
      const item = items.find(x => x.id === t.dataset.id);
      if (item) { if (v) item.text = v; else items.splice(items.indexOf(item), 1); }
      setMemoItems(ymd, items);
      calSelected = ymd;
    }
    else return;
    save(); render();
  });
  root.addEventListener("input", e => {
    const t = e.target, a = t.dataset.act;
    if (a === "mpct") {
      const key = t.dataset.key, pct = clampPct(t.value);
      S[key] = pct;
      save();
      syncPctUI(key, pct);
      return;
    }
    if (a !== "payamt") return;
    const list = t.dataset.list;
    if (list !== "weddingPay" && list !== "movePay") return;
    const item = find(S[list], t.dataset.id);
    if (!item) return;
    item[t.dataset.field === "partner" ? "partner" : "mine"] = Math.max(0, Math.round(Number(t.value) || 0));
    save();
    syncPayTotals(list);
  });
  root.addEventListener("click", e => {
    const t = e.target.closest("[data-act]"); if (!t) return;
    const a = t.dataset.act, id = t.dataset.id;
    if (a === "calprev") { calCursor = shiftMonth(calYm(), -1); calSelected = null; }
    else if (a === "calnext") { calCursor = shiftMonth(calYm(), 1); calSelected = null; }
    else if (a === "calday") { calSelected = t.dataset.ymd; }
    else if (a === "calmemodel") {
      const ymd = t.dataset.ymd;
      setMemoItems(ymd, memoItems(ymd).filter(x => x.id !== t.dataset.id));
      calSelected = ymd;
    }
    else if (a === "rcopy") {
      bulkDraft = routineToText();
      bulkMsg = bulkDraft ? "현재 루틴을 입력칸에 넣었어요. 필요하면 복사해서 붙여 쓰세요." : "아직 복사할 루틴이 없어요.";
      if (bulkDraft && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(bulkDraft).catch(() => {});
    }
    else if (a === "mktog") {
      const i = +t.dataset.i;
      if (marketOpen.has(i)) marketOpen.delete(i); else marketOpen.add(i);
    } else if (a === "editsec") {
      const sec = t.dataset.sec;
      if (editAll) { editAll = false; editSec[sec] = false; }
      else editSec[sec] = !editSec[sec];
    } else if (a === "rdel") S[t.dataset.list] = S[t.dataset.list].filter(x => x.id !== id);
    else if (a === "revdel") S.revenue = S.revenue.filter(x => x.id !== id);
    else if (a === "sdel") S.sponsors = S.sponsors.filter(x => x.id !== id);
    else if (a === "tdel") S[t.dataset.list] = S[t.dataset.list].filter(x => x.id !== id);
    else if (a === "sstat") { const s = find(S.sponsors, id); s.status = STAT[(STAT.indexOf(s.status) + 1) % STAT.length]; }
    else if (a === "campfilter") campaignFilter = t.dataset.filter || "all";
    else if (a === "campadd") { campaignModal = "add"; campaignEditKey = ""; }
    else if (a === "campedit") { campaignModal = "edit"; campaignEditKey = campId(id); }
    else if (a === "campclose") {
      if (t.classList.contains("camp-back") && e.target !== t) return;
      closeCampaignModal();
    }
    else if (a === "campdel") {
      if (!confirm("이 체험단을 삭제할까요?")) return;
      if (!deleteCampaignItem(campId(id))) return;
      closeCampaignModal();
    }
    else if (a === "paydel") { if (t.dataset.list === "weddingPay" || t.dataset.list === "movePay") S[t.dataset.list] = S[t.dataset.list].filter(x => x.id !== id); }
    else if (a === "ics") { downloadIcs(); return; }
    else if (a === "fx") {
      const tag = t.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      const res = runFeature("click", t);
      if (res === "silent") { save(); return; }
      if (res) { save(); render(); }
      return;
    }
    else return;
    save(); render();
  });
  root.addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target, n = f.dataset.form, v = Object.fromEntries(new FormData(f));
    if (n === "fx") {
      runFeature("submit", f, v);
      save(); render();
      return;
    }
    if (n === "routine") {
      const key = f.dataset.kind === "weekend" ? "routineWeekend" : "routineWeekday";
      const title = (v.title || "").trim(); if (!title || !v.time) return;
      S[key].push({ id: uid(), time: v.time, title });
    } else if (n === "revenue") { const ex = S.revenue.find(r => r.month === v.month); if (ex) ex.amount = +v.amount; else S.revenue.push({ id: uid(), month: v.month, amount: +v.amount }); }
    else if (n === "sponsor") S.sponsors.push({ id: uid(), name: v.name.trim(), due: v.due || "", status: "대기" });
    else if (n === "wedding") S.weddingTodo.push({ id: uid(), title: v.title.trim(), due: (v.due || "").trim(), done: false });
    else if (n === "move") S.moveTodo.push({ id: uid(), title: v.title.trim(), tip: (v.tip || "").trim(), due: (v.due || "").trim(), done: false });
    else if (n === "weddingMeta") { S.wedding.date = v.date; S.wedding.time = v.time; S.wedding.venue = (v.venue || "").trim(); }
    else if (n === "moveMeta") { S.moveIn.date = v.date; S.moveIn.note = (v.note || "").trim(); S.moveIn.place = (v.place || "").trim(); }
    else if (n === "calmemo") {
      const ymd = f.dataset.ymd || "";
      const title = (v.title || "").trim().slice(0, 80);
      if (ymd && title) {
        setMemoItems(ymd, memoItems(ymd).concat({ id: uid(), text: title }));
        calSelected = ymd;
      }
    }
    else if (n === "pay") {
      const list = f.dataset.list;
      const title = (v.title || "").trim().slice(0, 80);
      if ((list !== "weddingPay" && list !== "movePay") || !title) return;
      S[list].push({ id: uid(), title, mine: Math.max(0, Math.round(Number(v.mine) || 0)), partner: Math.max(0, Math.round(Number(v.partner) || 0)), done: false });
    }
    else if (n === "campaign") {
      if (!saveCampaignItem(campId(f.dataset.id || ""), v)) return;
      closeCampaignModal();
    }
    else if (n === "routineBulk") {
      const res = applyBulkRoutine(v.text || "", v.mode || "replace");
      bulkDraft = v.text || "";
      bulkMsg = res.ok || res.skip ? `${res.ok}줄을 적용했고, ${res.skip}줄은 형식이 맞지 않아 건너뛰었어요.` : "적용할 줄을 찾지 못했어요. 평일 또는 주말로 시작해 주세요.";
    }
    else return;
    save(); render();
  });

  document.getElementById("edit-all").addEventListener("click", () => {
    editAll = !editAll;
    if (editAll) Object.keys(editSec).forEach(k => { editSec[k] = false; });
    render();
  });
  document.getElementById("export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `seungmi-dashboard-${kst().ymd}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  document.getElementById("import-file").addEventListener("change", e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("bad");
        S = migrate(Object.assign(DEFAULT(), data), data);
        save(); render();
        alert("가져오기를 완료했어요. 이 브라우저에만 저장됐어요.");
      } catch (err) {
        alert("가져올 수 없는 파일이에요. JSON인지 확인해 주세요.");
      }
    };
    reader.readAsText(file);
  });
  document.getElementById("reset").addEventListener("click", () => {
    if (confirm("이 브라우저에 저장된 모든 내용을 지우고 처음 상태로 되돌릴까요? 하루 루틴은 빈 목록으로 돌아가요.")) {
      localStorage.removeItem(KEY);
      S = DEFAULT();
      closeCampaignModal();
      editAll = false;
      Object.keys(editSec).forEach(k => { delete editSec[k]; });
      save();
      render();
    }
  });

  const dowooBtn = document.getElementById("dowoo-btn");
  const dowooPanel = document.getElementById("dowoo-panel");
  const dowooForm = document.getElementById("dowoo-form");
  const dowooText = document.getElementById("dowoo-text");
  const dowooOpen = document.getElementById("dowoo-open");
  const dowooAgentUrl = D.dowooUrl || (D.dowooId ? "grokbot://app/v1/agent?id=" + encodeURIComponent(D.dowooId) : "");
  const dowooPromptUrl = text => {
    const id = D.dowooId || "";
    const cleaned = String(text || "").replace(/\r?\n/g, " ").trim().slice(0, 1000);
    return "grokbot://app/v1/prompt?id=" + encodeURIComponent(id) + "&text=" + encodeURIComponent(cleaned);
  };
  const setDowooOpen = open => {
    if (!dowooPanel || !dowooBtn) return;
    dowooPanel.hidden = !open;
    dowooBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open && dowooText) setTimeout(() => dowooText.focus(), 0);
  };
  if (dowooOpen && dowooAgentUrl) dowooOpen.setAttribute("href", dowooAgentUrl);
  if (dowooBtn && dowooPanel) {
    dowooBtn.addEventListener("click", e => {
      e.stopPropagation();
      setDowooOpen(dowooPanel.hidden);
    });
    document.addEventListener("click", e => {
      if (!dowooPanel.hidden && !e.target.closest("#dowoo-fab")) setDowooOpen(false);
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && !dowooPanel.hidden) setDowooOpen(false);
    });
  }
  if (dowooForm) {
    dowooForm.addEventListener("submit", e => {
      e.preventDefault();
      const cleaned = (dowooText && dowooText.value || "").replace(/\r?\n/g, " ").trim().slice(0, 1000);
      if (!cleaned) { if (dowooText) dowooText.focus(); return; }
      window.location.href = dowooPromptUrl(cleaned);
    });
  }

  (function bindChromeScroll() {
    const top = document.querySelector(".top");
    const shell = document.getElementById("shell");
    if (!top || !shell) return;
    const onScroll = () => {
      const mobile = window.matchMedia("(max-width:760px)").matches;
      const y = mobile ? window.scrollY : shell.scrollTop;
      const head = document.querySelector(".page-head");
      const threshold = head ? Math.max(36, head.offsetTop + head.offsetHeight - top.offsetHeight) : 52;
      top.classList.toggle("scrolled", y > threshold);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    shell.addEventListener("scroll", onScroll, { passive: true });
  })();

  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) themeBtn.addEventListener("click", () => {
    S.theme = S.theme === "dark" ? "light" : "dark";
    save();
    applyTheme();
  });
  const sheetBack = document.getElementById("sheet-back");
  if (sheetBack) {
    sheetBack.addEventListener("click", e => {
      if (e.target === sheetBack || e.target.closest("#sheet-close")) { setSheet(false); return; }
      const b = e.target.closest("[data-view]");
      if (!b || !views[b.dataset.view]) return;
      view = b.dataset.view;
      location.hash = view;
      setSheet(false);
      hideToast();
      render();
      window.scrollTo(0, 0);
      const shell = document.getElementById("shell");
      if (shell) shell.scrollTo(0, 0);
    });
  }
  document.addEventListener("keydown", e => {
    const back = document.getElementById("sheet-back");
    if (e.key === "Escape" && back && !back.hidden) setSheet(false);
    if (e.key === "Escape" && campaignModal) { closeCampaignModal(); render(); }
  });
  window.addEventListener("resize", () => renderNav());

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});

  let toastTimer = 0;
  function hideToast() {
    const box = document.getElementById("app-toast");
    if (box) box.hidden = true;
    clearTimeout(toastTimer);
  }
  function showToast(message, undoIds) {
    const box = document.getElementById("app-toast");
    const text = document.getElementById("app-toast-text");
    const undo = document.getElementById("app-toast-undo");
    if (!box || !text) return;
    text.textContent = message || "";
    if (undo) undo.hidden = !(undoIds && undoIds.length);
    box.hidden = !message;
    clearTimeout(toastTimer);
    if (message) toastTimer = setTimeout(hideToast, 4200);
  }
  const toastUndo = document.getElementById("app-toast-undo");
  if (toastUndo) toastUndo.addEventListener("click", () => {
    if (window.DASH_CARDS && DASH_CARDS.undoLast(S)) {
      save();
      render();
      showToast("기록을 되돌렸어요.", []);
    }
  });
  if (pendingToast) showToast(pendingToast.message, pendingToast.undoIds);

  window.DASH_APP = {
    snapshot: () => JSON.parse(JSON.stringify(S)),
    applyShared: (partial, keys) => {
      const incoming = partial && typeof partial === "object" ? partial : {};
      (keys || []).forEach(key => {
        if (Object.prototype.hasOwnProperty.call(incoming, key)) S[key] = JSON.parse(JSON.stringify(incoming[key]));
      });
      S = migrate(S, S);
      save({ remote: true });
      render();
    }
  };
  if (window.DASH_SYNC && DASH_SYNC.bind) DASH_SYNC.bind(window.DASH_APP);

  render();
  setInterval(() => {
    const el = document.activeElement;
    const tag = el && el.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    if (campaignModal) return;
    render();
  }, 60000);
})();
