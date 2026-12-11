(function (G) {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => "x" + Math.random().toString(36).slice(2, 9);
  const pad2 = n => String(n).padStart(2, "0");
  const kst = () => {
    const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    const g = t => p.find(x => x.type === t).value;
    return { ymd: `${g("year")}-${g("month")}-${g("day")}`, hh: +g("hour") % 24, mm: +g("minute") };
  };
  const ymdUTC = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;
  const dayNum = ymd => { const [y, m, d] = String(ymd || "").split("-").map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 864e5); };
  const addDays = (ymd, n) => {
    const [y, m, d] = String(ymd).split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + n));
    return ymdUTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  };
  const addMonths = (ymd, n) => {
    const [y, m, d] = String(ymd).split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1 + n, 1));
    const last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
    return ymdUTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, Math.min(d, last));
  };
  const shiftMonth = (ym, delta) => {
    const [y, m] = String(ym).split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
    return dt.getUTCFullYear() + "-" + pad2(dt.getUTCMonth() + 1);
  };
  const daysLeft = ymd => dayNum(ymd) - dayNum(kst().ymd);
  const dday = ymd => { const n = daysLeft(ymd); return n === 0 ? "D-DAY" : n > 0 ? "D-" + n : "D+" + (-n); };
  const wonKo = n => {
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
  };
  const won = n => (Math.round(Number(n) || 0)).toLocaleString("ko-KR") + "원";
  const monthCells = ym => {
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
  };
  const ex = item => item && item.example ? `<span class="pill-tag">예시</span>` : "";
  const segment = (mod, op, current, items) => `<div class="segment${items.length > 4 ? " segment-scroll" : ""}" role="tablist">${items.map(([id, label]) => `<button type="button" class="segment-btn${current === id ? " on" : ""}" data-act="fx" data-mod="${mod}" data-op="${op}" data-val="${esc(id)}">${esc(label)}</button>`).join("")}</div>`;
  const flag = ymd => {
    const n = daysLeft(ymd);
    if (n < 0) return `<span class="camp-flag overdue">만료</span>`;
    if (n <= 7) return `<span class="camp-flag overdue">${dday(ymd)}</span>`;
    if (n <= 30) return `<span class="camp-flag soon">${dday(ymd)}</span>`;
    return `<span class="pill-tag">${dday(ymd)}</span>`;
  };
  const icsEvent = (uid, summary, desc, ymd) => {
    const clean = s => String(s || "").replace(/[\\,;]/g, " ").replace(/\r?\n/g, " ");
    const end = addDays(ymd, 1).replace(/-/g, "");
    return ["BEGIN:VEVENT", "UID:" + uid + "@seungmi-dashboard", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""), "DTSTART;VALUE=DATE:" + String(ymd).replace(/-/g, ""), "DTEND;VALUE=DATE:" + end, "SUMMARY:" + clean(summary), "DESCRIPTION:" + clean(desc), "END:VEVENT"];
  };
  G.DASH = { esc, uid, pad2, kst, ymdUTC, dayNum, addDays, addMonths, shiftMonth, daysLeft, dday, wonKo, won, monthCells, ex, segment, flag, icsEvent };
  G.DASH_MODULES = G.DASH_MODULES || [];
  G.DASH_ICS = G.DASH_ICS || [];
})(window);
