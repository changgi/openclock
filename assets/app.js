/*!
 * app.js — Openclock 화면. 셈은 openclock.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, toCsv, statusName, decisionName, VERSION, RULE_DATE, HOLIDAYS_2026, todayISO } from "./openclock.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

let state = null;
let filter = "all";
let regFilter = "all";

const AXES = [
  { key: "deadline", max: 40 },
  { key: "extension", max: 20 },
  { key: "notice", max: 20 },
  { key: "quality", max: 20 },
];

const COLORS = ["#1b3a46", "#a0522d", "#2f6b57", "#8a6a1f", "#5a4a7a"];

const T = {
  ko: {
    ready: (s) => `청구 ${NF.format(s.total)}건 · 진행 ${NF.format(s.pending)} · 오늘 마감 ${NF.format(s.dueToday)} · 기한 지남 ${NF.format(s.overdue)} · 기준일 ${s.today}`,
    empty: "대장을 기다리는 중입니다.",
    noDoc: "판정할 대장이 없습니다.",
    badHeader: (h) => `머리글에서 접수일 열을 찾지 못했습니다. 지금 머리글: ${h || "없음"}`,
    noRows: "접수일이 읽히는 행이 없습니다.",
    emptyTable: "표에 읽을 행이 없습니다.",
    band: {
      ready: "그대로 보고해도 되는 달 — 남은 것은 사람이 확인할 몫",
      partial: "시계가 걸린 청구가 있음 — 지난 것부터",
      poor: "먼저 볼 자리 많음 — 기한 지남·통지 누락부터",
    },
    scoreNote: (v) => `규칙 ${v}`,
    axesNote: (p) => `${p} / 4 축`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "기한과 기록에서 걸리는 자리를 찾지 못했습니다. 남은 것은 사람이 확인할 몫입니다.",
    axes: { deadline: "결정 기한", extension: "연장 관리", notice: "통지·기록", quality: "대장 품질" },
    code: {
      overdue: {
        title: (d) => `기한이 지난 청구 ${NF.format(d.n)}건`,
        text: (d) => `${d.ids.join(", ")} — 가장 긴 청구는 기한 다음 근무일부터 ${NF.format(d.max)}근무일이 지났습니다. 오늘 결정하지 않으면 그만큼 더 쌓입니다.`,
      },
      due_soon: {
        title: (d) => `오늘·3일 안에 끝나는 청구 ${NF.format(d.n)}건`,
        text: (d) => `${d.today.length ? `오늘 마감 ${d.today.join(", ")}. ` : ""}${d.soon.length ? `3일 안 ${d.soon.join(", ")}. ` : ""}연장하려면 기한 전에 사유와 통지를 남겨야 합니다.`,
      },
      late_decision: {
        title: (d) => `기한을 넘겨 결정한 청구 ${NF.format(d.n)}건`,
        text: (d) => `${d.ids.join(", ")} — 가장 늦은 결정은 기한보다 ${NF.format(d.max)}근무일 늦었습니다. 늦은 결정도 통지와 불복 안내를 갖춰야 합니다.`,
      },
      ext_no_reason: {
        title: (d) => `사유 없는 연장 ${NF.format(d.n)}건`,
        text: () => "연장통지일이나 처리상태만 연장으로 적혀 있고 연장사유가 비어 있습니다. 사유가 없으면 연장으로 인정되지 않아 기한이 원래대로 돌아갑니다.",
      },
      ext_no_notice: {
        title: (d) => `연장 통지가 빠진 청구 ${NF.format(d.n)}건`,
        text: () => "연장사유는 있지만 연장통지일이 비어 있습니다. 연장 사실과 사유는 청구인에게 지체 없이 문서로 알려야 합니다.",
      },
      ext_notice_late: {
        title: (d) => `연장 통지가 늦은 청구 ${NF.format(d.n)}건`,
        text: () => "연장통지일이 원래 기한 다음입니다. 기한이 끝난 뒤에야 연장을 알린 것으로, 청구인은 그때까지 기다린 셈입니다.",
      },
      no_notice: {
        title: (d) => `결정 통지가 빠진 청구 ${NF.format(d.n)}건`,
        text: () => "결정일은 있는데 통지일이 비어 있습니다. 비공개라면 지체 없이 문서로, 공개라면 공개 일시·장소를 밝혀 알려야 합니다.",
      },
      notice_late: {
        title: (d) => `결정 통지가 늦은 청구 ${NF.format(d.n)}건`,
        text: (d) => `결정일에서 ${d.n}건 모두 3근무일을 넘겨 통지했습니다. 이 도구의 실무 기준(3근무일)을 넘긴 것입니다.`,
      },
      no_reason: {
        title: (d) => `비공개 근거가 빠진 청구 ${NF.format(d.n)}건`,
        text: () => "비공개·부분공개로 결정했는데 근거가 적혀 있지 않습니다. 법 제9조①의 어느 호에 해당하는지와 불복 방법을 함께 밝혀야 합니다.",
      },
      no_appeal_guide: {
        title: (d) => `불복 안내가 빠진 청구 ${NF.format(d.n)}건`,
        text: () => "비공개·부분공개 결정에는 이의신청·행정심판·행정소송으로 다툴 수 있다는 사실과 절차를 함께 알려야 합니다.",
      },
      appeal_late: {
        title: (d) => `이의신청 결정이 늦은 건 ${NF.format(d.n)}건`,
        text: () => "이의신청은 받은 날부터 7일 안에 결정하고, 부득이하면 7일 범위에서 연장할 수 있습니다. 그 기한을 넘긴 결정입니다.",
      },
      appeal_due: {
        title: (d) => `이의신청 결정기한이 지난 건 ${NF.format(d.n)}건`,
        text: () => "이의신청 결정기한(7근무일)이 지났는데 결정일이 없습니다. 연장 사유와 통지가 있는지 확인하세요.",
      },
      appeal_window_missed: {
        title: (d) => `이의신청 기간을 넘긴 건 ${NF.format(d.n)}건`,
        text: () => "이의신청은 결정 통지를 받은 날(또는 청구 후 20일이 지난 날)부터 30일 안에 해야 합니다. 기록된 신청일이 그 기간을 넘었습니다.",
      },
      bad_dates: {
        title: (d) => `날짜 순서가 맞지 않는 행 ${NF.format(d.n)}건`,
        text: () => "결정일이 접수일보다 앞서거나, 통지일이 결정일보다 앞섭니다. 대장을 옮겨 적다 생긴 오류일 수 있으니 원문과 대조하세요.",
      },
      dup_id: {
        title: (d) => `청구번호가 겹치는 행 ${NF.format(d.n)}건`,
        text: (d) => `${d.ids.join(", ")} — 같은 번호가 두 번 이상 있습니다. 한 건을 두 번 세거나, 다른 청구를 같은 번호로 적었을 수 있습니다.`,
      },
      missing_id: {
        title: (d) => `청구번호가 비어 있는 행 ${NF.format(d.n)}건`,
        text: () => "번호가 없으면 기한은 세지만 추적과 보고에서 빠집니다. 접수번호를 채우세요.",
      },
      future_received: {
        title: (d) => `기준일보다 뒤에 접수된 행 ${NF.format(d.n)}건`,
        text: () => "아직 오지 않은 날짜가 접수일로 적혀 있습니다. 예정 접수라면 그대로 두되, 판정에서는 빼고 보세요.",
      },
      status_no_decision: {
        title: (d) => `상태는 결정인데 결정일이 없는 행 ${NF.format(d.n)}건`,
        text: () => "처리상태만 결정으로 바뀌고 결정일이 비어 있습니다. 기한 판정을 할 수 없습니다.",
      },
      third_gap_unrecorded: {
        title: (d) => `제3자 공개 간격이 기록되지 않은 행 ${NF.format(d.n)}건`,
        text: () => "제3자가 비공개를 요청했는데 공개하기로 했다면 결정일과 공개 실시일 사이에 최소 30일을 두어야 합니다. 비고에 실시일을 남기세요.",
      },
    },
    fixLost: (v) => `−${v.toFixed(1)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 사람이 확인할 몫입니다.",
    fixNote: (n) => `확인 ${NF.format(n)}건`,
    next: {
      deadline: "기한이 지난 청구부터 오늘 결정하고, 오늘 마감은 오전에 결재를 올려 통지까지 끝내세요. 연장이 필요하면 기한 전에 사유와 통지를 남기세요.",
      extension: "연장한 청구마다 연장사유와 연장통지일을 짝지어 채우세요. 사유가 없는 연장은 기한을 늘려 주지 않습니다.",
      notice: "결정일과 통지일을 같은 날로 남기고, 비공개·부분공개에는 근거와 불복 안내를 빠뜨리지 마세요.",
      quality: "청구번호·접수일을 먼저 채우고, 결정일·통지일의 순서를 원문과 대조하세요. 번호가 겹치면 한 건을 두 번 세게 됩니다.",
    },
    report: (r, extra) => {
      const L = [];
      L.push(`기준일 ${extra.today}, 공휴일 ${NF.format(extra.holidays)}일을 빼고 청구 ${NF.format(r.stats.total)}건(접수 ${extra.from || "—"}~${extra.to || "—"})을 판정했습니다.`);
      L.push(`오늘 마감 ${NF.format(r.stats.dueToday)}건, 3일 안 ${NF.format(r.stats.dueSoon)}건, 기한 지남 ${NF.format(r.stats.overdue)}건(가장 긴 ${NF.format(extra.maxOver)}근무일)입니다.`);
      L.push(`결정이 끝난 청구 가운데 기한을 넘긴 것은 ${NF.format(r.stats.late)}건(최대 ${NF.format(extra.maxLate)}근무일)이고, 진행 중은 ${NF.format(r.stats.pending)}건입니다.`);
      L.push(`연장은 ${NF.format(r.stats.extended)}건이며, 사유와 통지를 모두 갖춘 것은 ${NF.format(extra.extValid)}건입니다.`);
      L.push(`비공개·부분공개 결정 ${NF.format(extra.closedDecisions)}건 가운데 근거가 적힌 것은 ${NF.format(extra.withReason)}건, 불복 안내가 있는 것은 ${NF.format(extra.withGuide)}건입니다.`);
      L.push(`판정은 ${r.score.toFixed(1)}점 ${r.grade}이며, 네 축은 결정 기한 ${r.axes.deadline}/40 · 연장 관리 ${r.axes.extension}/20 · 통지·기록 ${r.axes.notice}/20 · 대장 품질 ${r.axes.quality}/20입니다.`);
      L.push(`이 판정은 공개 여부의 적법성, 비공개 조항의 타당성, 문서의 내용을 보지 못합니다. 기한의 최종 판단은 소속 기관의 법무·정보공개 담당과 법령 원문으로 확인하세요.`);
      return L;
    },
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 직접 선택해 주세요.",
    savedMd: "Markdown을 저장했습니다.",
    savedCsv: "CSV를 저장했습니다.",
    fileBig: "파일이 5MB보다 큽니다. 필요한 기간만 잘라 붙여넣어 주세요.",
    fileOk: (n) => `${NF.format(n)}행을 읽었습니다.`,
    fileError: "파일을 읽지 못했습니다.",
    stripNote: (n) => `${NF.format(n)}일`,
    timelineNote: (n) => `청구 ${NF.format(n)}건`,
    dday: {
      today: "오늘 마감",
      left: (n) => `D-${n}`,
      over: (n) => `지남 ${n}`,
      done: (n) => (n > 0 ? `늦게 결정 ${n}` : "기한 안 결정"),
      none: "결정일 없음",
    },
    ring: "남은 근무일",
    emptyTable: "표에 넣을 청구가 없습니다.",
    statusChip: { received: "접수", progress: "진행", extended: "연장", decided: "결정", closed: "종결", transferred: "이송", civil: "민원" },
    action: {
      over: "오늘 결정·통지",
      today: "오전 결재·통지",
      soon: "결재 상정",
      done: "통지 확인",
      idle: "기한 전 처리",
    },
    heroAlt: "표본 대장",
    holidayCount: (n) => `공휴일 ${n}일`,
  },
  en: {
    ready: (s) => `${NF.format(s.total)} requests · ${NF.format(s.pending)} open · due today ${NF.format(s.dueToday)} · overdue ${NF.format(s.overdue)} · as of ${s.today}`,
    empty: "Waiting for a register.",
    noDoc: "No register to judge.",
    badHeader: (h) => `No received-date column in the header. Header now: ${h || "none"}`,
    noRows: "No row has a readable received date.",
    emptyTable: "The table has no rows to read.",
    band: {
      ready: "A month you can report as it is — what remains is for a person to check",
      partial: "Requests on the clock — start with the ones that already passed",
      poor: "Many places to look first — overdue and missing notices before the score",
    },
    scoreNote: (v) => `rules ${v}`,
    axesNote: (p) => `${p} / 4 axes`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing was caught in the deadlines or the record. What remains is for a person to check.",
    axes: { deadline: "Decision deadline", extension: "Extension control", notice: "Notice & record", quality: "Register quality" },
    code: {
      overdue: {
        title: (d) => `${NF.format(d.n)} requests past the deadline`,
        text: (d) => `${d.ids.join(", ")} — the longest is ${NF.format(d.max)} working days past the deadline. Every day without a decision adds to it.`,
      },
      due_soon: {
        title: (d) => `${NF.format(d.n)} due today or within three days`,
        text: (d) => `${d.today.length ? `Due today: ${d.today.join(", ")}. ` : ""}${d.soon.length ? `Within three days: ${d.soon.join(", ")}. ` : ""}An extension needs its ground and notice recorded before the deadline.`,
      },
      late_decision: {
        title: (d) => `${NF.format(d.n)} decisions made after the deadline`,
        text: (d) => `${d.ids.join(", ")} — the latest was ${NF.format(d.max)} working days late. A late decision still needs notice and appeal guidance.`,
      },
      ext_no_reason: {
        title: (d) => `${NF.format(d.n)} extensions with no ground`,
        text: () => "The status or extension notice says extended, but the ground is blank. Without a ground the extension is not counted and the original deadline returns.",
      },
      ext_no_notice: {
        title: (d) => `${NF.format(d.n)} extensions never notified`,
        text: () => "There is a ground but no extension notice date. The fact and ground must be sent to the requester in writing without delay.",
      },
      ext_notice_late: {
        title: (d) => `${NF.format(d.n)} extension notices sent late`,
        text: () => "The extension was notified after the original deadline, so the requester waited without knowing.",
      },
      no_notice: {
        title: (d) => `${NF.format(d.n)} decisions never notified`,
        text: () => "A decision date is recorded but no notice date. A refusal must be notified in writing without delay; a disclosure must state the time and place.",
      },
      notice_late: {
        title: (d) => `${NF.format(d.n)} notices sent late`,
        text: (d) => `All ${d.n} were notified more than three working days after the decision — this tool's working limit, not a statutory one.`,
      },
      no_reason: {
        title: (d) => `${NF.format(d.n)} refusals with no ground`,
        text: () => "The request was refused or partly refused without stating which subparagraph of Article 9(1) applies or how to appeal.",
      },
      no_appeal_guide: {
        title: (d) => `${NF.format(d.n)} refusals with no appeal guidance`,
        text: () => "A refusal or partial disclosure must tell the requester how to object, seek an administrative appeal or bring an administrative suit.",
      },
      appeal_late: {
        title: (d) => `${NF.format(d.n)} appeal decisions late`,
        text: () => "An objection is decided within seven days, extendable once by seven. These went past it.",
      },
      appeal_due: {
        title: (d) => `${NF.format(d.n)} appeal decisions now due`,
        text: () => "The seven-working-day appeal decision period has passed with no decision. Check for an extension ground and notice.",
      },
      appeal_window_missed: {
        title: (d) => `${NF.format(d.n)} objections filed out of time`,
        text: () => "An objection must be filed within 30 days of the decision notice, or of 20 days after the request. The recorded date is past that.",
      },
      bad_dates: {
        title: (d) => `${NF.format(d.n)} rows with dates out of order`,
        text: () => "A decision before receipt, or a notice before the decision. Often a transcription error — check the original.",
      },
      dup_id: {
        title: (d) => `${NF.format(d.n)} rows share a request number`,
        text: (d) => `${d.ids.join(", ")} — the same number appears more than once. One request may be counted twice, or two were given one number.`,
      },
      missing_id: {
        title: (d) => `${NF.format(d.n)} rows with no request number`,
        text: () => "Without a number the deadline is still counted, but tracking and reporting lose the row. Fill in the receipt number.",
      },
      future_received: {
        title: (d) => `${NF.format(d.n)} rows received after the base date`,
        text: () => "A date that has not arrived is recorded as receipt. If it is a planned receipt, keep it but read it apart.",
      },
      status_no_decision: {
        title: (d) => `${NF.format(d.n)} rows marked decided with no date`,
        text: () => "The status says decided but the decision date is blank, so the deadline cannot be judged.",
      },
      third_gap_unrecorded: {
        title: (d) => `${NF.format(d.n)} rows missing the third-party disclosure gap`,
        text: () => "Where a third party objected and the agency decided to disclose, at least 30 days must sit between the decision and the disclosure. Record the disclosure date.",
      },
    },
    fixLost: (v) => `−${v.toFixed(1)} pts`,
    fixEmpty: "No points lost. What remains is for a person to check.",
    fixNote: (n) => `${NF.format(n)} to check`,
    next: {
      deadline: "Decide the overdue requests today, and take today's due ones through approval and notice before noon. If an extension is needed, record the ground and notice before the deadline.",
      extension: "For every extended request, fill the ground and the notice date as a pair. An extension without a ground does not move the deadline.",
      notice: "Record the decision and the notice on the same day, and never omit the ground and appeal guidance on a refusal.",
      quality: "Fill the request number and receipt date first, and check the order of decision and notice against the original. A repeated number counts one request twice.",
    },
    report: (r, extra) => {
      const L = [];
      L.push(`${NF.format(r.stats.total)} requests (received ${extra.from || "—"} to ${extra.to || "—"}) were judged as of ${extra.today}, with ${NF.format(extra.holidays)} public holidays excluded.`);
      L.push(`Due today ${NF.format(r.stats.dueToday)}, within three days ${NF.format(r.stats.dueSoon)}, past the deadline ${NF.format(r.stats.overdue)} (longest ${NF.format(extra.maxOver)} working days).`);
      L.push(`Of the decided requests, ${NF.format(r.stats.late)} missed the deadline (latest by ${NF.format(extra.maxLate)} working days); ${NF.format(r.stats.pending)} remain open.`);
      L.push(`There are ${NF.format(r.stats.extended)} extensions, ${NF.format(extra.extValid)} with both a ground and a notice.`);
      L.push(`Of ${NF.format(extra.closedDecisions)} refusals or partial refusals, ${NF.format(extra.withReason)} state a ground and ${NF.format(extra.withGuide)} give appeal guidance.`);
      L.push(`The verdict is ${r.score.toFixed(1)} ${r.grade}: decision deadline ${r.axes.deadline}/40, extension control ${r.axes.extension}/20, notice and record ${r.axes.notice}/20, register quality ${r.axes.quality}/20.`);
      L.push("This verdict does not see whether disclosure was lawful, whether a refusal ground holds, or what the documents say. Final judgment belongs to the information-disclosure and legal officers and the text of the law.");
      return L;
    },
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it yourself.",
    savedMd: "Markdown saved.",
    savedCsv: "CSV saved.",
    fileBig: "The file is over 5 MB. Paste only the period you need.",
    fileOk: (n) => `Read ${NF.format(n)} rows.`,
    fileError: "Could not read the file.",
    stripNote: (n) => `${NF.format(n)} days`,
    timelineNote: (n) => `${NF.format(n)} requests`,
    dday: {
      today: "Due today",
      left: (n) => `D-${n}`,
      over: (n) => `+${n} days`,
      done: (n) => (n > 0 ? `Late ${n}` : "In time"),
      none: "No decision date",
    },
    ring: "Working days left",
    emptyTable: "No request to show.",
    statusChip: { received: "Received", progress: "In progress", extended: "Extended", decided: "Decided", closed: "Closed", transferred: "Transferred", civil: "Civil petition" },
    action: {
      over: "Decide and notify today",
      today: "Approval and notice this morning",
      soon: "Send for approval",
      done: "Check the notice",
      idle: "Work before the deadline",
    },
    heroAlt: "Sample register",
    holidayCount: (n) => `${n} holidays`,
  },
};

const t = T[EN ? "en" : "ko"];

const sevCount = (r, sev) => r.findings.filter((f) => f.severity === sev).length;

function renderEmpty() {
  for (const id of ["#score", "#grade"]) $(id).textContent = "—";
  $("#gate").textContent = t.noDoc;
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low"]) $(id).textContent = "0";
  for (const id of ["#axis-bars", "#findings", "#clock-cards", "#day-strip", "#timeline", "#fix-cards", "#fix-list", "#report-body"]) $(id).innerHTML = "";
  $("#reg-table tbody").innerHTML = "";
  for (const id of ["#k-total", "#k-pending", "#k-today", "#k-soon", "#k-over"]) $(id).textContent = "0";
  for (const id of ["#strip-note", "#timeline-note"]) $(id).textContent = "—";
}

function currentHolidays() {
  const extra = ($("#holidays-text").value || "")
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));
  return [...new Set([...HOLIDAYS_2026, ...extra])];
}

function run() {
  const text = $("#doc-text").value;
  const today = $("#today-input").value || todayISO();
  state = analyze(text, { today, holidays: currentHolidays(), lang: EN ? "en" : "ko" });
  render();
}

function dayDiffLabel(f) {
  if (f.decided) return t.dday.done(f.lateDays || 0);
  if (f.overdueDays > 0) return t.dday.over(f.overdueDays);
  if (f.remaining === 0) return t.dday.today;
  if (f.remaining != null) return t.dday.left(f.remaining);
  return t.dday.none;
}

function render() {
  const r = state;
  if (!r || r.ok === false) {
    if (r && r.error === "header") $("#input-status").textContent = t.badHeader(r.header ? r.header.join(", ") : "");
    else if (r && r.error === "empty") $("#input-status").textContent = t.emptyTable;
    else if (r && r.error === "norows") $("#input-status").textContent = t.noRows;
    renderEmpty();
    return;
  }
  const dates = r.files.map((f) => f.received).filter(Boolean).sort();
  $("#input-status").textContent = t.ready({ ...r.stats, today: $("#today-input").value });
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#score-note").textContent = t.scoreNote(r.ruleDate);
  const passed = AXES.filter((a) => r.axes[a.key] >= a.max * 0.9).length;
  $("#axes-note").textContent = t.axesNote(passed);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#c-high").textContent = String(sevCount(r, "high"));
  $("#c-med").textContent = String(sevCount(r, "med"));
  $("#c-low").textContent = String(sevCount(r, "low"));

  $("#k-total").textContent = NF.format(r.stats.total);
  $("#k-pending").textContent = NF.format(r.stats.pending);
  $("#k-today").textContent = NF.format(r.stats.dueToday);
  $("#k-soon").textContent = NF.format(r.stats.dueSoon - r.stats.dueToday);
  $("#k-over").textContent = NF.format(r.stats.overdue);

  renderAxes(r);
  renderFindings(r);
  renderClocks(r);
  renderStrip(r);
  renderTimeline(r);
  renderRegister(r);
  renderFixes(r);
  renderReport(r);

  window.__ocDates = dates;
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const a of AXES) {
    const v = r.axes[a.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= a.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = t.axes[a.key];
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / a.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${a.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const c = t.code[f.code] || { title: () => f.code, text: () => "" };
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = c.title(f.data);
    head.appendChild(h);
    if (f.rows.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = EN
        ? `row ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` +${f.rows.length - 8}` : ""}`
        : `행 ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` 외 ${f.rows.length - 8}행` : ""}`;
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = c.text(f.data);
    body.append(head, p);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function urgency(f) {
  if (f.overdueDays > 0) return 0;
  if (f.remaining === 0) return 1;
  if (f.remaining != null && f.remaining <= 3) return 2;
  if (!f.decided) return 3;
  return 4;
}

function renderClocks(r) {
  const box = $("#clock-cards");
  box.innerHTML = "";
  const list = r.files.slice().sort((a, b) => urgency(a) - urgency(b) || (a.remaining ?? 99) - (b.remaining ?? 99)).slice(0, 4);
  for (const f of list) {
    const card = document.createElement("article");
    card.className = "clock-card";
    card.dataset.k = f.overdueDays > 0 ? "over" : f.remaining === 0 ? "today" : f.remaining != null && f.remaining <= 3 ? "soon" : "idle";
    const ring = document.createElement("div");
    ring.className = "clock-ring";
    const pct = f.overdueDays > 0 ? 1 : f.remaining != null ? Math.max(0.08, 1 - f.remaining / 10) : 1;
    const R = 32;
    const C = 2 * Math.PI * R;
    ring.innerHTML = `<svg viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
      <circle cx="40" cy="40" r="${R}" class="ring-track"></circle>
      <circle cx="40" cy="40" r="${R}" class="ring-fill" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - pct)).toFixed(1)}" transform="rotate(-90 40 40)"></circle>
    </svg><span class="clock-ring__label">${dayDiffLabel(f)}</span>`;
    const body = document.createElement("div");
    body.className = "clock-card__body";
    const id = document.createElement("b");
    id.className = "clock-card__id";
    id.textContent = f.id;
    const meta = document.createElement("span");
    meta.className = "clock-card__meta";
    meta.textContent = `${f.deadline || "—"} · ${t.statusChip[f.status]}`;
    const act = document.createElement("span");
    act.className = "clock-card__act";
    act.textContent = f.overdueDays > 0 ? t.action.over : f.remaining === 0 ? t.action.today : f.remaining != null && f.remaining <= 3 ? t.action.soon : f.decided ? t.action.done : t.action.idle;
    body.append(id, meta, act);
    card.append(ring, body);
    box.appendChild(card);
  }
  if (!list.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.emptyTable;
    box.appendChild(p);
  }
}

function renderStrip(r) {
  const box = $("#day-strip");
  box.innerHTML = "";
  const todayMs = Date.parse($("#today-input").value + "T00:00:00Z");
  const counts = new Map();
  for (const f of r.files) {
    if (f.deadline && !f.decided) counts.set(f.deadline, (counts.get(f.deadline) || 0) + 1);
  }
  const max = Math.max(1, ...counts.values());
  for (let i = 0; i < 14; i++) {
    const ms = todayMs + i * 86400000;
    const d = new Date(ms);
    const iso = d.toISOString().slice(0, 10);
    const n = counts.get(iso) || 0;
    const cell = document.createElement("div");
    cell.className = "day-cell";
    cell.dataset.today = i === 0 ? "1" : "0";
    cell.dataset.weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6 ? "1" : "0";
    cell.dataset.due = n > 0 ? "1" : "0";
    const bar = document.createElement("i");
    bar.style.height = `${8 + (n / max) * 54}px`;
    const num = document.createElement("b");
    num.textContent = String(n || "");
    const day = document.createElement("span");
    day.textContent = EN ? ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][d.getUTCDay()] : ["일", "월", "화", "수", "목", "금", "토"][d.getUTCDay()];
    const date = document.createElement("em");
    date.textContent = `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
    cell.append(bar, num, day, date);
    box.appendChild(cell);
  }
  $("#strip-note").textContent = t.stripNote(14);
}

function renderTimeline(r) {
  const box = $("#timeline");
  box.innerHTML = "";
  const files = r.files.filter((f) => f.received && f.deadline);
  if (!files.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.emptyTable;
    box.appendChild(p);
    return;
  }
  const todayMs = Date.parse($("#today-input").value + "T00:00:00Z");
  const dates = files.flatMap((f) => [f.received, f.deadline, f.decided].filter(Boolean).map((s) => Date.parse(s + "T00:00:00Z")));
  const min = Math.min(...dates, todayMs);
  const max = Math.max(...dates, todayMs);
  const span = Math.max(1, max - min);
  const W = 720;
  const L = 96;
  const R = 16;
  const TOP = 24;
  const ROW = 26;
  const H = TOP + files.length * ROW + 18;
  const x = (ms) => L + ((ms - min) / span) * (W - L - R);

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("class", "timeline-svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", EN ? "Deadline of each request" : "청구별 결정기한");

  const todayLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
  todayLine.setAttribute("x1", x(todayMs));
  todayLine.setAttribute("x2", x(todayMs));
  todayLine.setAttribute("y1", 12);
  todayLine.setAttribute("y2", H - 12);
  todayLine.setAttribute("class", "tl-today");
  svg.appendChild(todayLine);
  const todayText = document.createElementNS("http://www.w3.org/2000/svg", "text");
  todayText.setAttribute("x", x(todayMs) + 4);
  todayText.setAttribute("y", 10);
  todayText.setAttribute("class", "tl-label");
  todayText.textContent = EN ? "today" : "기준일";
  svg.appendChild(todayText);

  files.forEach((f, i) => {
    const y = TOP + i * ROW;
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", 4);
    label.setAttribute("y", y + 12);
    label.setAttribute("class", "tl-name");
    label.textContent = (f.id || "—").slice(0, 16);
    svg.appendChild(label);

    const recv = Date.parse(f.received + "T00:00:00Z");
    const base = Date.parse(f.baseDeadline + "T00:00:00Z");
    const end = Date.parse(f.deadline + "T00:00:00Z");
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", x(recv));
    rect.setAttribute("y", y + 3);
    rect.setAttribute("width", Math.max(2, x(base) - x(recv)));
    rect.setAttribute("height", 14);
    rect.setAttribute("rx", 3);
    rect.setAttribute("class", "tl-base");
    svg.appendChild(rect);

    if (f.extendedDeadline) {
      const ex = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      ex.setAttribute("x", x(base));
      ex.setAttribute("y", y + 3);
      ex.setAttribute("width", Math.max(2, x(end) - x(base)));
      ex.setAttribute("height", 14);
      ex.setAttribute("rx", 3);
      ex.setAttribute("class", "tl-ext");
      svg.appendChild(ex);
    }

    if (f.decided) {
      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("cx", x(Date.parse(f.decided + "T00:00:00Z")));
      dot.setAttribute("cy", y + 10);
      dot.setAttribute("r", 4.5);
      dot.setAttribute("class", f.lateDays > 0 ? "tl-dot late" : "tl-dot on");
      svg.appendChild(dot);
    }
  });

  const ticks = 4;
  for (let i = 0; i < ticks; i++) {
    const ms = min + (span * i) / (ticks - 1);
    const dt = new Date(ms);
    const tx = document.createElementNS("http://www.w3.org/2000/svg", "text");
    tx.setAttribute("x", x(ms));
    tx.setAttribute("y", H - 2);
    tx.setAttribute("text-anchor", i === 0 ? "start" : i === ticks - 1 ? "end" : "middle");
    tx.setAttribute("class", "tl-axis");
    tx.textContent = `${dt.getUTCMonth() + 1}/${dt.getUTCDate()}`;
    svg.appendChild(tx);
  }
  box.appendChild(svg);
  $("#timeline-note").textContent = t.timelineNote(files.length);
}

function renderRegister(r) {
  const tb = $("#reg-table tbody");
  tb.innerHTML = "";
  let list = r.files;
  if (regFilter === "urgent") list = list.filter((f) => f.overdueDays > 0 || (f.remaining != null && f.remaining <= 3));
  else if (regFilter === "pending") list = list.filter((f) => !f.decided && !["transferred", "civil", "closed"].includes(f.status));
  else if (regFilter === "done") list = list.filter((f) => f.decided || ["closed", "transferred", "civil"].includes(f.status));
  if (!list.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.textContent = t.emptyTable;
    tr.appendChild(td);
    tb.appendChild(tr);
    return;
  }
  for (const f of list) {
    const tr = document.createElement("tr");
    const cells = [f.id, f.received || "—", t.statusChip[f.status], f.deadline || "—", f.decided || "—", f.notified || "—"];
    for (const v of cells) {
      const td = document.createElement("td");
      td.textContent = v;
      tr.appendChild(td);
    }
    const dd = document.createElement("td");
    const chip = document.createElement("span");
    chip.className = "vc-chip";
    chip.dataset.k = f.overdueDays > 0 ? "over" : f.remaining === 0 ? "today" : f.decided && f.lateDays > 0 ? "late" : f.decided ? "ok" : "wait";
    chip.textContent = dayDiffLabel(f);
    dd.appendChild(chip);
    tr.appendChild(dd);
    const sc = document.createElement("td");
    sc.className = "num";
    sc.textContent = f.score.toFixed(1);
    tr.appendChild(sc);
    tb.appendChild(tr);
  }
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = AXES.map((a) => ({ a, lost: Math.round((a.max - r.axes[a.key]) * 10) / 10 })).sort((x, y) => y.lost - x.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ a, lost }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = t.axes[a.key];
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(lost);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    next.textContent = t.next[a.key];
    card.append(num, h, lostEl, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 12)) {
    const c = t.code[f.code] || { title: () => f.code, text: () => "" };
    const li = document.createElement("li");
    li.textContent = `${c.title(f.data)} — ${c.text(f.data)}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function reportExtras(r) {
  const today = $("#today-input").value;
  const holidays = currentHolidays().length;
  const received = r.files.map((f) => f.received).filter(Boolean).sort();
  const maxOver = Math.max(0, ...r.files.map((f) => f.overdueDays || 0));
  const maxLate = Math.max(0, ...r.files.map((f) => f.lateDays || 0));
  const ext = r.files.filter((f) => f.extendedDeadline);
  const extValid = ext.filter((f) => f.extReason && f.extNotified).length;
  const closedDecisions = r.files.filter((f) => f.decision === "closed" || f.decision === "partial");
  return {
    today, holidays, from: received[0], to: received[received.length - 1], maxOver, maxLate,
    extValid, closedDecisions: closedDecisions.length,
    withReason: closedDecisions.filter((f) => f.reason).length,
    withGuide: closedDecisions.filter((f) => f.appealGuide).length,
  };
}

function reportLines(r) {
  return t.report(r, reportExtras(r));
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of reportLines(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function useSample(kind, focus = true) {
  const today = $("#today-input").value || todayISO();
  $("#doc-text").value = sample(kind, EN ? "en" : "ko", today);
  run();
  if (focus) $("#doc-text").focus({ preventScroll: true });
}

function wire() {
  $("#today-input").addEventListener("change", run);
  $("#run-btn").addEventListener("click", run);
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    state = null;
    renderEmpty();
    $("#input-status").textContent = t.empty;
    $("#doc-text").focus();
  });
  $("#sample-busy").addEventListener("click", () => useSample("busy"));
  $("#sample-busy-2").addEventListener("click", () => useSample("busy"));
  $("#sample-clean").addEventListener("click", () => useSample("clean"));

  $("#holiday-toggle").addEventListener("click", () => {
    const box = $("#holiday-box");
    const open = box.hidden;
    box.hidden = !open;
    $("#holiday-toggle").setAttribute("aria-expanded", String(open));
    if (open) $("#holidays-text").focus();
  });
  $("#holidays-text").addEventListener("change", run);

  $("#file-input").addEventListener("change", async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      $("#input-status").textContent = t.fileBig;
      return;
    }
    try {
      const text = await file.text();
      $("#doc-text").value = text;
      $("#input-status").textContent = t.fileOk(text.split(/\r?\n/).filter((l) => l.trim()).length - 1);
      run();
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $$(".seg").forEach((b) => {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      $$(".seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFindings(state);
    });
  });
  $$(".reg-seg").forEach((b) => {
    b.addEventListener("click", () => {
      regFilter = b.dataset.status;
      $$(".reg-seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderRegister(state);
    });
  });

  $("#copy-report").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    copyText(reportLines(state).map((l, i) => `${i + 1}. ${l}`).join("\n"), $("#report-status"));
  });
  $("#export-md").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    const md = `# ${EN ? "Information disclosure — deadline review" : "정보공개 청구 기한 판정"}\n\n` + reportLines(state).map((l) => `- ${l}`).join("\n") + "\n";
    download("openclock-report.md", md, "text/markdown;charset=utf-8");
    $("#report-status").textContent = t.savedMd;
  });
  $("#export-csv").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    download("openclock-register.csv", toCsv(state, EN ? "en" : "ko"), "text/csv;charset=utf-8");
    $("#report-status").textContent = t.savedCsv;
  });
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
$("#today-input").value = todayISO();
$("#holidays-text").value = "";
useSample("busy", false);
