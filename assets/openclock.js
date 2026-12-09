/*!
 * openclock.js — 정보공개 청구 대장의 법정 시계.
 *
 * 법적 근거(2026-12-09 시행본)
 *   「공공기관의 정보공개에 관한 법률」 제11조①(10일) · ②(10일 범위 연장)
 *   같은 법 제29조②(일 단위, 첫날 산입, 공휴일·토요일 제외)
 *   같은 법 제13조⑤(비공개 결정의 문서 통지·사유·불복 방법)
 *   같은 법 제18조①③(이의신청 30일 · 결정 7일+7일)
 *   같은 법 제21조①③(제3자 3일 · 공개 결정과 실시 사이 30일)
 *   같은 법 시행령 제7조(연장 사유) · 제12조①(공개 결정 후 10일 이내 공개)
 *
 * 이 파일은 화면과 무관한 순수 계산만 담는다. 입력은 브라우저를 떠나지 않는다.
 */

export const VERSION = '1.0.0';
export const RULE_DATE = '2026-12-09';
export const DECISION_DAYS = 10;
export const EXTENSION_DAYS = 10;
export const APPEAL_DAYS = 30;
export const APPEAL_DECISION_DAYS = 7;
export const THIRD_PARTY_OBJECT_DAYS = 3;
export const NOTICE_GUIDE_DAYS = 3; // 이 도구의 실무 기준(법정 기한 아님)

/* 2026년 관공서의 공휴일 — 「관공서의 공휴일에 관한 규정」(대통령령 제36290호, 2026-05-01 시행).
   일요일은 따로 세지 않는다(토·일 판정은 요일로 한다). */
export const HOLIDAYS_2026 = [
  '2026-01-01',
  '2026-02-16', '2026-02-17', '2026-02-18',
  '2026-03-01', '2026-03-02',
  '2026-05-01',
  '2026-05-05',
  '2026-05-24', '2026-05-25',
  '2026-06-03', '2026-06-06',
  '2026-07-17',
  '2026-08-15', '2026-08-17',
  '2026-09-24', '2026-09-25', '2026-09-26',
  '2026-10-03', '2026-10-05', '2026-10-09',
  '2026-12-25',
];

export const STATUSES = {
  received: { ko: '접수', en: 'Received' },
  progress: { ko: '진행', en: 'In progress' },
  extended: { ko: '연장', en: 'Extended' },
  decided: { ko: '결정', en: 'Decided' },
  closed: { ko: '종결', en: 'Closed' },
  transferred: { ko: '이송', en: 'Transferred' },
  civil: { ko: '민원', en: 'Civil petition' },
};

export const DECISIONS = {
  open: { ko: '공개', en: 'Disclosed' },
  partial: { ko: '부분공개', en: 'Partly disclosed' },
  closed: { ko: '비공개', en: 'Not disclosed' },
  transfer: { ko: '이송', en: 'Transferred' },
  civil: { ko: '민원', en: 'Civil petition' },
  dismiss: { ko: '종결', en: 'Closed' },
};

const DAY = 86400000;
const pad = (n) => String(n).padStart(2, '0');

export function toMs(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  if (!m) return null;
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(ms);
  if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) return null;
  return ms;
}

export function fromMs(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function todayISO(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function parseDate(value, fallbackYear) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  let m = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/.exec(raw);
  if (m) return toMs(`${m[1]}-${pad(m[2])}-${pad(m[3])}`);
  m = /^(\d{1,2})[-./](\d{1,2})$/.exec(raw);
  if (m && fallbackYear) return toMs(`${fallbackYear}-${pad(m[1])}-${pad(m[2])}`);
  m = /^(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일$/.exec(raw);
  if (m) return toMs(`${m[1]}-${pad(m[2])}-${pad(m[3])}`);
  return null;
}

export function isWeekend(ms) {
  const d = new Date(ms).getUTCDay();
  return d === 0 || d === 6;
}

export function makeHolidaySet(list = HOLIDAYS_2026) {
  const set = new Set();
  for (const item of list) {
    const ms = toMs(item);
    if (ms != null) set.add(fromMs(ms));
  }
  return set;
}

export function isWorkday(ms, holidays) {
  return !isWeekend(ms) && !holidays.has(fromMs(ms));
}

/** n번째 근무일(첫날 산입, 토·공휴일 제외). 법 제29조②. */
export function nthWorkday(startMs, n, holidays) {
  let count = 0;
  let ms = startMs;
  let guard = 0;
  while (guard++ < 4000) {
    if (isWorkday(ms, holidays)) {
      count += 1;
      if (count === n) return ms;
    }
    ms += DAY;
  }
  return null;
}

/** start 다음 근무일부터 end(포함)까지의 근무일 수. end가 start보다 이르면 음수. */
export function workdaysBetween(startMs, endMs, holidays) {
  if (startMs === endMs) return 0;
  const forward = endMs > startMs;
  let a = forward ? startMs + DAY : endMs + DAY;
  const b = forward ? endMs : startMs;
  let n = 0;
  while (a <= b) {
    if (isWorkday(a, holidays)) n += 1;
    a += DAY;
  }
  return forward ? n : -n;
}

/** 근무일 기준 offset만큼 이동(0이면 같은 날). */
export function shiftWorkdays(ms, offset, holidays) {
  if (offset === 0) return ms;
  const dir = offset > 0 ? 1 : -1;
  let left = Math.abs(offset);
  let cur = ms;
  while (left > 0) {
    cur += dir * DAY;
    if (isWorkday(cur, holidays)) left -= 1;
  }
  return cur;
}

/* ── CSV ─────────────────────────────────────────────────── */

export function detectDelimiter(line) {
  const counts = [
    [',', (line.match(/,/g) || []).length],
    ['\t', (line.match(/\t/g) || []).length],
    [';', (line.match(/;/g) || []).length],
  ].sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ',';
}

export function splitLine(line, delim) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i += 1; }
      else quoted = !quoted;
    } else if (ch === delim && !quoted) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

const norm = (s) => String(s || '').toLowerCase().replace(/[\s_()[\].-]/g, '');

const COLUMNS = {
  id: ['청구번호', '접수번호', '관리번호', '번호', 'id', 'requestid', 'request', 'requestno', 'no'],
  received: ['접수일', '접수일자', '청구일', 'received', 'receiveddate', 'date'],
  status: ['처리상태', '상태', 'status', 'stage'],
  decided: ['결정일', '결정일자', 'decided', 'decisiondate'],
  decision: ['결정유형', '결정', '결과', 'decision', 'result'],
  notified: ['통지일', '결정통지일', 'notified', 'noticedate'],
  extReason: ['연장사유', '연장이유', 'extreason', 'extensionreason'],
  extNotified: ['연장통지일', '연장통지', 'extnotified', 'extensionnotice'],
  thirdNotified: ['제3자통지일', '제3자통지', 'thirdnotified', 'thirdpartynotice'],
  thirdObjection: ['제3자이의', '제3자비공개요청', 'thirdobjection'],
  reason: ['비공개근거', '비공개사유', '근거', 'reason', 'ground'],
  appealGuide: ['불복안내', '불복안내여부', 'appealguide'],
  appealFiled: ['이의신청일', '이의신청', 'appealfiled', 'appealdate'],
  appealDecided: ['이의신청결정일', '이의결정일', 'appealdecided'],
  feePaid: ['수수료납부일', '수수료', 'feepaid'],
  note: ['비고', '메모', 'note', 'memo'],
};

function findColumns(header) {
  const map = {};
  const normalized = header.map(norm);
  for (const [key, aliases] of Object.entries(COLUMNS)) {
    const aliasSet = aliases.map(norm);
    let idx = normalized.findIndex((h) => aliasSet.includes(h));
    if (idx < 0) idx = normalized.findIndex((h) => aliasSet.some((a) => a.length > 1 && h.includes(a)));
    if (idx >= 0) map[key] = idx;
  }
  return map;
}

const yes = (v) => /^(y|yes|예|o|✓|true|1|있음|실시)$/i.test(String(v || '').trim());

export function parseRegister(text) {
  const raw = String(text || '').replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  const lines = raw.split('\n');
  const firstIdx = lines.findIndex((l) => l.trim());
  if (firstIdx < 0) return { ok: false, error: 'empty' };
  const delim = detectDelimiter(lines[firstIdx]);
  const header = splitLine(lines[firstIdx], delim);
  const cols = findColumns(header);
  if (cols.received == null) return { ok: false, error: 'header', header };
  const rows = [];
  for (let i = firstIdx + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const cells = splitLine(lines[i], delim);
    const get = (k) => (cols[k] == null ? '' : String(cells[cols[k]] == null ? '' : cells[cols[k]]).trim());
    rows.push({
      line: i + 1,
      id: get('id'),
      receivedRaw: get('received'),
      statusRaw: get('status'),
      decidedRaw: get('decided'),
      decisionRaw: get('decision'),
      notifiedRaw: get('notified'),
      extReason: get('extReason'),
      extNotifiedRaw: get('extNotified'),
      thirdNotifiedRaw: get('thirdNotified'),
      thirdObjectionRaw: get('thirdObjection'),
      reason: get('reason'),
      appealGuideRaw: get('appealGuide'),
      appealFiledRaw: get('appealFiled'),
      appealDecidedRaw: get('appealDecided'),
      feePaidRaw: get('feePaid'),
      note: get('note'),
    });
  }
  return { ok: true, header, cols, rows, delim };
}

function mapStatus(raw, decided) {
  const s = norm(raw);
  if (/이송|transfer/.test(s)) return 'transferred';
  if (/민원|civil/.test(s)) return 'civil';
  if (/종결|closed|dismiss/.test(s)) return 'closed';
  if (/연장|extend/.test(s)) return 'extended';
  if (/결정|decid/.test(s)) return 'decided';
  if (/진행|progress|processing/.test(s)) return 'progress';
  if (/접수|received/.test(s)) return 'received';
  return decided ? 'decided' : 'progress';
}

function mapDecision(raw) {
  const s = norm(raw);
  if (/부분|partial|partly/.test(s)) return 'partial';
  if (/비공개|notdisclos|nondisclos|거부|deny|reject|withheld/.test(s)) return 'closed';
  if (/이송|transfer/.test(s)) return 'transfer';
  if (/민원|civil/.test(s)) return 'civil';
  if (/종결|dismiss/.test(s)) return 'dismiss';
  if (/공개|disclos|open/.test(s)) return 'open';
  return '';
}

/* ── 판정 ─────────────────────────────────────────────────── */

const WEIGHTS_DEADLINE = 40;
const WEIGHTS_EXTENSION = 20;
const WEIGHTS_NOTICE = 20;
const WEIGHTS_QUALITY = 20;

function gradeFor(score) {
  if (score >= 95) return 'A+';
  if (score >= 90) return 'A';
  if (score >= 85) return 'B+';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

export function analyze(text, opts = {}) {
  const parsed = parseRegister(text);
  if (!parsed.ok) return parsed;
  const todayMs = toMs(opts.today) ?? toMs(todayISO());
  const fallbackYear = new Date(todayMs).getUTCFullYear();
  const holidayList = Array.isArray(opts.holidays) ? opts.holidays : HOLIDAYS_2026;
  const holidays = makeHolidaySet(holidayList);
  if (!parsed.rows.length) return { ok: false, error: 'norows' };

  const seenIds = new Map();
  const items = [];
  for (const r of parsed.rows) {
    const id = r.id || '';
    if (id) seenIds.set(id, (seenIds.get(id) || 0) + 1);
    items.push({ r, id });
  }
  const dupIds = new Set([...seenIds.entries()].filter(([, n]) => n > 1).map(([id]) => id));

  const files = [];
  for (const { r, id } of items) {
    const problems = [];
    const received = parseDate(r.receivedRaw, fallbackYear);
    if (received == null) problems.push('received');
    const decided = parseDate(r.decidedRaw, fallbackYear);
    const notified = parseDate(r.notifiedRaw, fallbackYear);
    const extNotified = parseDate(r.extNotifiedRaw, fallbackYear);
    const thirdNotified = parseDate(r.thirdNotifiedRaw, fallbackYear);
    const appealFiled = parseDate(r.appealFiledRaw, fallbackYear);
    const appealDecided = parseDate(r.appealDecidedRaw, fallbackYear);
    const status = mapStatus(r.statusRaw, decided);
    const decision = mapDecision(r.decisionRaw);
    const hasExt = !!(r.extReason || r.extNotifiedRaw || status === 'extended');

    const baseDeadline = received == null ? null : nthWorkday(received, DECISION_DAYS, holidays);
    const extendedDeadline = hasExt && baseDeadline != null && r.extReason
      ? nthWorkday(baseDeadline + DAY, EXTENSION_DAYS, holidays)
      : null;
    const deadline = extendedDeadline || baseDeadline;

    let deadlineScore = WEIGHTS_DEADLINE;
    let lateDays = 0;
    let overdueDays = 0;
    let remaining = null;
    if (!id) problems.push('id');
    if (received == null) deadlineScore = 0;
    else if (decided != null) {
      if (decided > deadline) {
        lateDays = workdaysBetween(deadline, decided, holidays);
        deadlineScore = Math.max(0, WEIGHTS_DEADLINE - lateDays * 4);
        problems.push('late');
      }
      if (decided < received) problems.push('decided_before');
    } else if (status !== 'transferred' && status !== 'civil' && status !== 'closed') {
      if (todayMs > deadline) {
        overdueDays = workdaysBetween(deadline, todayMs, holidays);
        deadlineScore = Math.max(0, WEIGHTS_DEADLINE - overdueDays * 4);
        problems.push('overdue');
      } else {
        remaining = workdaysBetween(todayMs, deadline, holidays);
      }
    }

    let extensionScore = WEIGHTS_EXTENSION;
    if (hasExt) {
      if (!r.extReason) { extensionScore -= 9; problems.push('ext_no_reason'); }
      if (!r.extNotifiedRaw) { extensionScore -= 8; problems.push('ext_no_notice'); }
      else if (extNotified != null && baseDeadline != null && extNotified > baseDeadline) {
        extensionScore -= 6;
        problems.push('ext_notice_late');
      } else if (extNotified != null && received != null && extNotified < received) {
        extensionScore -= 6;
        problems.push('ext_notice_before');
      }
      if (!r.extReason && !r.extNotifiedRaw) extensionScore -= 3;
    } else if (r.extNotifiedRaw || r.extReason) {
      extensionScore -= 4;
      problems.push('ext_partial');
    }
    extensionScore = Math.max(0, extensionScore);

    let noticeScore = WEIGHTS_NOTICE;
    if (decided != null) {
      if (!notified) { noticeScore -= 9; problems.push('no_notice'); }
      else {
        if (notified < decided) { noticeScore -= 6; problems.push('notice_before'); }
        else if (workdaysBetween(decided, notified, holidays) > NOTICE_GUIDE_DAYS) {
          noticeScore -= 4;
          problems.push('notice_late');
        }
      }
      if (decision === 'closed' || decision === 'partial') {
        if (!r.reason) { noticeScore -= 8; problems.push('no_reason'); }
        if (!yes(r.appealGuideRaw)) { noticeScore -= 4; problems.push('no_appeal_guide'); }
      }
    } else if (notified) {
      noticeScore -= 5;
      problems.push('notice_without_decision');
    }
    if (status === 'decided' && !decided) { noticeScore -= 6; problems.push('status_no_decision'); }

    let appealDeadline = null;
    let appealDecisionDue = null;
    if (appealFiled != null) {
      const from = notified ?? decided ?? received;
      if (from != null) appealDeadline = nthWorkday(from, APPEAL_DAYS, holidays);
      if (appealDecided != null) {
        appealDecisionDue = nthWorkday(appealFiled, APPEAL_DECISION_DAYS, holidays);
        if (appealDecisionDue != null && appealDecided > appealDecisionDue) {
          noticeScore -= 6;
          problems.push('appeal_late');
        }
      } else if (appealDecisionDue == null) {
        appealDecisionDue = nthWorkday(appealFiled, APPEAL_DECISION_DAYS, holidays);
        if (appealDecisionDue != null && todayMs > appealDecisionDue) {
          noticeScore -= 5;
          problems.push('appeal_due');
        }
      }
      if (appealDeadline != null && appealFiled > appealDeadline) {
        noticeScore -= 5;
        problems.push('appeal_window_missed');
      }
    }
    noticeScore = Math.max(0, noticeScore);

    let qualityScore = WEIGHTS_QUALITY;
    if (!id) qualityScore -= 5;
    else if (dupIds.has(id)) { qualityScore -= 5; problems.push('dup'); }
    if (received == null) qualityScore -= 5;
    else {
      if (received > todayMs + 7 * DAY) { qualityScore -= 4; problems.push('future'); }
      if (decided != null && decided < received) qualityScore -= 3;
      if (notified != null && decided != null && notified < decided) qualityScore -= 2;
    }
    if (status === 'decided' && !decided) qualityScore -= 3;
    qualityScore = Math.max(0, qualityScore);

    const thirdObjection = yes(r.thirdObjectionRaw);
    if (thirdNotified != null) {
      if (decision === 'open' && thirdObjection) {
        // 공개 결정과 공개 실시일 사이 30일 — 실시일을 대장에 적지 않았다.
        const note = norm(r.note);
        if (!/30일|공개일|실시일|disclosure/.test(note)) {
          noticeScore = Math.max(0, noticeScore - 3);
          problems.push('third_gap_unrecorded');
        }
      }
      if (thirdObjection && !r.thirdNotifiedRaw) problems.push('objection_without_notice');
    }

    const total = deadlineScore + extensionScore + noticeScore + qualityScore;
    files.push({
      line: r.line,
      id: id || (opts.lang === 'en' ? '(no number)' : '(번호 없음)'),
      status,
      decision,
      received: received == null ? null : fromMs(received),
      baseDeadline: baseDeadline == null ? null : fromMs(baseDeadline),
      extendedDeadline: extendedDeadline == null ? null : fromMs(extendedDeadline),
      deadline: deadline == null ? null : fromMs(deadline),
      decided: decided == null ? null : fromMs(decided),
      notified: notified == null ? null : fromMs(notified),
      extReason: r.extReason || '',
      extNotified: extNotified == null ? null : fromMs(extNotified),
      thirdNotified: thirdNotified == null ? null : fromMs(thirdNotified),
      thirdObjection,
      reason: r.reason || '',
      appealGuide: yes(r.appealGuideRaw),
      appealFiled: appealFiled == null ? null : fromMs(appealFiled),
      appealDeadline: appealDeadline == null ? null : fromMs(appealDeadline),
      appealDecided: appealDecided == null ? null : fromMs(appealDecided),
      appealDecisionDue: appealDecisionDue == null ? null : fromMs(appealDecisionDue),
      score: Math.round(total * 10) / 10,
      axes: {
        deadline: Math.round(deadlineScore * 10) / 10,
        extension: Math.round(extensionScore * 10) / 10,
        notice: Math.round(noticeScore * 10) / 10,
        quality: Math.round(qualityScore * 10) / 10,
      },
      lateDays,
      overdueDays,
      remaining,
      problems,
    });
  }

  const avg = (key) => files.reduce((s, f) => s + f.axes[key], 0) / files.length;
  const axes = {
    deadline: Math.round(avg('deadline') * 10) / 10,
    extension: Math.round(avg('extension') * 10) / 10,
    notice: Math.round(avg('notice') * 10) / 10,
    quality: Math.round(avg('quality') * 10) / 10,
  };
  const score = Math.round((axes.deadline + axes.extension + axes.notice + axes.quality) * 10) / 10;
  const grade = gradeFor(score);

  const rowsWith = (pred) => files.filter(pred);
  const findings = [];
  const push = (code, severity, rows, data = {}) => {
    if (!rows.length) return;
    findings.push({ code, severity, rows: rows.map((f) => f.line), data: { n: rows.length, ...data } });
  };

  const overdue = rowsWith((f) => f.problems.includes('overdue'));
  push('overdue', 'high', overdue, { max: Math.max(0, ...overdue.map((f) => f.overdueDays)), ids: overdue.map((f) => f.id) });
  const dueSoon = rowsWith((f) => f.remaining != null && f.remaining <= 3);
  push('due_soon', dueSoon.length && dueSoon.some((f) => f.remaining === 0) ? 'high' : 'med', dueSoon, {
    today: dueSoon.filter((f) => f.remaining === 0).map((f) => f.id),
    soon: dueSoon.filter((f) => f.remaining > 0).map((f) => `${f.id} D-${f.remaining}`),
  });
  const late = rowsWith((f) => f.problems.includes('late'));
  push('late_decision', 'high', late, { max: Math.max(0, ...late.map((f) => f.lateDays)), ids: late.map((f) => f.id) });
  push('ext_no_reason', 'high', rowsWith((f) => f.problems.includes('ext_no_reason')));
  push('ext_no_notice', 'high', rowsWith((f) => f.problems.includes('ext_no_notice')));
  push('ext_notice_late', 'med', rowsWith((f) => f.problems.includes('ext_notice_late')));
  push('no_notice', 'high', rowsWith((f) => f.problems.includes('no_notice')));
  push('notice_late', 'med', rowsWith((f) => f.problems.includes('notice_late')));
  push('no_reason', 'high', rowsWith((f) => f.problems.includes('no_reason')));
  push('no_appeal_guide', 'med', rowsWith((f) => f.problems.includes('no_appeal_guide')));
  push('appeal_late', 'high', rowsWith((f) => f.problems.includes('appeal_late')));
  push('appeal_due', 'med', rowsWith((f) => f.problems.includes('appeal_due')));
  push('appeal_window_missed', 'med', rowsWith((f) => f.problems.includes('appeal_window_missed')));
  push('bad_dates', 'med', rowsWith((f) => f.problems.some((p) => ['decided_before', 'notice_before', 'ext_notice_before'].includes(p))));
  push('dup_id', 'med', rowsWith((f) => f.problems.includes('dup')), { ids: [...dupIds] });
  push('missing_id', 'low', rowsWith((f) => f.problems.includes('id')));
  push('future_received', 'med', rowsWith((f) => f.problems.includes('future')));
  push('status_no_decision', 'med', rowsWith((f) => f.problems.includes('status_no_decision')));
  push('third_gap_unrecorded', 'low', rowsWith((f) => f.problems.includes('third_gap_unrecorded')));

  // 품질 축에서 이미 빠진 항목은 문제 플래그로 남겨 두고, 여기서는 중복만 다시 센다.
  const counts = { high: 0, med: 0, low: 0 };
  for (const f of findings) counts[f.severity] += 1;

  const band = score >= 95 ? 'ready' : score >= 80 ? 'partial' : 'poor';

  return {
    ok: true,
    files,
    axes,
    score,
    grade,
    band,
    findings,
    counts,
    stats: {
      total: files.length,
      pending: rowsWith((f) => f.decided == null && !['transferred', 'civil', 'closed'].includes(f.status)).length,
      overdue: overdue.length,
      dueSoon: dueSoon.length,
      dueToday: dueSoon.filter((f) => f.remaining === 0).length,
      late: late.length,
      extended: rowsWith((f) => f.extendedDeadline).length,
      withAppeal: rowsWith((f) => f.appealFiled).length,
      oldest: files.map((f) => f.received).filter(Boolean).sort()[0] || null,
      ruleDate: RULE_DATE,
    },
  };
}

export function toCsv(result, lang = 'ko') {
  const en = lang === 'en';
  const head = en
    ? ['Request', 'Received', 'Status', 'Decision', 'Deadline', 'Decided', 'Notified', 'Late (workdays)', 'Overdue (workdays)', 'Score', 'Problems']
    : ['청구번호', '접수일', '상태', '결정', '결정기한', '결정일', '통지일', '지연(근무일)', '지남(근무일)', '점수', '문제'];
  const lines = [head.join(',')];
  const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  for (const f of result.files) {
    lines.push([
      f.id, f.received || '', STATUSES[f.status][en ? 'en' : 'ko'], f.decision ? DECISIONS[f.decision][en ? 'en' : 'ko'] : '',
      f.deadline || '', f.decided || '', f.notified || '', f.lateDays || '', f.overdueDays || '', f.score,
      f.problems.join(' '),
    ].map(esc).join(','));
  }
  return '\uFEFF' + lines.join('\n') + '\n';
}

export function statusName(key, lang = 'ko') {
  const s = STATUSES[key] || STATUSES.progress;
  return s[lang === 'en' ? 'en' : 'ko'];
}

export function decisionName(key, lang = 'ko') {
  const d = DECISIONS[key];
  return d ? d[lang === 'en' ? 'en' : 'ko'] : '';
}
