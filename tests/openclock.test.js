import { describe, it, expect } from "vitest";
import {
  analyze, parseRegister, toCsv, nthWorkday, workdaysBetween, shiftWorkdays,
  toMs, fromMs, makeHolidaySet, HOLIDAYS_2026, VERSION, RULE_DATE,
} from "../assets/openclock.js";
import { sample } from "../data/samples.js";

const TODAY = "2026-12-09";
const H = makeHolidaySet(HOLIDAYS_2026);
const d = (iso) => fromMs(nthWorkday(toMs(iso), 10, H));
const codes = (r) => r.findings.map((f) => f.code);
const row = (r, id) => r.files.find((f) => f.id === id);

describe("기간 계산 — 법 제29조②", () => {
  it("첫날을 산입하고 토·일을 뺀다", () => {
    expect(d("2026-11-02")).toBe("2026-11-13"); // 월요일 접수 → 10번째 근무일
    expect(d("2026-12-04")).toBe("2026-12-17"); // 금요일 접수
    expect(d("2026-12-05")).toBe("2026-12-18"); // 토요일 접수는 월요일이 1일째
  });

  it("공휴일을 뺀다 — 추석 연휴", () => {
    expect(d("2026-09-18")).toBe("2026-10-06");
  });

  it("연장은 기한 다음 날부터 10일", () => {
    const base = nthWorkday(toMs("2026-11-12"), 10, H);
    expect(fromMs(base)).toBe("2026-11-25");
    expect(fromMs(nthWorkday(base + 86400000, 10, H))).toBe("2026-12-09");
  });

  it("근무일 거리와 이동", () => {
    expect(workdaysBetween(toMs("2026-12-07"), toMs("2026-12-09"), H)).toBe(2);
    expect(workdaysBetween(toMs("2026-12-09"), toMs("2026-12-07"), H)).toBe(-2);
    expect(fromMs(shiftWorkdays(toMs("2026-12-09"), -7, H))).toBe("2026-11-30");
    expect(fromMs(shiftWorkdays(toMs("2026-12-09"), 3, H))).toBe("2026-12-14");
  });

  it("내장 공휴일은 2026년 22일", () => {
    expect(HOLIDAYS_2026.length).toBe(22);
  });
});

describe("대장 읽기", () => {
  it("한국어 머리글을 읽는다", () => {
    const p = parseRegister("청구번호,접수일,처리상태,결정일\nR-1,2026-11-02,진행,");
    expect(p.ok).toBe(true);
    expect(p.rows.length).toBe(1);
    expect(p.rows[0].id).toBe("R-1");
  });

  it("영문 머리글과 탭을 읽는다", () => {
    const p = parseRegister("Request\tReceived\tStatus\nR-1\t2026-11-02\tIn progress");
    expect(p.ok).toBe(true);
    expect(p.delim).toBe("\t");
    expect(p.rows[0].receivedRaw).toBe("2026-11-02");
  });

  it("따옴표 안의 쉼표를 지킨다", () => {
    const p = parseRegister('청구번호,접수일,비고\nR-1,2026-11-02,"가, 나"');
    expect(p.rows[0].note).toBe("가, 나");
  });

  it("접수일 열이 없으면 header 오류", () => {
    expect(parseRegister("번호,상태\n1,진행").error).toBe("header");
  });

  it("빈 입력은 empty", () => {
    expect(parseRegister(" \n\n").error).toBe("empty");
  });
});

describe("표본 판정", () => {
  const busy = analyze(sample("busy", "ko", TODAY), { today: TODAY });
  const clean = analyze(sample("clean", "ko", TODAY), { today: TODAY });

  it("손볼 곳이 있는 달 — 92.9 A", () => {
    expect(busy.ok).toBe(true);
    expect(busy.score).toBe(92.9);
    expect(busy.grade).toBe("A");
    expect(busy.axes).toEqual({ deadline: 36.7, extension: 19.3, notice: 17.3, quality: 19.6 });
  });

  it("기한 지남 2건 · 오늘 마감 1건 · 지연 결정 2건", () => {
    expect(busy.stats.total).toBe(12);
    expect(busy.stats.overdue).toBe(2);
    expect(busy.stats.dueToday).toBe(1);
    expect(busy.stats.late).toBe(2);
    expect(busy.stats.pending).toBe(7);
  });

  it("발견 항목 코드가 모두 잡힌다", () => {
    expect(codes(busy)).toEqual(expect.arrayContaining([
      "overdue", "due_soon", "late_decision", "ext_no_reason", "no_notice", "no_reason", "no_appeal_guide", "missing_id",
    ]));
  });

  it("기한 지남은 근무일로 센다", () => {
    expect(row(busy, "R-2026-0143").overdueDays).toBe(2);
    expect(row(busy, "R-2026-0150").overdueDays).toBe(6);
    expect(row(busy, "R-2026-0150").problems).toContain("ext_no_reason");
  });

  it("연장은 사유와 통지가 모두 있어야 인정된다", () => {
    expect(row(busy, "R-2026-0145").extendedDeadline).toBe("2026-12-09");
    expect(row(busy, "R-2026-0145").score).toBe(100);
    expect(row(busy, "R-2026-0150").extendedDeadline).toBeNull();
  });

  it("잘 관리된 달 — 100 A+, 발견 0", () => {
    expect(clean.score).toBe(100);
    expect(clean.grade).toBe("A+");
    expect(clean.findings.length).toBe(0);
    expect(clean.stats.overdue).toBe(0);
    expect(clean.stats.extended).toBe(1);
  });

  it("영문 표본도 같은 점수", () => {
    const en = analyze(sample("busy", "en", TODAY), { today: TODAY });
    expect(en.score).toBe(busy.score);
    expect(en.files.length).toBe(12);
  });
});

describe("개별 규칙", () => {
  const base = "청구번호,접수일,처리상태,결정일,결정유형,통지일,연장사유,연장통지일,비공개근거,불복안내\n";

  it("결정이 기한을 넘으면 late", () => {
    const r = analyze(base + "R-1,2026-11-02,결정,2026-11-16,공개,2026-11-16,,,,", { today: TODAY });
    expect(r.files[0].lateDays).toBe(1);
    expect(r.files[0].problems).toContain("late");
  });

  it("연장 사유만 있고 통지가 없으면 ext_no_notice", () => {
    const r = analyze(base + "R-1,2026-11-10,연장,,,청구량 과다,,,", { today: TODAY });
    expect(r.files[0].problems).toContain("ext_no_notice");
  });

  it("비공개 결정에 근거·불복 안내가 없으면 잡는다", () => {
    const r = analyze(base + "R-1,2026-11-02,결정,2026-11-10,비공개,2026-11-10,,,,", { today: TODAY });
    expect(r.files[0].problems).toEqual(expect.arrayContaining(["no_reason", "no_appeal_guide"]));
  });

  it("번호가 비면 missing_id", () => {
    const r = analyze(base + ",2026-11-02,진행,,,,,,,", { today: TODAY });
    expect(r.files[0].problems).toContain("id");
    expect(codes(r)).toContain("missing_id");
  });
});

describe("내보내기", () => {
  it("CSV 에 BOM 과 머리글", () => {
    const r = analyze(sample("busy", "ko", TODAY), { today: TODAY });
    const csv = toCsv(r, "ko");
    expect(csv.charCodeAt(0)).toBe(0xFEFF);
    expect(csv.split("\n")[0]).toContain("청구번호");
    expect(csv.split("\n").length).toBe(14);
  });

  it("버전과 규칙 날짜", () => {
    expect(VERSION).toBe("1.0.0");
    expect(RULE_DATE).toBe("2026-12-09");
  });
});
