(function(){
  const KEY = "seungmi-dashboard-v1";
  const D = window.DASHBOARD_CONFIG;
  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const uid = () => "x" + Math.random().toString(36).slice(2, 9);
  const OLD_ROUTINE_IDS = new Set(["r1", "r2", "r3", "r4", "r5", "r6", "r7"]);
  const DEFAULT = () => ({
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
    blogName: D.blogName
  });
  const clampPct = v => Math.min(100, Math.max(0, Math.round(Number(v) || 0)));
  const LEGACY_MOVE = new Set(["h1", "h2", "h3", "h4"]);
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
    return state;
  }
  let S;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    S = migrate(Object.assign(DEFAULT(), raw || {}), raw);
  } catch (e) { S = DEFAULT(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  let editAll = false;
  const editSec = {};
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
    document.getElementById("date").textContent = `${y}년 ${m}월 ${d}일 ${wd}요일`;
    const h = t.hh, hi = h < 5 ? "늦은 시간이에요" : h < 12 ? "좋은 아침이에요" : h < 18 ? "좋은 오후예요" : "좋은 저녁이에요";
    document.getElementById("greet").textContent = `${D.owner} 님, ${hi} ☀`;
    const b = document.getElementById("edit-all");
    if (b) {
      b.textContent = editAll ? "편집 마치기" : "전체 편집";
      b.classList.toggle("ghost", !editAll);
    }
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
      <button class="btn" type="submit">+ 추가</button>
    </form>`;
    return `<section class="card routine-pane ${kind}${today ? " is-today" : ""}">
      <div class="card-h"><h2>${title}</h2><div class="card-actions">${today ? '<span class="pill-tag">오늘</span>' : ""}<span class="pill-tag">${st.total ? `${st.done} / ${st.total} 완료` : "비어 있음"}</span>${full ? "" : editBtn(sec)}</div></div>
      ${st.total ? `<div class="bar"><i style="width:${st.pct}%"></i></div><div class="sub">오늘 ${st.pct}% 달성 · 체크는 날짜별로 따로 저장돼요</div>` : ""}
      ${today && st.next ? `<div class="info next-info"><b>다음 할 일</b> · ${esc(st.next.time)} ${esc(st.next.title)}</div>` : today && st.total && !st.next ? `<div class="info">오늘 루틴을 모두 마쳤어요 🎉</div>` : ""}
      <ul class="list">${rows || empty}</ul>
      ${(full || editing || !st.total) ? addForm : ""}</section>`;
  }
  function routineBoard(full) {
    return `<div class="routine-split">${routinePane("weekday", "평일 루틴", { full })}${routinePane("weekend", "주말 루틴", { full })}</div>`;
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
    const on = isEdit("revenue");
    const rev = S.revenue.slice().sort((a, b) => b.month.localeCompare(a.month));
    const total = S.revenue.reduce((a, r) => a + (+r.amount || 0), 0);
    return `<section class="card"><div class="card-h"><h2>월별 수익</h2><div class="card-actions"><span class="pill-tag">예시 데이터</span>${editBtn("revenue")}</div></div>
      <div class="sub">${on ? `<input class="inp edit-inline" data-act="bname" value="${esc(S.blogName)}" placeholder="블로그 이름">` : esc(S.blogName)} · 누적 ${won(total)}</div>${chart()}
      <div class="tbl-wrap" style="margin-top:16px"><table><thead><tr><th>월</th><th>수익(원)</th>${on ? "<th></th>" : ""}</tr></thead><tbody>
      ${rev.map(r => `<tr><td>${on ? `<input class="inp" type="month" data-act="rmonth" data-id="${r.id}" value="${esc(r.month)}">` : esc(r.month)}</td>
        <td>${on ? `<input class="inp" style="padding:6px 12px;width:130px" type="number" min="0" step="1000" data-act="ramt" data-id="${r.id}" value="${+r.amount || 0}">` : won(r.amount)}</td>
        ${on ? `<td><button class="x" data-act="revdel" data-id="${r.id}" title="삭제">✕</button></td>` : ""}</tr>`).join("") || '<tr><td colspan="3" class="sub">아직 수익 기록이 없어요.</td></tr>'}
      </tbody></table></div>
      ${on ? `<form class="row-add" data-form="revenue"><input class="inp" type="month" name="month" required value="${curMonth()}"><input class="inp grow" type="number" name="amount" min="0" step="1000" placeholder="수익 (원)" required><button class="btn">저장</button></form>` : ""}</section>`;
  }
  function sponsorCard() {
    const on = isEdit("sponsors");
    const rows = S.sponsors.slice().sort((a, b) => (a.due || "").localeCompare(b.due || ""));
    return `<section class="card"><div class="card-h"><h2>협찬 · 체험단 현황</h2><div class="card-actions"><span class="pill-tag">${S.sponsors.filter(s => s.status !== "완료").length}건 진행 중</span>${editBtn("sponsors")}</div></div>
      <div class="tbl-wrap"><table><thead><tr><th>이름</th><th>마감</th><th>상태</th>${on ? "<th></th>" : ""}</tr></thead><tbody>
      ${rows.map(s => `<tr>
        <td>${on ? `<input class="inp edit-inline" data-act="sname" data-id="${s.id}" value="${esc(s.name)}">` : esc(s.name)}</td>
        <td>${on ? `<input class="inp" type="date" data-act="sdue" data-id="${s.id}" value="${esc(s.due || "")}">` : esc(s.due || "")}</td>
        <td><button class="badge ${cls(s.status)}" data-act="sstat" data-id="${s.id}" title="눌러서 상태 바꾸기">${esc(s.status)}</button></td>
        ${on ? `<td><button class="x" data-act="sdel" data-id="${s.id}" title="삭제">✕</button></td>` : ""}</tr>`).join("") || '<tr><td colspan="4" class="sub">등록된 협찬이 없어요.</td></tr>'}
      </tbody></table></div>
      <div class="sub" style="margin-top:8px">상태 뱃지를 누르면 대기 → 진행중 → 완료 → 지연 순으로 바뀌어요.</div>
      ${on ? `<form class="row-add" data-form="sponsor"><input class="inp grow" name="name" placeholder="협찬/체험단 이름" required><input class="inp" type="date" name="due"><button class="btn">추가</button></form>` : ""}</section>`;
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
  function weddingCountCard() {
    const w = S.wedding, n = daysLeft(w.date), on = isEdit("weddingMeta");
    return `<section class="card"><div class="card-h"><h2>결혼 준비 D-day</h2><div class="card-actions"><span class="pill-tag">💍</span>${editBtn("weddingMeta")}</div></div>
      <div class="big">${dday(w.date)}</div>
      ${on ? `<form class="row-add meta-form" data-form="weddingMeta">
        <input class="inp" type="date" name="date" required value="${esc(w.date)}">
        <input class="inp" type="time" name="time" required value="${esc(w.time || "12:00")}">
        <input class="inp grow" name="venue" required value="${esc(w.venue || "")}" placeholder="예식 장소">
        <button class="btn">저장</button></form>`
        : `<div class="sub" style="margin-top:6px">${esc((w.date || "").replace(/-/g, "."))} ${esc(w.time || "")} · ${esc(w.venue || "")}</div>`}
      <div class="info">${n > 0 ? `결혼식까지 ${n}일 남았어요 (약 ${Math.floor(n / 7)}주).` : n === 0 ? "오늘이 결혼식이에요! 🎉" : "결혼을 축하해요! 🎉"}</div></section>`;
  }
  function moveCountCard() {
    const m = S.moveIn, n = daysLeft(m.date), pct = clampPct(S.moveBalancePct), on = isEdit("moveMeta");
    const months = n > 0 ? `기준일(${(m.date || "").replace(/-/g, ".")})까지 약 ${Math.round(n / 30.4)}개월 남았어요.` : n === 0 ? "오늘이 입주 기준일이에요." : "입주 기준일을 지났어요.";
    return `<section class="card move-hero">
      <div class="card-h"><h2>입주까지</h2><div class="card-actions"><span class="pill-tag">대략</span>${editBtn("moveMeta")}</div></div>
      <div class="big">${dday(m.date)}</div>
      ${on ? `<form class="row-add meta-form" data-form="moveMeta">
        <input class="inp" type="date" name="date" required value="${esc(m.date)}">
        <input class="inp grow" name="note" value="${esc(m.note || "")}" placeholder="입주 메모 (대략적인 날짜 등)">
        <input class="inp grow" name="place" value="${esc(m.place || "")}" placeholder="단지 이름 (동호수는 넣지 마세요)">
        <button class="btn">저장</button></form>`
        : `<div class="sub" style="margin-top:6px">${esc(m.note || "")}</div>`}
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
      <div class="sub">진행률만 이 브라우저에 저장돼요. 금액은 넣지 마세요.</div></section>`;
  }
  function moveChecklistCard() {
    const base = todoCard("moveTodo", "옵션 · 입주 준비 체크리스트", "move", "moveTodo", true);
    const url = D.cheongyakUrl || "https://cheongyak-after.smik617.chatgpt.site/";
    return base.replace("</section>", `<p class="sub" style="margin:8px 0 0">항목 이름은 청약당첨된 후 사이트의 옵션·입주 준비 목록을 참고했어요. 금액은 넣지 않았어요.</p>
      <div class="move-actions">
        <a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">청약당첨된 후 사이트 열기</a>
      </div>
      <div class="info">잔금 목표액·저축액 같은 금액은 공개 주소에 넣지 않아요. 금액은 청약당첨된 후 사이트에서 관리해 주세요.</div></section>`);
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
      const part = weekPart(), st = routineStats(part.listKey);
      const sp = S.sponsors.filter(s => s.status === "진행중" || s.status === "지연").length;
      const m = S.revenue.find(r => r.month === curMonth());
      const emptyMsg = st.empty ? `${part.label} 루틴을 아직 만들지 않았어요` : st.next ? `다음: ${esc(st.next.time)} ${esc(st.next.title)}` : "모두 완료 🎉";
      return `<div class="grid home-sum">
        <section class="card"><div class="card-h"><h2>오늘 루틴</h2><span class="pill-tag">${part.label}${st.total ? ` · ${st.done}/${st.total}` : ""}</span></div><div class="big">${st.empty ? "—" : st.pct}${st.empty ? "" : "<small>%</small>"}</div>${st.empty ? "" : `<div class="bar"><i style="width:${st.pct}%"></i></div>`}<div class="sub">${emptyMsg}</div></section>
        <section class="card"><div class="card-h"><h2>결혼식</h2><span class="pill-tag">${(S.wedding.date || "").replace(/-/g, ".")}</span></div><div class="big">${dday(S.wedding.date)}</div><div class="sub">${esc(S.wedding.venue || "")}</div></section>
        <section class="card"><div class="card-h"><h2>입주</h2><span class="pill-tag">${(S.moveIn.date || "").slice(0, 7).replace("-", ".")}경</span></div><div class="big">${dday(S.moveIn.date)}</div><div class="sub">대략 기준일 ${(S.moveIn.date || "").replace(/-/g, ".")}</div></section>
        <section class="card"><div class="card-h"><h2>블로그</h2><span class="pill-tag">예시</span></div><div class="big">${sp}<small>건 진행 · 지연</small></div><div class="sub">이번 달 수익 ${m ? won(m.amount) : "아직 입력 없음"}</div></section>
      </div>
      <div class="home-today">${routinePane(part.kind, `오늘의 ${part.label} 루틴`, { full: false })}</div>`;
    },
    routine: () => routineBoard(true),
    blog: () => `<div class="stack">${blogToolsCard()}<div class="grid">${blogRevenueCard()}${sponsorCard()}</div></div>`,
    wedding: () => `<div class="stack">${weddingCountCard()}${todoCard("weddingTodo", "결혼 준비 체크리스트", "wedding", "weddingTodo", false)}</div>`,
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
    else return;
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
    if (a === "editsec") {
      const sec = t.dataset.sec;
      if (editAll) { editAll = false; editSec[sec] = false; }
      else editSec[sec] = !editSec[sec];
    } else if (a === "rdel") S[t.dataset.list] = S[t.dataset.list].filter(x => x.id !== id);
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
      editAll = false;
      Object.keys(editSec).forEach(k => { delete editSec[k]; });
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

  render();
  setInterval(() => {
    const el = document.activeElement;
    const tag = el && el.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    render();
  }, 60000);
})();
