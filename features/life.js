(function (G) {
  const DASH = G.DASH;
  const num = v => Math.max(0, Math.round(Number(String(v || "").replace(/[^\d]/g, "")) || 0));

  function streakOf(log, today) {
    const has = ymd => !!(log && log[ymd]);
    let cursor = has(today) ? today : DASH.addDays(today, -1);
    if (!has(cursor) && cursor !== today) return 0;
    if (!has(today) && !has(cursor)) return 0;
    let n = 0;
    while (has(cursor)) { n += 1; cursor = DASH.addDays(cursor, -1); }
    return n;
  }

  const habits = {
    id: "habits",
    nav: false,
    defaults() {
      return {
        habits: [
          { id: "h-vitamin", name: "영양제", example: true },
          { id: "h-move", name: "운동", example: true },
          { id: "h-water", name: "물 마시기", example: true }
        ],
        habitLog: {}
      };
    },
    normalize(state) {
      if (!Array.isArray(state.habits)) state.habits = this.defaults().habits;
      state.habits = state.habits.filter(x => x && x.name).map(x => ({
        id: String(x.id || DASH.uid()),
        name: String(x.name).trim().slice(0, 24),
        example: !!x.example
      }));
      const ids = new Set(state.habits.map(h => h.id));
      const src = state.habitLog && typeof state.habitLog === "object" ? state.habitLog : {};
      const log = {};
      Object.keys(src).forEach(id => {
        if (!ids.has(id) || !src[id] || typeof src[id] !== "object") return;
        log[id] = {};
        Object.keys(src[id]).forEach(ymd => { if (/^\d{4}-\d{2}-\d{2}$/.test(ymd) && src[id][ymd]) log[id][ymd] = true; });
      });
      state.habitLog = log;
    },
    homeHtml(api) {
      const S = api.S;
      const today = DASH.kst().ymd;
      const rows = (S.habits || []).map(h => {
        const log = (S.habitLog || {})[h.id] || {};
        const on = !!log[today];
        const streak = streakOf(log, today);
        const dots = [];
        for (let i = 6; i >= 0; i--) {
          const ymd = DASH.addDays(today, -i);
          dots.push(`<i class="streak-dot${log[ymd] ? " on" : ""}${ymd === today ? " today" : ""}" title="${ymd}"></i>`);
        }
        return `<li class="streak-row">
          <button type="button" class="chk streak-hit${on ? " on" : ""}" data-act="fx" data-mod="habits" data-op="check" data-id="${h.id}" aria-pressed="${on ? "true" : "false"}" aria-label="${DASH.esc(h.name)} 오늘 완료"></button>
          <div class="pay-main">
            ${api.isEdit("habits") ? `<input class="inp edit-inline" data-act="fx" data-mod="habits" data-op="rename" data-id="${h.id}" value="${DASH.esc(h.name)}" maxlength="24">` : `<div class="t">${DASH.esc(h.name)} ${DASH.ex(h)}</div>`}
            <div class="streak-meta"><b>${streak}일 연속</b><span class="streak-dots">${dots.join("")}</span></div>
          </div>
          ${api.isEdit("habits") ? `<button class="x" type="button" data-act="fx" data-mod="habits" data-op="del" data-id="${h.id}">✕</button>` : ""}
        </li>`;
      }).join("");
      return `<section class="card streak-card">
        <div class="card-h"><h2>오늘의 습관</h2><div class="card-actions">${api.editBtn("habits")}</div></div>
        <p class="sub">한 번 누르면 오늘 완료예요. 연속 일수는 한국 시간 기준이고, 점은 최근 7일이에요.</p>
        <ul class="list streak-list">${rows || '<li class="sub">습관을 추가해 보세요.</li>'}</ul>
        ${api.isEdit("habits") ? `<form class="row-add" data-form="fx" data-mod="habits" data-op="add"><input class="inp grow" name="name" maxlength="24" placeholder="습관 이름" required><button class="btn" type="submit">추가</button></form>` : ""}
      </section>`;
    },
    handle(kind, el, api, v) {
      const S = api.S;
      const op = el.dataset.op;
      if (op === "check") {
        const id = el.dataset.id;
        const today = DASH.kst().ymd;
        if (!S.habitLog[id]) S.habitLog[id] = {};
        if (S.habitLog[id][today]) delete S.habitLog[id][today];
        else S.habitLog[id][today] = true;
      } else if (op === "rename") {
        const h = S.habits.find(x => x.id === el.dataset.id);
        const name = (el.value || "").trim().slice(0, 24);
        if (h && name) { h.name = name; h.example = false; }
      } else if (op === "del") {
        S.habits = S.habits.filter(h => h.id !== el.dataset.id);
        delete S.habitLog[el.dataset.id];
      } else if (op === "add" && v) {
        const name = (v.name || "").trim().slice(0, 24);
        if (!name) return false;
        S.habits.push({ id: DASH.uid(), name, example: false });
      } else return false;
      return true;
    }
  };

  const ZONES = { cold: ["냉장", 7], freeze: ["냉동", 30], room: ["상온", 14] };
  const MENUS = [
    { name: "계란찜", needs: ["계란"], steps: "계란에 물을 조금 넣고 약하게 익혀요." },
    { name: "계란말이", needs: ["계란"], steps: "계란을 풀어 팬에 돌돌 말아요." },
    { name: "두부조림", needs: ["두부"], steps: "간장과 대파로 윤기 나게 졸여요." },
    { name: "된장찌개", needs: ["두부"], any: ["애호박", "양파", "감자", "버섯"], steps: "된장에 두부와 채소를 넣어 끓여요." },
    { name: "애호박볶음", needs: ["애호박"], steps: "소금이나 굴소스로 짧게 볶아요." },
    { name: "애호박전", needs: ["애호박", "계란"], steps: "부침가루 없이 계란 옷을 입혀 부쳐요." },
    { name: "김치찌개", needs: ["김치"], any: ["두부", "돼지고기", "대파"], steps: "김치와 두부, 파를 넣고 끓여요." },
    { name: "김치볶음밥", needs: ["김치"], any: ["계란", "밥"], steps: "김치와 밥을 볶고 계란을 올려요." },
    { name: "감자조림", needs: ["감자"], steps: "간장과 물엿으로 윤기 나게 졸여요." },
    { name: "버섯볶음", needs: ["버섯"], steps: "마늘과 간장에 센 불로 볶아요." },
    { name: "시금치무침", needs: ["시금치"], steps: "데쳐서 간장, 마늘, 참기름에 무쳐요." },
    { name: "콩나물국", needs: ["콩나물"], steps: "국간장, 마늘, 파로 맑게 끓여요." },
    { name: "오이무침", needs: ["오이"], steps: "소금에 절여 식초와 고춧가루로 무쳐요." },
    { name: "야채볶음", needs: ["양파"], any: ["애호박", "당근", "버섯"], steps: "손질한 채소를 함께 볶아요." },
    { name: "계란국", needs: ["계란"], steps: "끓는 국에 계란을 풀어 넣어요." }
  ];

  function hasIng(names, key) {
    return names.some(n => n.includes(key) || key.includes(n));
  }
  function suggest(names) {
    return MENUS.filter(menu => menu.needs.every(k => hasIng(names, k)) && (!menu.any || menu.any.some(k => hasIng(names, k)))).slice(0, 4);
  }

  const fridge = {
    id: "fridge",
    label: "냉장고 관리",
    ui: { zone: "all" },
    defaults() {
      const today = DASH.kst().ymd;
      return {
        fridge: [
          { id: "f1", name: "(예시) 두부", zone: "cold", expiry: DASH.addDays(today, 2), eat: false, example: true },
          { id: "f2", name: "(예시) 애호박", zone: "cold", expiry: DASH.addDays(today, 4), eat: false, example: true },
          { id: "f3", name: "(예시) 계란", zone: "cold", expiry: DASH.addDays(today, 10), eat: true, example: true },
          { id: "f4", name: "(예시) 만두", zone: "freeze", expiry: DASH.addDays(today, 20), eat: false, example: true }
        ]
      };
    },
    normalize(state) {
      if (!Array.isArray(state.fridge)) state.fridge = this.defaults().fridge;
      state.fridge = state.fridge.filter(x => x && x.name).map(x => ({
        id: String(x.id || DASH.uid()),
        name: String(x.name).trim().slice(0, 24),
        zone: ZONES[x.zone] ? x.zone : "cold",
        expiry: /^\d{4}-\d{2}-\d{2}$/.test(x.expiry || "") ? x.expiry : DASH.addDays(DASH.kst().ymd, 7),
        eat: !!x.eat,
        example: !!x.example
      }));
    },
    render(api) {
      const S = api.S;
      const all = S.fridge || [];
      const soon = all.filter(i => DASH.daysLeft(i.expiry) <= 3);
      const eatN = all.filter(i => i.eat).length;
      const rows = all.filter(i => this.ui.zone === "all" ? true : this.ui.zone === "soon" ? DASH.daysLeft(i.expiry) <= 3 : i.zone === this.ui.zone);
      const pool = all.filter(i => i.eat);
      const basis = pool.length ? pool : soon.length ? soon : all;
      const menus = suggest(basis.map(i => i.name.replace("(예시) ", "")));
      return `<div class="stack"><section class="card">
        <div class="card-h"><h2>냉장고</h2></div>
        <div class="pay-totals">
          <div><span>보관</span><b>${all.length}개</b></div>
          <div><span>임박 D-3</span><b>${soon.length}개</b></div>
          <div><span>오늘 먹기</span><b>${eatN}개</b></div>
        </div>
        <form class="row-add" data-form="fx" data-mod="fridge" data-op="bulk">
          <select class="inp" name="zone" aria-label="보관 구역">
            <option value="cold">냉장 7일</option>
            <option value="freeze">냉동 30일</option>
            <option value="room">상온 14일</option>
          </select>
          <input class="inp" type="date" name="expiry" aria-label="소비기한 직접 입력">
          <textarea class="inp grow bulk-area" name="names" rows="2" placeholder="두부, 애호박, 계란" required></textarea>
          <button class="btn" type="submit">넣기</button>
        </form>
        ${DASH.segment("fridge", "zone", this.ui.zone, [["all", "전체"], ["soon", "임박"], ["cold", "냉장"], ["freeze", "냉동"], ["room", "상온"]])}
        <ul class="list">${rows.map(i => `<li>
          <button type="button" class="chk streak-hit${i.eat ? " on" : ""}" data-act="fx" data-mod="fridge" data-op="eat" data-id="${i.id}" aria-pressed="${i.eat ? "true" : "false"}" aria-label="오늘 먹기"></button>
          <span class="t">${DASH.esc(i.name)} ${DASH.ex(i)} <span class="pill-tag">${ZONES[i.zone][0]}</span> ${DASH.flag(i.expiry)}</span>
          <button class="btn ghost sm" type="button" data-act="fx" data-mod="fridge" data-op="used" data-id="${i.id}">소비 완료</button>
          <button class="x" type="button" data-act="fx" data-mod="fridge" data-op="del" data-id="${i.id}">✕</button>
        </li>`).join("") || '<li class="sub">이 칸이 비어 있어요.</li>'}</ul>
        <div class="info">
          <b>반찬·메뉴</b>
          <p class="sub">${pool.length ? "오늘 먹기로 고른 재료" : soon.length ? "임박한 재료" : "보관 중인 재료"}로 바로 만들 수 있는 집밥이에요.</p>
          <ul class="market-items">${menus.map(m => `<li><b>${DASH.esc(m.name)}</b> · ${DASH.esc(m.steps)}</li>`).join("") || "<li>재료를 더 넣으면 조합이 생겨요.</li>"}</ul>
        </div>
      </section></div>`;
    },
    handle(kind, el, api, v) {
      const S = api.S;
      const op = el.dataset.op;
      if (op === "zone") this.ui.zone = el.dataset.val || "all";
      else if (op === "eat") {
        const item = S.fridge.find(i => i.id === el.dataset.id);
        if (item) item.eat = !item.eat;
      } else if (op === "used" || op === "del") S.fridge = S.fridge.filter(i => i.id !== el.dataset.id);
      else if (op === "bulk" && v) {
        const zone = ZONES[v.zone] ? v.zone : "cold";
        const expiry = /^\d{4}-\d{2}-\d{2}$/.test(v.expiry || "") ? v.expiry : DASH.addDays(DASH.kst().ymd, ZONES[zone][1]);
        String(v.names || "").split(/[\n,，]+/).map(s => s.trim().slice(0, 24)).filter(Boolean).forEach(name => {
          S.fridge.push({ id: DASH.uid(), name, zone, expiry, eat: false, example: false });
        });
      } else return false;
      return true;
    }
  };

  const BEAUTY = [["all", "전체"], ["cosmetic", "화장품"], ["pill", "영양제"], ["kitchen", "주방·세제"], ["clean", "청소용품"], ["other", "기타 생필품"]];
  const BEAUTY_LEGACY = { skin: "cosmetic", makeup: "cosmetic" };
  const beautyCat = value => {
    const id = BEAUTY_LEGACY[value] || value;
    return BEAUTY.some(c => c[0] === id && id !== "all") ? id : "other";
  };
  const beautyMonths = value => [3, 6, 12, 24].includes(+value) ? +value : 0;
  const beauty = {
    id: "beauty",
    label: "집안 소비재",
    ui: { cat: "all" },
    defaults() {
      const today = DASH.kst().ymd;
      const due = days => DASH.addDays(today, days);
      const open = (days, months) => DASH.addMonths(due(days), -months);
      return {
        beauty: [
          { id: "u1", name: "(예시) 선크림", cat: "cosmetic", opened: open(12, 6), months: 6, expiry: due(12), example: true },
          { id: "u2", name: "(예시) 비타민", cat: "pill", opened: today, months: 12, expiry: DASH.addMonths(today, 12), example: true },
          { id: "u3", name: "(예시) 주방세제", cat: "kitchen", opened: open(18, 12), months: 12, expiry: due(18), example: true },
          { id: "u4", name: "(예시) 욕실 세정제", cat: "clean", opened: open(21, 3), months: 3, expiry: due(21), example: true }
        ]
      };
    },
    normalize(state) {
      if (!Array.isArray(state.beauty)) state.beauty = this.defaults().beauty;
      state.beauty = state.beauty.filter(x => x && x.name).map(x => {
        const opened = /^\d{4}-\d{2}-\d{2}$/.test(x.opened || "") ? x.opened : DASH.kst().ymd;
        const months = beautyMonths(x.months);
        return {
          id: String(x.id || DASH.uid()),
          name: String(x.name).trim().slice(0, 40),
          cat: beautyCat(x.cat),
          opened,
          months,
          expiry: /^\d{4}-\d{2}-\d{2}$/.test(x.expiry || "") ? x.expiry : DASH.addMonths(opened, months || 6),
          example: !!x.example
        };
      });
    },
    renew(item) {
      const today = DASH.kst().ymd;
      const span = Math.max(1, DASH.dayNum(item.expiry) - DASH.dayNum(item.opened));
      item.opened = today;
      item.expiry = item.months ? DASH.addMonths(today, item.months) : DASH.addDays(today, span);
      item.example = false;
    },
    render(api) {
      const all = api.S.beauty || [];
      const rows = all.filter(i => this.ui.cat === "all" || i.cat === this.ui.cat);
      const catLabel = id => (BEAUTY.find(c => c[0] === id) || ["", "기타 생필품"])[1];
      const soon = all.filter(i => DASH.daysLeft(i.expiry) <= 30).sort((a, b) => DASH.daysLeft(a.expiry) - DASH.daysLeft(b.expiry));
      return `<div class="stack"><section class="card">
        <div class="card-h"><h2>집안 소비재</h2></div>
        <p class="sub">개봉·교체일과 사용 주기로 만료·재구매 D-day를 계산해요. 다 쓰면 목록에서 빼고, 새로 열었으면 오늘 교체로 주기를 다시 시작해요.</p>
        ${DASH.segment("beauty", "cat", this.ui.cat, BEAUTY)}
        <div class="info" data-soon>
          <b>30일 이내 재구매 ${soon.length}건</b>
          <p class="sub">${soon.length ? soon.map(i => DASH.esc(i.name) + " " + DASH.dday(i.expiry)).join(" · ") : "30일 안에 다 쓰거나 바꿀 물건이 없어요."}</p>
        </div>
        <ul class="list">${rows.map(i => `<li>
          <span class="t">${DASH.esc(i.name)} ${DASH.ex(i)} <span class="pill-tag">${DASH.esc(catLabel(i.cat))}</span><div class="sub">개봉·교체 ${i.opened.replace(/-/g, ".")}${i.months ? " · " + i.months + "개월 주기" : " · 날짜 직접"} · 재구매 ${i.expiry.replace(/-/g, ".")} ${DASH.flag(i.expiry)}</div></span>
          <span class="care-acts">
            <button class="btn ghost sm" type="button" data-act="fx" data-mod="beauty" data-op="renew" data-id="${i.id}">오늘 교체</button>
            <button class="btn ghost sm" type="button" data-act="fx" data-mod="beauty" data-op="done" data-id="${i.id}">다 씀</button>
            <button class="x" type="button" data-act="fx" data-mod="beauty" data-op="del" data-id="${i.id}" aria-label="삭제">✕</button>
          </span>
        </li>`).join("") || '<li class="sub">이 분류가 비어 있어요.</li>'}</ul>
        <form class="row-add" data-form="fx" data-mod="beauty" data-op="add">
          <input class="inp grow" name="name" maxlength="40" placeholder="이름 (선크림, 세제, 영양제)" required>
          <select class="inp" name="cat" aria-label="분류">${BEAUTY.filter(c => c[0] !== "all").map(c => `<option value="${c[0]}">${c[1]}</option>`).join("")}</select>
          <input class="inp" type="date" name="opened" required value="${DASH.kst().ymd}" aria-label="개봉/교체일">
          <select class="inp" name="months" aria-label="사용·교체 주기"><option value="3">3개월</option><option value="6" selected>6개월</option><option value="12">12개월</option><option value="24">24개월</option><option value="0">재구매일 직접</option></select>
          <input class="inp" type="date" name="expiry" aria-label="재구매일">
          <button class="btn" type="submit">추가</button>
        </form>
      </section></div>`;
    },
    handle(kind, el, api, v) {
      const S = api.S;
      const op = el.dataset.op;
      if (op === "cat") this.ui.cat = el.dataset.val || "all";
      else if (op === "done" || op === "del") S.beauty = S.beauty.filter(i => i.id !== el.dataset.id);
      else if (op === "renew") {
        const item = S.beauty.find(i => i.id === el.dataset.id);
        if (item) this.renew(item);
      } else if (op === "add" && v) {
        const name = (v.name || "").trim().slice(0, 40);
        if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(v.opened || "")) return false;
        const months = beautyMonths(v.months);
        const expiry = months ? DASH.addMonths(v.opened, months) : (/^\d{4}-\d{2}-\d{2}$/.test(v.expiry || "") ? v.expiry : DASH.addMonths(v.opened, 6));
        S.beauty.push({ id: DASH.uid(), name, cat: beautyCat(v.cat), opened: v.opened, months, expiry, example: false });
      } else return false;
      return true;
    }
  };

  const TASTE = { good: "잘 먹음", ok: "보통", no: "거부" };
  const pet = {
    id: "pet",
    label: "반려견 케어",
    defaults() {
      const today = DASH.kst().ymd;
      return {
        pet: { name: "(예시) 콩이", birthday: "2022-04-03", weight: "4.2", memo: "(예시) 소형견", example: true },
        petCare: [
          { id: "p1", name: "심장사상충", last: DASH.addDays(today, -25), every: 1, example: true },
          { id: "p2", name: "종합백신", last: DASH.addMonths(today, -11), every: 12, example: true },
          { id: "p3", name: "병원 방문", last: DASH.addMonths(today, -5), every: 6, example: true }
        ],
        petLogs: [],
        petFood: [{ id: "pf1", name: "(예시) 연어 간식", taste: "good", memo: "", example: true }]
      };
    },
    normalize(state) {
      const seed = this.defaults();
      const p = state.pet && typeof state.pet === "object" ? state.pet : seed.pet;
      state.pet = {
        name: String(p.name || "반려견").trim().slice(0, 20),
        birthday: /^\d{4}-\d{2}-\d{2}$/.test(p.birthday || "") ? p.birthday : "",
        weight: String(p.weight || "").replace(/[^\d.]/g, "").slice(0, 6),
        memo: String(p.memo || "").trim().slice(0, 80),
        example: !!p.example
      };
      if (!Array.isArray(state.petCare)) state.petCare = seed.petCare;
      state.petCare = state.petCare.filter(x => x && x.name).map(x => ({
        id: String(x.id || DASH.uid()),
        name: String(x.name).trim().slice(0, 24),
        last: /^\d{4}-\d{2}-\d{2}$/.test(x.last || "") ? x.last : DASH.kst().ymd,
        every: Math.min(24, Math.max(1, Math.round(Number(x.every) || 1))),
        example: !!x.example
      }));
      if (!Array.isArray(state.petLogs)) state.petLogs = [];
      state.petLogs = state.petLogs.filter(x => x && x.ymd).map(x => ({
        id: String(x.id || DASH.uid()),
        ymd: x.ymd,
        time: /^\d{2}:\d{2}$/.test(x.time || "") ? x.time : "09:00",
        memo: String(x.memo || "").trim().slice(0, 80)
      })).slice(0, 30);
      if (!Array.isArray(state.petFood)) state.petFood = [];
      state.petFood = state.petFood.filter(x => x && x.name).map(x => ({
        id: String(x.id || DASH.uid()),
        name: String(x.name).trim().slice(0, 24),
        taste: TASTE[x.taste] ? x.taste : "ok",
        memo: String(x.memo || "").trim().slice(0, 40),
        example: !!x.example
      }));
    },
    render(api) {
      const S = api.S;
      const p = S.pet;
      const t = DASH.kst();
      const now = padTime(t);
      return `<div class="stack">
        <section class="card">
          <div class="card-h"><h2>${DASH.esc(p.name)}</h2><div class="card-actions">${DASH.ex(p)}${api.editBtn("pet")}</div></div>
          ${api.isEdit("pet") ? `<form class="row-add" data-form="fx" data-mod="pet" data-op="profile">
            <input class="inp grow" name="name" value="${DASH.esc(p.name)}" maxlength="20" required>
            <input class="inp" type="date" name="birthday" value="${p.birthday || ""}">
            <input class="inp pay-num" name="weight" value="${DASH.esc(p.weight)}" placeholder="체중 kg" inputmode="decimal">
            <input class="inp grow" name="memo" value="${DASH.esc(p.memo)}" maxlength="80" placeholder="메모">
            <button class="btn" type="submit">저장</button>
          </form>` : `<p class="sub">${p.birthday ? "생일 " + p.birthday.replace(/-/g, ".") + " " + DASH.dday(p.birthday) : "생일 없음"}${p.weight ? " · " + DASH.esc(p.weight) + "kg" : ""}${p.memo ? " · " + DASH.esc(p.memo) : ""}</p>`}
        </section>
        <section class="card">
          <div class="card-h"><h2>건강·접종</h2></div>
          <ul class="list">${(S.petCare || []).map(c => {
            const next = DASH.addMonths(c.last, c.every);
            return `<li><span class="t">${DASH.esc(c.name)} ${DASH.ex(c)}<div class="sub">지난 ${c.last.replace(/-/g, ".")} · 다음 ${next.replace(/-/g, ".")} ${DASH.flag(next)}</div></span>
              <button class="btn ghost sm" type="button" data-act="fx" data-mod="pet" data-op="did" data-id="${c.id}">오늘 완료</button>
              <button class="x" type="button" data-act="fx" data-mod="pet" data-op="delcare" data-id="${c.id}">✕</button></li>`;
          }).join("")}</ul>
          <form class="row-add" data-form="fx" data-mod="pet" data-op="addcare">
            <input class="inp grow" name="name" maxlength="24" placeholder="항목 (예: 발톱)" required>
            <input class="inp" type="date" name="last" value="${t.ymd}" required>
            <input class="inp pay-num" type="number" name="every" min="1" max="24" value="1" aria-label="개월 간격">
            <button class="btn" type="submit">추가</button>
          </form>
        </section>
        <section class="card">
          <div class="card-h"><h2>산책·케어</h2></div>
          <form class="row-add" data-form="fx" data-mod="pet" data-op="log">
            <input class="inp" type="date" name="ymd" value="${t.ymd}" required>
            <input class="inp" type="time" name="time" value="${now}" required>
            <input class="inp grow" name="memo" maxlength="80" placeholder="메모 (선택)">
            <button class="btn" type="submit">기록</button>
          </form>
          <ul class="list">${(S.petLogs || []).slice(0, 8).map(l => `<li><span class="t">${l.ymd.replace(/-/g, ".")} ${l.time}${l.memo ? " · " + DASH.esc(l.memo) : ""}</span><button class="x" type="button" data-act="fx" data-mod="pet" data-op="dellog" data-id="${l.id}">✕</button></li>`).join("") || '<li class="sub">아직 기록이 없어요.</li>'}</ul>
        </section>
        <section class="card">
          <div class="card-h"><h2>사료·간식</h2></div>
          <ul class="list">${(S.petFood || []).map(f => `<li><span class="t">${DASH.esc(f.name)} ${DASH.ex(f)} <span class="pill-tag">${TASTE[f.taste]}</span>${f.memo ? `<div class="sub">${DASH.esc(f.memo)}</div>` : ""}</span><button class="x" type="button" data-act="fx" data-mod="pet" data-op="delfood" data-id="${f.id}">✕</button></li>`).join("") || '<li class="sub">기호성 메모가 없어요.</li>'}</ul>
          <form class="row-add" data-form="fx" data-mod="pet" data-op="food">
            <input class="inp grow" name="name" maxlength="24" placeholder="사료·간식 이름" required>
            <select class="inp" name="taste"><option value="good">잘 먹음</option><option value="ok">보통</option><option value="no">거부</option></select>
            <input class="inp grow" name="memo" maxlength="40" placeholder="메모">
            <button class="btn" type="submit">추가</button>
          </form>
        </section>
      </div>`;
    },
    handle(kind, el, api, v) {
      const S = api.S;
      const op = el.dataset.op;
      if (op === "profile" && v) {
        S.pet.name = (v.name || S.pet.name).trim().slice(0, 20) || S.pet.name;
        S.pet.birthday = /^\d{4}-\d{2}-\d{2}$/.test(v.birthday || "") ? v.birthday : "";
        S.pet.weight = String(v.weight || "").replace(/[^\d.]/g, "").slice(0, 6);
        S.pet.memo = (v.memo || "").trim().slice(0, 80);
        S.pet.example = false;
      } else if (op === "did") {
        const c = S.petCare.find(x => x.id === el.dataset.id);
        if (c) { c.last = DASH.kst().ymd; c.example = false; }
      } else if (op === "delcare") S.petCare = S.petCare.filter(c => c.id !== el.dataset.id);
      else if (op === "addcare" && v) {
        const name = (v.name || "").trim().slice(0, 24);
        if (!name) return false;
        S.petCare.push({ id: DASH.uid(), name, last: v.last || DASH.kst().ymd, every: Math.min(24, Math.max(1, num(v.every) || 1)), example: false });
      } else if (op === "log" && v) {
        S.petLogs.unshift({ id: DASH.uid(), ymd: v.ymd || DASH.kst().ymd, time: v.time || "09:00", memo: (v.memo || "").trim().slice(0, 80) });
        S.petLogs = S.petLogs.slice(0, 30);
      } else if (op === "dellog") S.petLogs = S.petLogs.filter(l => l.id !== el.dataset.id);
      else if (op === "food" && v) {
        const name = (v.name || "").trim().slice(0, 24);
        if (!name) return false;
        S.petFood.unshift({ id: DASH.uid(), name, taste: TASTE[v.taste] ? v.taste : "ok", memo: (v.memo || "").trim().slice(0, 40), example: false });
      } else if (op === "delfood") S.petFood = S.petFood.filter(f => f.id !== el.dataset.id);
      else return false;
      return true;
    }
  };

  function padTime(t) { return String(t.hh).padStart(2, "0") + ":" + String(t.mm).padStart(2, "0"); }

  [habits, fridge, beauty, pet].forEach(mod => G.DASH_MODULES.push(mod));
})(window);
