/*! 표본 — 가상 기관의 정보공개 청구 대장. 날짜는 기준일에서 근무일 단위로 만들어
    어느 날 열어도 같은 D-day 장면이 재현된다. 값은 모두 가상이다. */
import { shiftWorkdays, fromMs, toMs, HOLIDAYS_2026, makeHolidaySet, STATUSES, DECISIONS, todayISO } from '../assets/openclock.js';

const BUSY = [
  { id: 'R-2026-0141', r: -27, s: 'closed', d: -19, dec: 'open', n: -19 },
  { id: 'R-2026-0142', r: -7, s: 'progress' },
  { id: 'R-2026-0143', r: -11, s: 'progress' },
  { id: 'R-2026-0144', r: -17, s: 'decided', d: -7, dec: 'open', n: -7 },
  { id: 'R-2026-0145', r: -19, s: 'extended', ext: { ko: '청구량 과다', en: 'Volume of the request' }, extN: -13 },
  { id: 'R-2026-0146', r: -3, s: 'progress', third: -2 },
  { id: 'R-2026-0147', r: -1, s: 'received' },
  { id: 'R-2026-0148', r: -32, s: 'decided', d: -22, dec: 'closed', n: -22 },
  { id: 'R-2026-0149', r: -42, s: 'closed', d: -33, dec: 'open', n: -33, appeal: -27, appealDec: -21 },
  { id: 'R-2026-0150', r: -15, s: 'progress', extN: -8 },
  { id: 'R-2026-0151', r: -5, s: 'decided', d: -3, dec: 'closed' },
  { id: '', r: -4, s: 'progress' },
];

const CLEAN = [
  { id: 'R-2026-0201', r: -27, s: 'closed', d: -21, dec: 'open', n: -21 },
  { id: 'R-2026-0202', r: -22, s: 'closed', d: -14, dec: 'open', n: -14 },
  { id: 'R-2026-0203', r: -17, s: 'closed', d: -9, dec: 'open', n: -9 },
  { id: 'R-2026-0204', r: -12, s: 'closed', d: -4, dec: 'open', n: -4 },
  { id: 'R-2026-0205', r: -7, s: 'closed', d: 0, dec: 'open', n: 0 },
  { id: 'R-2026-0206', r: -6, s: 'extended', ext: { ko: '청구량 과다', en: 'Volume of the request' }, extN: 1 },
  { id: 'R-2026-0207', r: -3, s: 'closed', d: -1, dec: 'open', n: -1 },
  { id: 'R-2026-0208', r: -2, s: 'closed', d: 2, dec: 'closed', n: 2, reason: { ko: '개인정보 보호법 제15조', en: 'Personal Information Protection Act, art. 15' }, guide: true },
  { id: 'R-2026-0209', r: -1, s: 'progress' },
  { id: 'R-2026-0210', r: -5, s: 'closed', d: 1, dec: 'open', n: 1, appeal: 3, appealDec: 7 },
  { id: 'R-2026-0211', r: -10, s: 'closed', d: -3, dec: 'open', n: -3 },
  { id: 'R-2026-0212', r: -4, s: 'closed', d: 0, dec: 'open', n: 0 },
];

const HEAD_KO = ['청구번호', '접수일', '처리상태', '결정일', '결정유형', '통지일', '연장사유', '연장통지일', '제3자통지일', '제3자비공개요청', '비공개근거', '불복안내', '이의신청일', '이의신청결정일', '비고'];
const HEAD_EN = ['Request', 'Received', 'Status', 'Decided', 'Decision', 'Notified', 'Extension reason', 'Extension notice', 'Third-party notice', 'Third-party objection', 'Grounds', 'Appeal guide', 'Appeal filed', 'Appeal decided', 'Note'];

export function buildSample(rows, lang, today) {
  const en = lang === 'en';
  const start = toMs(today) ?? toMs(todayISO());
  const holidays = makeHolidaySet(HOLIDAYS_2026);
  const date = (off) => (off == null ? '' : fromMs(shiftWorkdays(start, off, holidays)));
  const q = (v) => (/[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
  const lines = [(en ? HEAD_EN : HEAD_KO).join(',')];
  for (const o of rows) {
    const cells = [
      o.id || '', date(o.r), STATUSES[o.s][en ? 'en' : 'ko'], date(o.d), o.dec ? DECISIONS[o.dec][en ? 'en' : 'ko'] : '',
      date(o.n), o.ext ? o.ext[en ? 'en' : 'ko'] : '', date(o.extN), date(o.third),
      o.thirdObj ? 'Y' : '', o.reason ? o.reason[en ? 'en' : 'ko'] : '', o.guide ? 'Y' : '',
      date(o.appeal), date(o.appealDec), o.note ? o.note[en ? 'en' : 'ko'] : '',
    ];
    lines.push(cells.map(q).join(','));
  }
  return lines.join('\n');
}

export function sample(kind, lang = 'ko', today = todayISO()) {
  return buildSample(kind === 'clean' ? CLEAN : BUSY, lang, today);
}
