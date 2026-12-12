(function (G) {
  const ISSUERS = [
    { name: "카카오뱅크", keys: ["카카오뱅크", "kakaobank"] },
    { name: "토스뱅크", keys: ["토스뱅크", "tossbank"] },
    { name: "KB국민", keys: ["kb국민", "국민카드", "kb카드"] },
    { name: "NH농협", keys: ["nh농협", "농협카드", "농협"] },
    { name: "신한", keys: ["신한카드", "신한"] },
    { name: "삼성", keys: ["삼성카드", "삼성"] },
    { name: "현대", keys: ["현대카드", "현대"] },
    { name: "롯데", keys: ["롯데카드", "롯데"] },
    { name: "하나", keys: ["하나카드", "하나"] },
    { name: "우리", keys: ["우리카드", "우리"] },
    { name: "BC", keys: ["bc카드", "비씨카드", "비씨"] },
    { name: "애플페이", keys: ["애플페이", "apple pay", "applepay"] }
  ];
  const norm = s => String(s || "").toLowerCase().replace(/\s+/g, "");
  const pad2 = n => String(n).padStart(2, "0");
  const kstYmd = () => {
    const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const g = t => p.find(x => x.type === t).value;
    return `${g("year")}-${g("month")}-${g("day")}`;
  };
  const ymd = (y, m, d) => {
    const dt = new Date(Date.UTC(+y, +m - 1, +d));
    if (dt.getUTCMonth() !== +m - 1) return "";
    return dt.getUTCFullYear() + "-" + pad2(dt.getUTCMonth() + 1) + "-" + pad2(dt.getUTCDate());
  };
  function findAmount(text) {
    const re = /(\d{1,3}(?:,\d{3})+|\d{3,})\s*원/g;
    let m, pick = 0;
    while ((m = re.exec(text))) {
      const before = text.slice(Math.max(0, m.index - 14), m.index);
      if (/누적|잔액|잔여|한도|포인트|적립/.test(before)) continue;
      pick = Number(m[1].replace(/,/g, ""));
      break;
    }
    return pick;
  }
  function findDate(text, today) {
    let m = text.match(/(20\d{2})[./-](\d{1,2})[./-](\d{1,2})/);
    if (m) return ymd(m[1], m[2], m[3]) || today;
    m = text.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
    if (m) return ymd(today.slice(0, 4), m[1], m[2]) || today;
    m = text.match(/(?:^|[^\d])(\d{1,2})[./](\d{1,2})(?!\d)/);
    if (m) return ymd(today.slice(0, 4), m[1], m[2]) || today;
    return today;
  }
  function findIssuer(text) {
    const blob = norm(text);
    return ISSUERS.find(item => item.keys.some(k => blob.includes(norm(k)))) || null;
  }
  function merchantOf(text) {
    const lines = String(text || "").split(/\n/).map(l => l.trim()).filter(Boolean);
    const cleaned = lines.map(line => {
      if (/누적|잔액|잔여|한도/.test(line)) return "";
      let s = line.replace(/\[.*?\]/g, " ");
      s = s.replace(/\d{1,3}(?:,\d{3})+\s*원|\d+\s*원/g, " ");
      s = s.replace(/20\d{2}[./-]\d{1,2}[./-]\d{1,2}/g, " ");
      s = s.replace(/\d{1,2}\s*월\s*\d{1,2}\s*일/g, " ");
      s = s.replace(/(?:^|[^\d])\d{1,2}[./]\d{1,2}(?!\d)/g, " ");
      s = s.replace(/\d{1,2}:\d{2}/g, " ");
      s = s.replace(/승인\s*취소|결제\s*취소|일시불|할부|\d+\s*개월/g, " ");
      s = s.replace(/카카오뱅크|토스뱅크|애플페이|apple\s*pay|신한카드|삼성카드|현대카드|롯데카드|하나카드|우리카드|국민카드|농협카드|신한|삼성|현대|롯데|국민|농협|카카오|토스|비씨|bc카드/gi, " ");
      s = s.replace(/승인|취소|체크|신용|결제|사용|web\s*발신/gi, " ");
      s = s.replace(/[^\p{L}\p{N}\s&.-]/gu, " ");
      return s.replace(/\s+/g, " ").trim();
    }).filter(s => s.length >= 2 && !/^\d+$/.test(s));
    cleaned.sort((a, b) => b.length - a.length);
    return (cleaned[0] || "가맹점").slice(0, 40);
  }
  function matchCard(text, cards, issuer) {
    const list = cards || [];
    const blob = norm(text);
    const label = c => String(c.name || "").replace(/^\(예시\)\s*/, "");
    if (issuer) {
      const keys = issuer.keys.map(norm);
      const hit = list.find(c => {
        const name = norm(label(c));
        const keysText = norm(c.keywords || "");
        return keys.some(k => (k.length >= 2 && (name.includes(k) || keysText.includes(k))));
      });
      if (hit) return hit.id;
    }
    const byName = list.find(c => {
      const name = norm(label(c));
      return name.length >= 2 && blob.includes(name);
    });
    return byName ? byName.id : (list[0] ? list[0].id : "");
  }
  function parseOne(block, cards, today) {
    const text = String(block || "").trim();
    if (!text) return null;
    const amount = findAmount(text);
    if (!amount) return null;
    const cancel = /승인\s*취소|결제\s*취소|취소\s*되었|취소완료|매입\s*취소/.test(text);
    const date = findDate(text, today);
    const issuer = findIssuer(text);
    return {
      amount: cancel ? -amount : amount,
      cancel,
      date,
      month: date.slice(0, 7),
      merchant: merchantOf(text),
      issuer: issuer ? issuer.name : "",
      cardId: matchCard(text, cards, issuer),
      dup: false
    };
  }
  function parseCardSmsText(text, cards, today) {
    const day = today || kstYmd();
    const blocks = String(text || "").split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
    return blocks.map(block => parseOne(block, cards, day)).filter(Boolean);
  }
  G.parseCardSmsText = parseCardSmsText;
})(window);
