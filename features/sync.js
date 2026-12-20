(function (G) {
  const API = "https://my-dashboard-sync.yns-invito.workers.dev/api/sync";
  const SESSION_KEY = "seungmi-dashboard-sync";
  const GROUPS = [
    { id: "wedding", label: "결혼 준비", keys: ["wedding", "weddingTodo", "weddingPay"] },
    { id: "move", label: "입주 일정", keys: ["moveIn", "moveTodo", "moveSavePct", "moveBalancePct", "movePay"] },
    { id: "fridge", label: "냉장고 관리", keys: ["fridge"] },
    { id: "beauty", label: "집안 소비재", keys: ["beauty"] },
    { id: "pet", label: "반려견 케어", keys: ["pet", "petCare", "petLogs", "petFood"] },
    { id: "cards", label: "카드 실적", keys: ["cards", "cardLogs"] },
    { id: "nospend", label: "무지출 가계부", keys: ["nospend"] },
    { id: "subs", label: "구독·고정비", keys: ["subs"] },
    { id: "impulse", label: "충동구매 방지", keys: ["impulses"] },
    { id: "habits", label: "습관·루틴", keys: ["habits", "habitLog", "routineWeekday", "routineWeekend", "routineSplit", "checks", "calMemos"] },
    { id: "blog", label: "블로그", keys: ["blogName", "revenue", "sponsors", "campaignLocal"] }
  ];
  const ALL_KEYS = [];
  GROUPS.forEach(group => group.keys.forEach(key => { if (ALL_KEYS.indexOf(key) < 0) ALL_KEYS.push(key); }));
  const NAMES = ["승미", "윤택"];

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clone = v => (v == null || typeof v !== "object") ? v : JSON.parse(JSON.stringify(v));

  function stable(value) {
    if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
    if (value && typeof value === "object") {
      return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + stable(value[key])).join(",") + "}";
    }
    return JSON.stringify(value);
  }
  function same(a, b) { return stable(a) === stable(b); }
  function pick(src, keys) {
    const out = {};
    if (!src || typeof src !== "object") return out;
    keys.forEach(key => {
      if (Object.prototype.hasOwnProperty.call(src, key)) out[key] = clone(src[key]);
    });
    return out;
  }
  function payload(remote, scoped, keys) {
    const base = clone(remote && typeof remote === "object" && !Array.isArray(remote) ? remote : {}) || {};
    ALL_KEYS.forEach(key => { if (keys.indexOf(key) < 0) delete base[key]; });
    delete base.theme;
    delete base.navOrder;
    delete base.navPinned;
    Object.keys(scoped).forEach(key => { base[key] = scoped[key]; });
    return base;
  }
  function keyMerge(local, server, remote, keys) {
    const out = {};
    keys.forEach(key => {
      const localHas = !!(local && Object.prototype.hasOwnProperty.call(local, key));
      const serverHas = !!(server && Object.prototype.hasOwnProperty.call(server, key));
      const remoteHas = !!(remote && Object.prototype.hasOwnProperty.call(remote, key));
      const unchanged = same(localHas ? local[key] : undefined, remoteHas ? remote[key] : undefined);
      if (unchanged && serverHas) out[key] = clone(server[key]);
      else if (localHas) out[key] = clone(local[key]);
      else if (serverHas) out[key] = clone(server[key]);
    });
    return out;
  }
  function blankSession() {
    return {
      connected: false,
      code: "",
      name: "승미",
      mode: "all",
      tabs: GROUPS.map(group => group.id),
      version: 0,
      updatedAt: "",
      updatedBy: "",
      remoteState: {}
    };
  }
  function loadSession() {
    const base = blankSession();
    try {
      const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
      const known = {};
      GROUPS.forEach(group => { known[group.id] = true; });
      base.code = typeof raw.code === "string" ? raw.code : "";
      base.name = typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 20) : "승미";
      base.mode = raw.mode === "pick" ? "pick" : "all";
      base.tabs = Array.isArray(raw.tabs) ? raw.tabs.filter(id => known[id]) : base.tabs;
      if (!base.tabs.length) base.tabs = GROUPS.map(group => group.id);
      base.version = Number(raw.version) || 0;
      base.updatedAt = typeof raw.updatedAt === "string" ? raw.updatedAt : "";
      base.updatedBy = typeof raw.updatedBy === "string" ? raw.updatedBy : "";
      base.remoteState = raw.remoteState && typeof raw.remoteState === "object" && !Array.isArray(raw.remoteState) ? raw.remoteState : {};
      base.connected = !!raw.connected && base.code.trim().length >= 4;
      return base;
    } catch (e) { return base; }
  }

  let session = loadSession();
  let app = null;
  let reveal = false;
  let applying = false;
  let pushing = false;
  let pulling = false;
  let dirty = false;
  let pendingLocal = false;
  let pullQueued = false;
  let retryLater = false;
  let pushTimer = 0;
  let pollTimer = 0;
  let uiBound = false;
  let connecting = false;

  function saveSession() {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (e) {}
  }
  function activeGroups() {
    if (session.mode !== "pick") return GROUPS.slice();
    return GROUPS.filter(group => session.tabs.indexOf(group.id) >= 0);
  }
  function activeKeys() {
    const keys = [];
    activeGroups().forEach(group => group.keys.forEach(key => { if (keys.indexOf(key) < 0) keys.push(key); }));
    return keys;
  }
  function isDirty() {
    if (!app || !session.connected) return false;
    const keys = activeKeys();
    if (!keys.length) return false;
    return !same(pick(app.snapshot(), keys), pick(session.remoteState, keys));
  }
  function kstHM(iso) {
    if (!iso) return "--:--";
    const date = new Date(iso);
    if (isNaN(date.getTime())) return "--:--";
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(date);
    const pickPart = type => (parts.find(part => part.type === type) || {}).value || "00";
    return pickPart("hour") + ":" + pickPart("minute");
  }
  function dashboardURL() {
    return location.origin + location.pathname;
  }
  async function sha256Hex(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    const bytes = new Uint8Array(buf);
    let hex = "";
    for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, "0");
    return hex;
  }
  async function authHeaders(json) {
    const code = String(session.code || "").trim();
    const headers = {
      "X-Room-Id": await sha256Hex("my-dashboard-room:" + code),
      "X-Auth-Hash": await sha256Hex("my-dashboard-auth:" + code)
    };
    if (json) headers["Content-Type"] = "application/json";
    return headers;
  }
  function setMsg(text, kind) {
    const el = document.getElementById("sync-msg");
    if (!el) return;
    el.textContent = text || "";
    el.className = "sync-msg" + (kind ? " " + kind : "");
    el.hidden = !text;
  }
  function paintLauncher() {
    const btn = document.getElementById("sync-open");
    const label = document.getElementById("sync-open-label");
    if (!btn || !label) return;
    const on = !!session.connected;
    label.textContent = on ? "공유 중" : "공유 동기화";
    const dot = btn.querySelector(".sync-dot");
    if (dot) dot.hidden = !on;
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }
  function paintStatus() {
    const time = document.getElementById("sync-time");
    const who = document.getElementById("sync-who");
    const ver = document.getElementById("sync-ver");
    if (time) time.textContent = kstHM(session.updatedAt);
    if (who) who.textContent = session.updatedBy || "—";
    if (ver) ver.textContent = String(session.version || 0);
  }
  function paintConnect() {
    const btn = document.getElementById("sync-connect");
    const code = document.getElementById("sync-code");
    const name = document.getElementById("sync-name");
    if (btn && code) btn.disabled = code.value.trim().length < 4 || !(name && name.value.trim());
    if (!name) return;
    const current = name.value.trim();
    document.querySelectorAll("[data-sync='preset']").forEach(btn => btn.classList.toggle("on", btn.getAttribute("data-name") === current));
  }
  function scopeHTML() {
    const picked = session.mode === "pick";
    return `<div class="sync-field">
      <span class="sync-kicker">공유 범위</span>
      <div class="segment" role="radiogroup" aria-label="공유 범위">
        <button type="button" class="segment-btn${picked ? "" : " on"}" data-sync="mode" data-mode="all">전체 동기화</button>
        <button type="button" class="segment-btn${picked ? " on" : ""}" data-sync="mode" data-mode="pick">선택 탭만 공유</button>
      </div>
      ${picked ? `<div class="sync-grid">${GROUPS.map(group => `<label class="sync-check"><input class="chk" type="checkbox" data-sync="tab" value="${esc(group.id)}"${session.tabs.indexOf(group.id) >= 0 ? " checked" : ""}><span>${esc(group.label)}</span></label>`).join("")}</div><p class="sub">체크한 탭만 올리고 받아요. 해제한 탭은 이 폰에만 남아요.</p>` : `<p class="sub">대시보드 내용을 함께 맞춰요. 화면 테마와 메뉴 순서는 이 폰에만 남아요.</p>`}
    </div>`;
  }
  function renderBody() {
    const body = document.getElementById("sync-body");
    if (!body) return;
    if (session.connected) {
      body.innerHTML = `<div class="sync-stats">
          <div class="sync-stat"><span>마지막 동기화</span><b id="sync-time">${esc(kstHM(session.updatedAt))}</b></div>
          <div class="sync-stat"><span>마지막 수정</span><b id="sync-who">${esc(session.updatedBy || "—")}</b></div>
          <div class="sync-stat"><span>버전</span><b id="sync-ver">${esc(session.version || 0)}</b></div>
        </div>
        <div class="sync-actions">
          <button type="button" class="btn" data-sync="now">지금 동기화</button>
          <button type="button" class="btn ghost" data-sync="copy">대시보드 주소 복사</button>
          <button type="button" class="btn ghost" data-sync="off">연결 해제</button>
        </div>
        <p class="sub sync-help">남자친구 폰에서 이 주소를 열고 같은 공유 코드를 입력하면 바로 연결돼요.</p>
        ${scopeHTML()}
        <p class="sync-msg" id="sync-msg" hidden></p>`;
      return;
    }
    const name = session.name || "승미";
    body.innerHTML = `<label class="sync-field" for="sync-code"><span class="sync-kicker">공유 코드</span>
        <span class="sync-code-row">
          <input class="inp" id="sync-code" type="${reveal ? "text" : "password"}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="80" placeholder="공유 코드" value="${esc(session.code || "")}">
          <button type="button" class="btn ghost sm" id="sync-reveal" data-sync="reveal" aria-pressed="${reveal ? "true" : "false"}">${reveal ? "숨기기" : "보기"}</button>
        </span>
        <span class="sub">4자 이상 입력해 주세요. 6자 이상을 권장해요.</span>
      </label>
      <div class="sync-field">
        <span class="sync-kicker">사용자 이름</span>
        <div class="segment" role="radiogroup" aria-label="사용자 이름">
          ${NAMES.map(item => `<button type="button" class="segment-btn${name === item ? " on" : ""}" data-sync="preset" data-name="${esc(item)}">${esc(item)}</button>`).join("")}
        </div>
        <input class="inp" id="sync-name" maxlength="20" autocomplete="nickname" placeholder="또는 이름을 직접 입력" value="${esc(name)}">
      </div>
      ${scopeHTML()}
      <button type="button" class="btn" id="sync-connect" data-sync="connect">연결하기</button>
      <p class="sync-msg" id="sync-msg" hidden></p>`;
    paintConnect();
  }
  function readDraft() {
    const code = document.getElementById("sync-code");
    const name = document.getElementById("sync-name");
    if (code) session.code = code.value;
    if (name && name.value.trim()) session.name = name.value.trim().slice(0, 20);
  }
  function openModal() {
    const back = document.getElementById("sync-back");
    const btn = document.getElementById("sync-open");
    if (!back) return;
    back.hidden = false;
    document.body.classList.add("sync-open");
    if (btn) btn.setAttribute("aria-expanded", "true");
    renderBody();
    const code = document.getElementById("sync-code");
    if (code) code.focus();
  }
  function closeModal() {
    const back = document.getElementById("sync-back");
    const btn = document.getElementById("sync-open");
    if (back) back.hidden = true;
    document.body.classList.remove("sync-open");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }
  function schedulePush(delay) {
    if (!session.connected || applying) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => { pushTimer = 0; push(); }, delay == null ? 800 : delay);
  }
  function stopLoops() {
    clearInterval(pollTimer);
    clearTimeout(pushTimer);
    pollTimer = 0;
    pushTimer = 0;
  }
  function startLoops() {
    stopLoops();
    pollTimer = setInterval(() => { if (session.connected) pull(false); }, 15000);
  }
  function rememberClean(serverState, keys) {
    session.remoteState = payload(serverState || {}, pick(app.snapshot(), keys), keys);
  }

  async function push(force) {
    if (!session.connected || !app) return;
    if (pulling || pushing) { dirty = true; return; }
    if (!activeKeys().length) return;
    if (!force && !isDirty()) return;
    pushing = true;
    retryLater = false;
    let allowRetry = true;
    let once = !!force;
    let spins = 0;
    try {
      while (session.connected && spins < 4) {
        spins += 1;
        if (!isDirty() && !once) break;
        once = false;
        dirty = false;
        const keys = activeKeys();
        if (!keys.length) break;
        const state = payload(session.remoteState, pick(app.snapshot(), keys), keys);
        const body = JSON.stringify({ state: state, baseVersion: Number(session.version) || 0, updatedBy: session.name || "승미" });
        if (new TextEncoder().encode(body).length > 512 * 1024) {
          setMsg("공유할 내용이 512KB를 넘어요. 선택 탭만 공유해 주세요.", "bad");
          break;
        }
        const res = await fetch(API, { method: "PUT", headers: await authHeaders(true), body: body, cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (res.status === 200 && data && data.ok) {
          session.version = Number(data.version) || session.version;
          session.updatedAt = data.updatedAt || session.updatedAt;
          session.updatedBy = session.name || session.updatedBy;
          session.remoteState = state;
          saveSession();
          paintStatus();
          if (dirty || isDirty()) continue;
          break;
        }
        if (res.status === 409 && data && allowRetry) {
          allowRetry = false;
          const serverState = data.state && typeof data.state === "object" && !Array.isArray(data.state) ? data.state : {};
          const merged = keyMerge(app.snapshot(), serverState, session.remoteState, keys);
          applying = true;
          try { app.applyShared(merged, keys); } finally { applying = false; }
          session.version = Number(data.version) || session.version;
          session.updatedAt = data.updatedAt || session.updatedAt;
          session.updatedBy = data.updatedBy || session.updatedBy;
          session.remoteState = serverState;
          saveSession();
          paintStatus();
          continue;
        }
        if (res.status === 409) {
          const serverState = data && data.state && typeof data.state === "object" && !Array.isArray(data.state) ? data.state : {};
          applying = true;
          try { app.applyShared(pick(serverState, keys), keys); } finally { applying = false; }
          session.version = Number(data.version) || session.version;
          session.updatedAt = data.updatedAt || session.updatedAt;
          session.updatedBy = data.updatedBy || session.updatedBy;
          rememberClean(serverState, keys);
          saveSession();
          paintStatus();
          setMsg("다른 변경과 겹쳤어요. 최신 내용을 불러왔어요.", "bad");
          break;
        }
        if (res.status === 401) setMsg("공유 코드가 맞지 않아요.", "bad");
        else { retryLater = true; setMsg("동기화하지 못했어요. 잠시 후 다시 시도해 주세요.", "bad"); }
        break;
      }
    } catch (err) {
      retryLater = true;
      setMsg("동기화하지 못했어요. 네트워크를 확인해 주세요.", "bad");
    } finally {
      pushing = false;
      if (session.connected && (retryLater || dirty || isDirty())) schedulePush(retryLater ? 5000 : 800);
      if (pullQueued && !pulling) {
        pullQueued = false;
        pull(false);
      }
    }
  }

  async function pull(force) {
    if (!session.connected || !app) return;
    if (pushing || pulling) { pullQueued = true; return; }
    pulling = true;
    try {
      const res = await fetch(API, { headers: await authHeaders(false), cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) { setMsg("공유 코드가 맞지 않아요.", "bad"); return; }
      if (!res.ok || !data || !data.exists) return;
      const newer = (Number(data.version) || 0) > (Number(session.version) || 0);
      session.updatedAt = data.updatedAt || session.updatedAt;
      session.updatedBy = data.updatedBy || session.updatedBy;
      if (!newer && !force) { paintStatus(); saveSession(); return; }
      const keys = activeKeys();
      const serverState = data.state && typeof data.state === "object" && !Array.isArray(data.state) ? data.state : {};
      const wasDirty = isDirty();
      const merged = wasDirty ? keyMerge(app.snapshot(), serverState, session.remoteState, keys) : pick(serverState, keys);
      applying = true;
      try { app.applyShared(merged, keys); } finally { applying = false; }
      if (newer) session.version = Number(data.version) || session.version;
      if (wasDirty) session.remoteState = serverState;
      else rememberClean(serverState, keys);
      saveSession();
      paintLauncher();
      paintStatus();
      if (wasDirty) schedulePush(800);
    } catch (err) {
      setMsg("최신 내용을 불러오지 못했어요.", "bad");
    } finally {
      pulling = false;
      if (dirty && session.connected && !pushing) schedulePush(800);
      if (pullQueued && !pushing) { pullQueued = false; pull(false); }
    }
  }

  async function connectNow() {
    if (connecting || session.connected) return;
    readDraft();
    const code = String(session.code || "").trim();
    const name = String(session.name || "").trim().slice(0, 20);
    if (!window.crypto || !crypto.subtle) { setMsg("이 브라우저에서는 보안 연결에서만 공유할 수 있어요.", "bad"); return; }
    if (code.length < 4) { setMsg("공유 코드는 4자 이상이어야 해요.", "bad"); return; }
    if (!name) { setMsg("이름을 입력해 주세요.", "bad"); return; }
    if (session.mode === "pick" && !activeKeys().length) { setMsg("공유할 탭을 하나 이상 선택해 주세요.", "bad"); return; }
    connecting = true;
    const btn = document.getElementById("sync-connect");
    if (btn) btn.disabled = true;
    session.code = code;
    session.name = name;
    setMsg("연결하는 중이에요.", "");
    try {
      const res = await fetch(API, { headers: await authHeaders(false), cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) { setMsg("공유 코드가 맞지 않아요.", "bad"); if (btn) btn.disabled = false; return; }
      if (!res.ok) { setMsg("연결하지 못했어요. 잠시 후 다시 시도해 주세요.", "bad"); if (btn) btn.disabled = false; return; }
      session.connected = true;
      const keys = activeKeys();
      if (data.exists) {
        const serverState = data.state && typeof data.state === "object" && !Array.isArray(data.state) ? data.state : {};
        applying = true;
        try { app.applyShared(pick(serverState, keys), keys); } finally { applying = false; }
        session.version = Number(data.version) || 0;
        session.updatedAt = data.updatedAt || "";
        session.updatedBy = data.updatedBy || "";
        session.remoteState = serverState;
      } else {
        session.version = 0;
        session.updatedAt = "";
        session.updatedBy = name;
        session.remoteState = {};
      }
      saveSession();
      paintLauncher();
      renderBody();
      startLoops();
      if (isDirty()) await push();
      else paintStatus();
    } catch (err) {
      session.connected = false;
      saveSession();
      paintLauncher();
      setMsg("연결하지 못했어요. 네트워크를 확인해 주세요.", "bad");
      if (btn) btn.disabled = false;
    } finally {
      connecting = false;
    }
  }

  async function syncNow() {
    if (!session.connected || pushing) return;
    setMsg("동기화하는 중이에요.", "");
    await pull(false);
    if (isDirty()) await push();
    if (!document.querySelector(".sync-msg.bad")) setMsg("최신 내용으로 맞췄어요.", "ok");
    paintStatus();
  }
  async function copyURL() {
    const url = dashboardURL();
    const help = "남자친구 폰에서 이 주소를 열고 같은 공유 코드를 입력하면 바로 연결돼요.";
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(url);
      else throw new Error("clipboard");
      setMsg("주소를 복사했어요. " + help, "ok");
    } catch (err) {
      setMsg(url + " — " + help, "ok");
    }
  }
  function disconnect() {
    session.connected = false;
    session.version = 0;
    session.updatedAt = "";
    session.updatedBy = "";
    session.remoteState = {};
    saveSession();
    stopLoops();
    paintLauncher();
    renderBody();
    setMsg("연결을 해제했어요. 이 폰의 기록은 그대로예요.", "ok");
  }
  async function onScopeChanged() {
    saveSession();
    if (!session.connected) { renderBody(); return; }
    if (!activeKeys().length) { renderBody(); setMsg("공유할 탭을 하나 이상 선택해 주세요.", "bad"); return; }
    renderBody();
    await pull(true);
    await push(true);
  }

  function onClick(e) {
    const btn = e.target.closest("[data-sync]");
    if (!btn) return;
    const op = btn.getAttribute("data-sync");
    if (op === "reveal") {
      reveal = !reveal;
      const input = document.getElementById("sync-code");
      if (input) {
        const pos = input.selectionStart;
        input.type = reveal ? "text" : "password";
        input.focus();
        if (pos != null) input.setSelectionRange(pos, pos);
      }
      btn.textContent = reveal ? "숨기기" : "보기";
      btn.setAttribute("aria-pressed", reveal ? "true" : "false");
      return;
    }
    if (op === "preset") {
      const input = document.getElementById("sync-name");
      session.name = btn.getAttribute("data-name") || "승미";
      if (input) input.value = session.name;
      paintConnect();
      return;
    }
    if (op === "mode") {
      readDraft();
      session.mode = btn.getAttribute("data-mode") === "pick" ? "pick" : "all";
      if (session.mode === "pick" && !session.tabs.length) session.tabs = GROUPS.map(group => group.id);
      onScopeChanged();
      return;
    }
    if (op === "tab") return;
    if (op === "connect") { connectNow(); return; }
    if (op === "now") { syncNow(); return; }
    if (op === "copy") { copyURL(); return; }
    if (op === "off") disconnect();
  }
  function onInput(e) {
    const t = e.target;
    if (!t || !t.id) return;
    if (t.id === "sync-code") { session.code = t.value; paintConnect(); }
    if (t.id === "sync-name") { session.name = t.value.trim().slice(0, 20) || session.name; paintConnect(); }
  }
  function onChange(e) {
    const t = e.target;
    if (!t || t.getAttribute("data-sync") !== "tab") return;
    const id = t.value;
    const set = {};
    session.tabs.forEach(tab => { set[tab] = true; });
    if (t.checked) set[id] = true;
    else delete set[id];
    session.tabs = GROUPS.map(group => group.id).filter(tab => set[tab]);
    session.mode = "pick";
    onScopeChanged();
  }
  function bindUI() {
    if (uiBound) return;
    uiBound = true;
    const openBtn = document.getElementById("sync-open");
    const closeBtn = document.getElementById("sync-close");
    const back = document.getElementById("sync-back");
    const body = document.getElementById("sync-body");
    if (openBtn) openBtn.addEventListener("click", openModal);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (back) back.addEventListener("click", e => { if (e.target === back) closeModal(); });
    if (body) {
      body.addEventListener("click", onClick);
      body.addEventListener("input", onInput);
      body.addEventListener("change", onChange);
      body.addEventListener("keydown", e => {
        if (e.key === "Enter" && (e.target.id === "sync-code" || e.target.id === "sync-name")) {
          e.preventDefault();
          if (!session.connected) connectNow();
        }
      });
    }
    document.addEventListener("keydown", e => {
      const modal = document.getElementById("sync-back");
      if (e.key === "Escape" && modal && !modal.hidden) closeModal();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") pull(false);
    });
    window.addEventListener("focus", () => pull(false));
  }

  G.DASH_SYNC = {
    onLocalChange() {
      if (!app) { pendingLocal = true; return; }
      if (applying || !session.connected) return;
      if (pushing || pulling) dirty = true;
      schedulePush(800);
    },
    bind(next) {
      app = next;
      bindUI();
      paintLauncher();
      if (session.connected) {
        startLoops();
        pull(false).then(() => {
          if (pendingLocal) { pendingLocal = false; if (isDirty()) schedulePush(800); }
        });
      }
    }
  };
})(window);
