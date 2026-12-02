(function(){
  const KEY = "seungmi-dashboard-v1";
  const D = window.DASHBOARD_CONFIG;
  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const uid = () => "x" + Math.random().toString(36).slice(2, 9);
  const DEFAULT = () => ({ routine: clone(D.routine), checks: {}, revenue: clone(D.revenue), sponsors: clone(D.sponsors), weddingTodo: clone(D.weddingTodo), moveTodo: clone(D.moveTodo), moveSavePct: 0, moveBalancePct: 0 });
  const clampPct = v => Math.min(100, Math.max(0, Math.round(Number(v) || 0)));
  const LEGACY_MOVE = new Set(["h1", "h2", "h3", "h4"]);
  function migrate(state) {
    const items = Array.isArray(state.moveTodo) ? state.moveTodo : [];
    const onlyLegacy = items.length > 0 && items.every(i => LEGACY_MOVE.has(i.id));
    if (onlyLegacy || items.length === 0) state.moveTodo = clone(D.moveTodo);
    state.moveSavePct = clampPct(state.moveSavePct);
    state.moveBalancePct = clampPct(state.moveBalancePct);
    return state;
  }
  let S;
  try { S = migrate(Object.assign(DEFAULT(), JSON.parse(localStorage.getItem(KEY) || "{}"))); } catch (e) { S = DEFAULT(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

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

  function header() {
    const t = kst(), [y, m, d] = t.ymd.split("-").map(Number);
    const wd = ["일", "월", "화", "수", "목", "금", "토"][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    document.getElementById("date").textContent = `${y}년 ${m}월 ${d}일 ${wd}요일`;
    const h = t.hh, hi = h < 5 ? "늦은 시간이에요" : h < 12 ? "좋은 아침이에요" : h < 18 ? "좋은 오후예요" : "좋은 저녁이에요";
    document.getElementById("greet").textContent = `${D.owner} 님, ${hi} ☀`;
  }

  // ---- routine
  const todayChecks = () => S.checks[kst().ymd] || (S.checks[kst().ymd] = {});
  const sortedRoutine = () => S.routine.slice().sort((a, b) => a.time.localeCompare(b.time));
  function routineStats() {
    const c = todayChecks(), items = S.routine, done = items.filter(i => c[i.id]).length;
    const t = kst(), now = String(t.hh).padStart(2, "0") + ":" + String(t.mm).padStart(2, "0");
    const left = sortedRoutine().filter(i => !c[i.id]);
    const next = left.find(i => i.time >= now) || left[0] || null;
    return { done, total: items.length, pct: items.length ? Math.round(done / items.length * 100) : 0, next };
  }
  function routineCard(full) {
    const st = routineStats(), c = todayChecks();
    const rows = sortedRoutine().map(i => `<li class="${st.next && st.next.id === i.id ? "next" : ""}">
      <input type="checkbox" class="chk" data-act="rchk" data-id="${i.id}" ${c[i.id] ? "checked" : ""}>
      <span class="tm">${esc(i.time)}</span>
      <span class="t ${c[i.id] ? "done" : ""}">${full ? `<input class="edit inp" style="border-color:transparent;padding:6px 10px;width:100%" data-act="rtitle" data-id="${i.id}" value="${esc(i.title)}">` : esc(i.title)}</span>
      ${full ? `<button class="x" data-act="rdel" data-id="${i.id}" title="삭제">✕</button>` : ""}</li>`).join("");
    return `<section class="card"><div class="card-h"><h2>나의 하루 루틴</h2><span class="pill-tag">${st.done} / ${st.total} 완료</span></div>
      <div class="bar"><i style="width:${st.pct}%"></i></div><div class="sub">오늘 ${st.pct}% 달성 · 체크는 날짜별로 따로 저장돼요</div>
      ${st.next ? `<div class="info" style="margin:14px 0;background:var(--accent-soft);border-style:solid;border-color:var(--accent-soft);color:var(--ink)"><b>다음 할 일</b> · ${esc(st.next.time)} ${esc(st.next.title)}</div>` : `<div class="info" style="margin:14px 0">오늘 루틴을 모두 마쳤어요 🎉</div>`}
      <ul class="list">${rows || '<li class="sub">루틴을 추가해 보세요.</li>'}</ul>
      ${full ? `<form class="row-add" data-form="routine"><input class="inp" type="time" name="time" required value="09:00"><input class="inp grow" name="title" placeholder="새 루틴 (예: 영어 공부)" required><button class="btn">추가</button></form>` : ""}</section>`;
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
  function blogRevenueCard() {
    const rev = S.revenue.slice().sort((a, b) => b.month.localeCompare(a.month));
    const total = S.revenue.reduce((a, r) => a + (+r.amount || 0), 0);
    return `<section class="card"><div class="card-h"><h2>월별 수익</h2><span class="pill-tag">예시 데이터</span></div>
      <div class="sub">${esc(D.blogName)} · 누적 ${won(total)}</div>${chart()}
      <div class="tbl-wrap" style="margin-top:16px"><table><thead><tr><th>월</th><th>수익(원)</th><th></th></tr></thead><tbody>
      ${rev.map(r => `<tr><td>${esc(r.month)}</td><td><input class="inp" style="padding:6px 12px;width:130px" type="number" min="0" step="1000" data-act="ramt" data-id="${r.id}" value="${+r.amount || 0}"></td><td><button class="x" data-act="revdel" data-id="${r.id}" title="삭제">✕</button></td></tr>`).join("")}
      </tbody></table></div>
      <form class="row-add" data-form="revenue"><input class="inp" type="month" name="month" required value="${curMonth()}"><input class="inp grow" type="number" name="amount" min="0" step="1000" placeholder="수익 (원)" required><button class="btn">저장</button></form></section>`;
  }
  function sponsorCard() {
    const rows = S.sponsors.slice().sort((a, b) => (a.due || "").localeCompare(b.due || ""));
    return `<section class="card"><div class="card-h"><h2>협찬 · 체험단 현황</h2><span class="pill-tag">${S.sponsors.filter(s => s.status !== "완료").length}건 진행 중</span></div>
      <div class="tbl-wrap"><table><thead><tr><th>이름</th><th>마감</th><th>상태</th><th></th></tr></thead><tbody>
      ${rows.map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.due)}</td><td><button class="badge ${cls(s.status)}" data-act="sstat" data-id="${s.id}" title="눌러서 상태 바꾸기">${esc(s.status)}</button></td><td><button class="x" data-act="sdel" data-id="${s.id}" title="삭제">✕</button></td></tr>`).join("") || '<tr><td colspan="4" class="sub">등록된 협찬이 없어요.</td></tr>'}
      </tbody></table></div><div class="sub" style="margin-top:8px">상태 뱃지를 누르면 대기 → 진행중 → 완료 → 지연 순으로 바뀌어요.</div>
      <form class="row-add" data-form="sponsor"><input class="inp grow" name="name" placeholder="협찬/체험단 이름" required><input class="inp" type="date" name="due"><button class="btn">추가</button></form></section>`;
  }

  // ---- todo lists (wedding / move)
  function todoCard(listKey, title, formName) {
    const arr = S[listKey], done = arr.filter(i => i.done).length;
    const rows = arr.slice().sort((a, b) => (a.due || "9").localeCompare(b.due || "9")).map(i => `<li>
      <input type="checkbox" class="chk" data-act="tchk" data-list="${listKey}" data-id="${i.id}" ${i.done ? "checked" : ""}>
      <span class="t ${i.done ? "done" : ""}">${esc(i.title)}</span><span class="sub">${esc(i.due || "")}</span>
      <button class="x" data-act="tdel" data-list="${listKey}" data-id="${i.id}" title="삭제">✕</button></li>`).join("");
    return `<section class="card"><div class="card-h"><h2>${title}</h2><span class="pill-tag">${done} / ${arr.length} 완료</span></div>
      <div class="bar"><i style="width:${arr.length ? Math.round(done / arr.length * 100) : 0}%"></i></div>
      <ul class="list" style="margin-top:8px">${rows || '<li class="sub">항목을 추가해 보세요.</li>'}</ul>
      <form class="row-add" data-form="${formName}"><input class="inp grow" name="title" placeholder="할 일 추가" required><input class="inp" name="due" placeholder="기한 (예: 2027-01-31)" style="width:170px"><button class="btn">추가</button></form></section>`;
  }
  function weddingCountCard() {
    const w = D.wedding, n = daysLeft(w.date);
    return `<section class="card"><div class="card-h"><h2>결혼 준비 D-day</h2><span class="pill-tag">💍</span></div>
      <div class="big">${dday(w.date)}</div>
      <div class="sub" style="margin-top:6px">${w.date.replace(/-/g, ".")} ${w.time} · ${esc(w.venue)}</div>
      <div class="info">${n > 0 ? `결혼식까지 ${n}일 남았어요 (약 ${Math.floor(n / 7)}주).` : n === 0 ? "오늘이 결혼식이에요! 🎉" : "결혼을 축하해요! 🎉"}</div></section>`;
  }
  function moveCountCard() {
    const m = D.moveIn, n = daysLeft(m.date), pct = clampPct(S.moveBalancePct);
    const months = n > 0 ? `기준일(${m.date.replace(/-/g, ".")})까지 약 ${Math.round(n / 30.4)}개월 남았어요.` : n === 0 ? "오늘이 입주 기준일이에요." : "입주 기준일을 지났어요.";
    return `<section class="card move-hero">
      <div class="card-h"><h2>입주까지</h2><span class="pill-tag">대략</span></div>
      <div class="big">${dday(m.date)}</div>
      <div class="sub" style="margin-top:6px">${esc(m.note)}</div>
      <div class="progress-label"><span>잔금 준비 진행률</span><strong id="balance-pct-label">${pct}%</strong></div>
      <div class="bar"><i id="balance-pct-bar" style="width:${pct}%"></i></div>
      <p class="tagline">오늘도 우리 집에 한 걸음 가까이</p>
      <div class="info">${esc(m.place)}<br>${months}</div></section>`;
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
      <div class="sub">진행률만 이 브라우저에 저장돼요. 금액은 넣지 마세요.</div></section>`;
  }
  function moveChecklistCard() {
    const arr = S.moveTodo, done = arr.filter(i => i.done).length;
    const rows = arr.slice().sort((a, b) => (a.due || "9").localeCompare(b.due || "9")).map(i => `<li>
      <input type="checkbox" class="chk" data-act="tchk" data-list="moveTodo" data-id="${i.id}" ${i.done ? "checked" : ""}>
      <span class="t ${i.done ? "done" : ""}">${esc(i.title)}${i.tip ? `<div class="sub">${esc(i.tip)}</div>` : ""}</span>
      <span class="sub due">${esc((i.due || "").replace(/-/g, "."))}</span>
      <button class="x" data-act="tdel" data-list="moveTodo" data-id="${i.id}" title="삭제">✕</button></li>`).join("");
    const url = D.cheongyakUrl || "https://cheongyak-after.smik617.chatgpt.site/";
    return `<section class="card"><div class="card-h"><h2>옵션 · 입주 준비 체크리스트</h2><span class="pill-tag">${done} / ${arr.length} 완료</span></div>
      <div class="bar"><i style="width:${arr.length ? Math.round(done / arr.length * 100) : 0}%"></i></div>
      <p class="sub" style="margin:8px 0 0">항목 이름은 청약당첨된 후 사이트의 옵션·입주 준비 목록을 참고했어요. 금액은 넣지 않았어요.</p>
      <ul class="list" style="margin-top:8px">${rows || '<li class="sub">항목을 추가해 보세요.</li>'}</ul>
      <form class="row-add" data-form="move"><input class="inp grow" name="title" placeholder="할 일 추가" required><input class="inp" name="due" placeholder="기한 (예: 2028-05)" style="width:170px"><button class="btn">추가</button></form>
      <div class="move-actions">
        <a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">청약당첨된 후 사이트 열기</a>
      </div>
      <div class="info">잔금 목표액·저축액 같은 금액은 공개 주소에 넣지 않아요. 금액은 청약당첨된 후 사이트에서 관리해 주세요.</div></section>`;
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

  // ---- views
  const views = {
    home() {
      const st = routineStats();
      const sp = S.sponsors.filter(s => s.status === "진행중" || s.status === "지연").length;
      const m = S.revenue.find(r => r.month === curMonth());
      return `<div class="grid">
        <section class="card"><div class="card-h"><h2>오늘 루틴</h2><span class="pill-tag">${st.done}/${st.total}</span></div><div class="big">${st.pct}<small>%</small></div><div class="bar"><i style="width:${st.pct}%"></i></div><div class="sub">${st.next ? `다음: ${esc(st.next.time)} ${esc(st.next.title)}` : "모두 완료 🎉"}</div></section>
        <section class="card"><div class="card-h"><h2>결혼식</h2><span class="pill-tag">${D.wedding.date.replace(/-/g, ".")}</span></div><div class="big">${dday(D.wedding.date)}</div><div class="sub">${esc(D.wedding.venue)}</div></section>
        <section class="card"><div class="card-h"><h2>입주</h2><span class="pill-tag">2028.07경</span></div><div class="big">${dday(D.moveIn.date)}</div><div class="sub">대략 기준일 ${D.moveIn.date.replace(/-/g, ".")}</div></section>
        <section class="card"><div class="card-h"><h2>블로그</h2><span class="pill-tag">예시</span></div><div class="big">${sp}<small>건 진행 · 지연</small></div><div class="sub">이번 달 수익 ${m ? won(m.amount) : "아직 입력 없음"}</div></section>
      </div><div class="grid" style="margin-top:20px">${routineCard(false)}${todoCard("weddingTodo", "결혼 준비 체크리스트", "wedding")}</div>`;
    },
    routine: () => `<div class="stack">${routineCard(true)}</div>`,
    blog: () => `<div class="stack">${blogToolsCard()}<div class="grid">${blogRevenueCard()}${sponsorCard()}</div></div>`,
    wedding: () => `<div class="stack">${weddingCountCard()}${todoCard("weddingTodo", "결혼 준비 체크리스트", "wedding")}</div>`,
    move: () => `<div class="stack">${moveCountCard()}<div class="pct-grid">${pctCard("moveSavePct", "이번 달 저축 진행률")}${pctCard("moveBalancePct", "잔금 준비 진행률")}</div>${moveChecklistCard()}</div>`
  };

  // ---- render & events
  let view = (location.hash || "#home").slice(1);
  if (!views[view]) view = "home";
  function render() {
    header();
    document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === view));
    document.getElementById("view").innerHTML = views[view]();
  }
  document.getElementById("nav").addEventListener("click", e => {
    const b = e.target.closest(".nav-item"); if (!b) return;
    view = b.dataset.view; location.hash = view; render(); window.scrollTo(0, 0);
  });
  const find = (arr, id) => arr.find(x => x.id === id);
  const root = document.getElementById("view");
  root.addEventListener("change", e => {
    const t = e.target, a = t.dataset.act; if (!a) return;
    if (a === "mpct") return;
    if (a === "rchk") todayChecks()[t.dataset.id] = t.checked;
    else if (a === "tchk") find(S[t.dataset.list], t.dataset.id).done = t.checked;
    else if (a === "rtitle") { const v = t.value.trim(); if (v) find(S.routine, t.dataset.id).title = v; }
    else if (a === "ramt") find(S.revenue, t.dataset.id).amount = Math.max(0, +t.value || 0);
    save(); render();
  });
  root.addEventListener("input", e => {
    const t = e.target, a = t.dataset.act;
    if (a !== "mpct") return;
    const key = t.dataset.key, pct = clampPct(t.value);
    S[key] = pct;
    save();
    syncPctUI(key, pct);
  });
  root.addEventListener("click", e => {
    const t = e.target.closest("[data-act]"); if (!t) return;
    const a = t.dataset.act, id = t.dataset.id;
    if (a === "rdel") S.routine = S.routine.filter(x => x.id !== id);
    else if (a === "revdel") S.revenue = S.revenue.filter(x => x.id !== id);
    else if (a === "sdel") S.sponsors = S.sponsors.filter(x => x.id !== id);
    else if (a === "tdel") S[t.dataset.list] = S[t.dataset.list].filter(x => x.id !== id);
    else if (a === "sstat") { const s = find(S.sponsors, id); s.status = STAT[(STAT.indexOf(s.status) + 1) % STAT.length]; }
    else return;
    save(); render();
  });
  root.addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target, n = f.dataset.form, v = Object.fromEntries(new FormData(f));
    if (n === "routine") S.routine.push({ id: uid(), time: v.time, title: v.title.trim() });
    else if (n === "revenue") { const ex = S.revenue.find(r => r.month === v.month); if (ex) ex.amount = +v.amount; else S.revenue.push({ id: uid(), month: v.month, amount: +v.amount }); }
    else if (n === "sponsor") S.sponsors.push({ id: uid(), name: v.name.trim(), due: v.due || "", status: "대기" });
    else if (n === "wedding") S.weddingTodo.push({ id: uid(), title: v.title.trim(), due: (v.due || "").trim(), done: false });
    else if (n === "move") S.moveTodo.push({ id: uid(), title: v.title.trim(), due: (v.due || "").trim(), done: false });
    save(); render();
  });
  document.getElementById("reset").addEventListener("click", () => {
    if (confirm("이 브라우저에 저장된 모든 내용을 지우고 처음(예시) 상태로 되돌릴까요?")) { localStorage.removeItem(KEY); S = DEFAULT(); render(); }
  });
  render();
  setInterval(() => { if (!document.activeElement || document.activeElement.tagName !== "INPUT") render(); }, 60000);
})();
