/*!
 * i18n.template.js v2.1 — KO/EN bilingual overlay, zero network requests.
 *
 *   <script src="./i18n.js" data-base="ko" data-slot=".topbar__inner" data-theme="light" defer></script>
 *
 * Language resolution, highest priority first:
 *   1. URL            ?lang=ko | ?lang=en      (explicit; remembered for this browser)
 *   2. localStorage   i18n-lang                (the visitor pressed KO | EN)
 *   3. automatic      timezone Asia/Seoul or navigator.language "ko*" → ko, else en
 * Search/preview bots are left on the base language so the Korean original stays indexed.
 *
 * The KO/EN control sits in the header (data-slot); on ≤640px, or inside a header that
 * has backdrop-filter/transform, it moves to <body> as a fixed 44×44 pill (a fixed child
 * of a filtered element would be positioned by that element, not the viewport).
 * <html lang> and data-lang are set synchronously so hub-nav.js (which watches them)
 * follows without extra wiring.
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"01 — 대장": "01 — Register",
"02 — 오늘": "02 — Today",
"03 — 시계": "03 — Clock",
"04 — 청구": "04 — Requests",
"05 — 할 일": "05 — To do",
"06 — 보고서": "06 — Report",
"07 — 규칙": "07 — Rules",
"10일": "10 days",
"10일은 근무일이다": "The ten days are working days",
"12건 · 7 진행": "12 requests · 7 open",
"14일의 문턱과 청구별 타임라인": "Fourteen days of thresholds, one timeline per request",
"1건": "1",
"2026년 내장 · 더하기": "2026 built in · add more",
"2건": "2",
"30일": "30 days",
"3일 안": "Within 3 days",
"CSV 저장": "Save CSV",
"GitHub 저장소": "GitHub repository",
"MIT 라이선스": "MIT licence",
"Markdown 저장": "Save Markdown",
"Openclock 홈": "Openclock home",
"© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
"· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
"— 날짜는 2026-12-09, 2026.12.09를 읽습니다.": "— Dates are read as 2026-12-09 or 2026.12.09.",
"결정": "Decided",
"결정 기한": "Decision deadline",
"결정기한": "Decision deadline",
"결정일": "Decided",
"공휴일": "Public holidays",
"공휴일 추가 (한 줄에 YYYY-MM-DD)": "Add holidays (YYYY-MM-DD, one per line)",
"규칙": "Rules",
"급함": "Urgent",
"기본 10일": "Base ten days",
"기준일": "Base date",
"기준일을 오늘로 두고, 결정기한이 지난 청구와 오늘·3일 안에 끝나는 청구를 먼저 세웁니다. 점수와 별도로, 지금 손대야 하는 순서를 보여 줍니다.": "With the base date set to today, requests past their deadline and those due today or within three days are counted first. Apart from the score, the page shows the order to work in now.",
"기한": "Deadline",
"기한 규칙": "Deadline rules",
"기한 밖 결정": "Decided late",
"기한 안 결정": "Decided in time",
"기한 지남": "Past deadline",
"기한 지남 2건": "2 past the deadline",
"기한에 조건을 붙여": "Put the conditions next to the dates",
"기한은 연장이 인정된 경우 연장된 날짜입니다. 남은 날은 근무일 기준이고, 지남은 기한 다음 근무일부터 셉니다.": "The deadline is the extended date where an extension counts. Days left are working days, and days past are counted from the working day after the deadline.",
"남은 날": "Days left",
"낮음": "Low",
"내 대장 넣기": "Use my own register",
"내장 목록은 「관공서의 공휴일에 관한 규정」(2026-05-01 시행)의 2026년 공휴일 22일입니다. 다른 해의 대장을 넣는다면 그 해 공휴일을 여기에 더하세요.": "The built-in list is the 22 public holidays of 2026 under the Regulation on Public Holidays of Public Offices (in force 1 May 2026). For a register from another year, add that year's holidays here.",
"네 축": "Four axes",
"높음": "High",
"대장": "Register",
"대장 넣기로 바로 가기": "Skip to the register input",
"대장 파일 고르기": "Choose a register file",
"대장 품질": "Register quality",
"대장은 남지 않는다": "The register does not stay",
"만든 사람": "Made by",
"머리글": "Header",
"무엇을 세고, 무엇은 세지 않는가": "What is counted, and what is not",
"문장 복사": "Copy sentences",
"문장마다 그 숫자가 나온 조건(기준일·공휴일·청구 수·연장)을 함께 적습니다. 이 보고서는 공개 여부를 판정하지 않고, 기한과 기록의 상태만 남깁니다.": "Every sentence carries the conditions that produced the number — base date, holidays, number of requests, extensions. This report does not judge whether disclosure was right; it leaves the state of the deadlines and the record.",
"바닥글 링크": "Footer links",
"바로 판정하기": "Try the sample",
"발견한 것": "What was found",
"버전": "Version",
"법 제11조①은 청구를 받은 날부터 10일 안에 공개 여부를 결정하라고 합니다. 같은 법 제29조②는 이 기간을 일 단위로 계산하되 첫날을 넣고 공휴일과 토요일은 빼라고 합니다. 그래서 금요일 접수는 다음 주 월요일이 둘째 날입니다.": "Article 11(1) requires a decision on disclosure within ten days of receiving the request. Article 29(2) counts that period in days with the first day included and public holidays and Saturdays excluded. So a Friday receipt makes the following Monday the second day.",
"법정 시계는 이미 돈다": "and the statutory clock is already running",
"보고서": "Report",
"보통": "Medium",
"부득이한 사유가 있으면 기한이 끝나는 날의 다음 날부터 10일 범위에서 연장할 수 있고, 연장 사실과 사유를 청구인에게 지체 없이 문서로 알려야 합니다. 이 도구는 사유와 통지일이 모두 있을 때만 연장을 인정합니다.": "For an unavoidable reason the period may be extended by up to ten days starting the day after it ends, and the fact and ground must be sent to the requester in writing without delay. This tool counts an extension only when both the ground and the notice date are recorded.",
"붙여넣은 대장은 브라우저 안에서만 읽고, 판정이 끝나면 아무것도 저장하지 않습니다. 내려받는 보고서·CSV는 사용자가 직접 저장할 때만 만들어집니다. 표본은 모두 가상 기관의 가상 청구입니다.": "A pasted register is read in the browser only, and nothing is kept once the verdict is done. The report and CSV are made only when the user saves them. Every sample is invented, from an invented institution.",
"비우기": "Clear",
"사용 안내": "User guide",
"상태": "Status",
"상태 필터": "Filter by status",
"시계": "Clock",
"심각도 필터": "Filter by severity",
"앞으로 14일": "The next fourteen days",
"연장": "Extension",
"연장 10일": "Extension ten days",
"연장 1건": "1 extension",
"연장 관리": "Extension control",
"연장 범위": "Extension",
"연장은 사유와 통지가 함께": "An extension needs both a ground and a notice",
"오늘": "Today",
"오늘 마감": "Due today",
"오늘 마감 1건": "1 due today",
"오늘 무엇이 시계에 걸려 있나": "What the clock holds today",
"왼쪽은 앞으로 14일의 결정기한이 몰린 날입니다. 오른쪽은 청구마다 접수에서 기한까지, 연장이 있으면 그 뒤까지 이어 그린 것입니다. 점은 실제 결정일이고, 세로선이 기준일입니다.": "Below is where the decision deadlines fall over the next fourteen days. Under it, each request runs from receipt to its deadline, and past it where an extension applies. The dot is the actual decision, and the vertical line is the base date.",
"이 도구는 2026년 공휴일 22일을 내장하고, 다른 해는 직접 더하게 합니다. 비공개 결정의 근거·불복 안내, 제3자 의견청취, 이의신청 결정기한(7일+7일)을 함께 보지만, 공개 여부의 적법성과 문서의 내용은 판정하지 않습니다. 기한의 최종 판단은 소속 기관의 법무·정보공개 담당과 법령 원문으로 확인하세요.": "The tool carries the 22 public holidays of 2026 and asks you to add other years. It also looks at refusal grounds and appeal guidance, third-party consultation and the seven-plus-seven-day objection decision period, but it does not judge whether disclosure was lawful or what the documents say. Final judgment on a deadline belongs to your information-disclosure and legal officers and the text of the law.",
"이 도구는 브라우저에서 기한을 셉니다. JavaScript를 켜 주세요.": "This tool counts the deadlines in your browser. Please turn on JavaScript.",
"이번 주에 끝낼 세 가지": "Three things to finish this week",
"이의신청": "Objection window",
"인쇄 · PDF": "Print · PDF",
"전송": "sent",
"전체": "All",
"전체 청구": "All requests",
"점수": "Score",
"점수를 가장 많이 잃은 축부터 정합니다. 확인이 끝나면 대장에 무엇을 적을지 함께 남깁니다.": "They start from the axis that lost the most points. Each one leaves what to write in the register once the check is done.",
"접수일": "Received",
"정보공개 청구 기한": "Disclosure request deadlines",
"정보공개 청구 대장": "Information-disclosure request register",
"정보공개 청구 대장에서 결정기한·연장·통지·지연을 가려 오늘 할 일과 보고 문장을 만드는 정적 페이지입니다. 대장을 저장하거나 어디로 보내지 않습니다.": "A static page that reads an information-disclosure register for deadlines, extensions, notices and lateness, and turns them into today's work and report sentences. It neither stores nor sends the register.",
"정보공개 청구 대장을 그대로 넣으면 접수일마다 결정기한을 다시 셉니다. 10일은 첫날을 넣고 토요일·공휴일을 빼서 세고, 연장은 사유와 통지가 모두 있어야 인정합니다. 오늘 마감, 기한 지남, 늦은 결정, 빠진 통지를 청구별로 가려 오늘 할 일을 남깁니다. 대장은 저장되지도 전송되지도 않습니다.": "Paste the information-disclosure register as it is and Openclock recounts the decision deadline from each receipt date. The ten days are counted with the first day included and Saturdays and public holidays excluded, and an extension counts only when both its ground and its notice are recorded. Due today, overdue, late decisions and missing notices are named request by request, with today's work left at the end. The register is neither stored nor sent.",
"정보공개 청구 대장을 그대로 넣으세요": "Paste the disclosure register as it is",
"주요 섹션": "Main sections",
"지남 2": "+2 days",
"지연 결정": "Late decisions",
"지연 결정 2건": "2 late decisions",
"진행": "Open",
"진행 중": "Open",
"청구": "Requests",
"청구 대장": "Request register",
"청구는 들어왔고,": "The request is in,",
"청구번호": "Request",
"청구번호, 접수일, 처리상태, 결정일, 결정유형, 통지일, 연장사유, 연장통지일, 제3자통지일, 비공개근거, 불복안내, 이의신청일, 이의신청결정일, 비고": "request, received, status, decided, decision, notified, extension ground, extension notice, third-party notice, refusal ground, appeal guide, objection filed, objection decided, note",
"청구별 기한": "Deadline by request",
"추가 공휴일": "Additional public holidays",
"통지·기록": "Notice & record",
"통지일": "Notified",
"판정 점수": "Verdict score",
"판정하기": "Judge",
"표본 · 한빛기록원 2026-12": "Sample · Hanbit Archives 2026-12",
"표본 — 시계가 걸린 달": "Sample — a month on the clock",
"표본 — 잘 관리된 달": "Sample — a well-kept month",
"표본 대장 판정 요약": "Sample register verdict summary",
"한 줄씩, 남은 날과 점수": "Line by line, days left and score",
"한 행이 한 건의 청구입니다. 청구번호·접수일·처리상태만 있으면 기한을 세고, 결정일·통지일·연장사유가 있으면 늦은 결정과 빠진 통지까지 짚습니다. 엑셀에서 복사한 표를 붙여넣어도 됩니다.": "One row is one request. A number, a receipt date and a status are enough to count the deadline; a decision date, a notice date and an extension ground let the tool catch late decisions and missing notices too. A table copied from a spreadsheet can be pasted as is.",
"할 일": "To do",
"확인 목록": "Checklist"
};
  var RULES = [];
  var TITLE_EN = "Openclock — The statutory clock on disclosure requests";
  var META_EN = {"og:locale": "en_US", "og:title": "The request is in, and the statutory clock is already running", "og:description": "Ten working days to decide, ten more to extend. Deadlines, overdue requests and missing notices by request. The register never leaves the browser.", "twitter:title": "Openclock — The statutory clock on disclosure requests", "twitter:description": "Due today, overdue, missing notices — on one screen. In the browser only.", "description": "Paste an information-disclosure register and Openclock counts the ten-working-day decision deadline (first day included, Saturdays and public holidays excluded), then names due-today, overdue, late decisions and missing extension notices by request. The register never leaves the browser."};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
