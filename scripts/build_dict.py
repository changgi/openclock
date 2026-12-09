#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Hygro 영문 사전을 만든다(키 = 화면에 보이는 한국어 그대로).

  python3 scripts/build_dict.py     → data/i18n-ko-en.json
"""
from __future__ import annotations

import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]

DICT = {
    "__title_en": "Hygro — A storage-climate verdict from one log",
    "__meta": {
        "og:locale": "en_US",
        "og:title": "A storage-climate verdict from one log",
        "og:description": "Paste a storage log and Hygro compares every reading with the legal band (paper 20±2°C, 50±5%), then names excursions, daily swings, mould risk and missing days by zone. The log never leaves the browser.",
        "twitter:title": "Hygro — A storage-climate verdict from one log",
        "twitter:description": "Excursions and mould risk by zone on one screen. In the browser only.",
        "description": "Paste a storage temperature and humidity log and Hygro compares each reading with the legal band (paper 20±2°C, 50±5%) and flags excursions, daily swings, mould risk and missing days by zone. The log never leaves the browser.",
    },
    "__css": "",
    # ── 머리말 · 내비 ─────────────────────────────────────────────
    "Hygro 홈": "Hygro home",
    "서고 환경 일지 판정": "Storage climate verdict",
    "주요 섹션": "Main sections",
    "일지": "Log",
    "판정": "Verdict",
    "서고": "Zones",
    "흐름": "Trend",
    "할 일": "To do",
    "보고서": "Report",
    "규칙": "Rules",
    "일지 넣기로 바로 가기": "Skip to the log input",
    # ── 히어로 ───────────────────────────────────────────────────
    "한 달의 온·습도에서": "A month of readings",
    "보존 위험을 꺼낸다": "its preservation risk",
    "서고 일지를 그대로 넣으면 측정마다 법정 기준(종이·행정박물 20±2℃, 50±5%)과 견주어 이탈을 세고, 하루 안의 변동과 사흘 이어지는 곰팡이 위험, 일지가 빠진 날을 서고별로 가려냅니다. 재질이 다르면 참고 기준으로 바꿔 다시 판정합니다. 일지는 저장되지도 전송되지도 않습니다.": "Paste the storage log as it is and Hygro compares every reading with the legal band (paper and objects: 20±2°C, 50±5%), then names the excursions, the swings inside a day, the mould risk that runs for days, and the days the log skipped — zone by zone. Switch to reference values for other materials and judge again. The log is neither stored nor sent.",
    "바로 판정하기": "Try the sample",
    "내 일지 넣기": "Try my own log",
    "판정 기준": "Verdict rules",
    "℃ 법정 기준": "°C legal band",
    "% 법정 기준": "% legal band",
    "점 만점": "out of 100",
    "전송": "sent",
    "표본 일지 판정 요약": "Sample log verdict summary",
    "표본 · 한빛기록원 2026-11": "Sample · Hanbit Archives 2026-11",
    "100행 · 서고 2": "100 rows · 2 zones",
    "기준 이탈 25측정": "25 readings outside",
    "네 축": "Four axes",
    "기준 준수": "Within band",
    "변동 관리": "Daily swing",
    "안정성": "Stability",
    "기록 품질": "Log quality",
    "서고": "Zones",
    "온도": "Temp",
    "습도": "Humidity",
    "A서고": "Stack A",
    "B서고": "Stack B",
    "곰팡이 위험": "Mould runs",
    "1구간": "1",
    "변동일": "Swing days",
    "9일": "9 days",
    "측정일": "Measured days",
    "25/30": "25/30",
    # ── 01 일지 ──────────────────────────────────────────────────
    "01 — 일지": "01 — Log",
    "온·습도 일지를 그대로 넣으세요": "Paste the temperature and humidity log as it is",
    "한 행이 한 번의 측정입니다. 서고·날짜·시각·온도·습도 열만 있으면 되고, 쉼표와 탭을 모두 받습니다. 엑셀에서 복사한 표를 붙여넣어도 됩니다. 일지는 저장되지도 전송되지도 않습니다.": "One row is one reading. All it needs is zone, date, time, temperature and humidity; commas and tabs both work, and a table copied from a spreadsheet can be pasted as is. The log is neither stored nor sent.",
    "서고 일지": "Storage log",
    "일지 파일 고르기": "Choose a log file",
    "표본 — 손볼 곳이 많은 달": "Sample — a month to fix",
    "표본 — 잘 관리된 달": "Sample — a well-kept month",
    "판정하기": "Judge",
    "비우기": "Clear",
    "서고 온·습도 일지": "Storage temperature and humidity log",
    "재질 기준": "Material band",
    "종이 · 행정박물 — 법정 20±2℃ · 50±5%": "Paper & objects — legal 20±2°C · 50±5%",
    "사진 · 필름 — 참고 18~22℃ · 30~45%": "Photographs & film — reference 18–22°C · 30–45%",
    "자기 · 광매체 — 참고 16~20℃ · 30~40%": "Magnetic & optical — reference 16–20°C · 30–40%",
    "필름 냉장 — 참고 2~8℃ · 30~45%": "Cold film store — reference 2–8°C · 30–45%",
    "혼합 서고 — 법정 20±2℃ · 50±5%": "Mixed store — legal 20±2°C · 50±5%",
    "서고 이름이 없을 때": "Zone name when absent",
    "머리글": "Header",
    "서고, 날짜, 시각, 온도(℃), 습도(%), 재질": "zone, date, time, temperature(C), humidity(%RH), material",
    "— 날짜는 2026-11-03, 2026.11.03, 11/03을 읽습니다. 시각이 없으면 곰팡이 지속 시간은 세지 못하고, 그 사실을 보고서에 적습니다.": "— Dates are read as 2026-11-03, 2026.11.03 or 11/03. Without times, mould duration cannot be counted, and the report says so.",
    # ── 02 판정 ──────────────────────────────────────────────────
    "02 — 판정": "02 — Verdict",
    "어느 서고부터 손댈까": "Which zone to work on first",
    "점수는 네 축의 합입니다. 점수와 별도로, 이 일지로는 판정할 수 없는 것(서고 안 어느 선반이 더 더운지, 기록물 자체의 상태)을 늘 함께 적습니다.": "The score is the sum of four axes. Apart from the score, the page always says what this log cannot judge — which shelf in a zone runs warmer, and the condition of the records themselves.",
    "판정 점수": "Verdict score",
    "높음": "High",
    "보통": "Medium",
    "낮음": "Low",
    "네 축": "Four axes",
    "발견한 것": "What was found",
    "심각도 필터": "Filter by severity",
    "전체": "All",
    # ── 03 서고 ──────────────────────────────────────────────────
    "03 — 서고": "03 — Zones",
    "기준대 안에 있나, 얼마나 밀렸나": "Inside the band, or how far it slipped",
    "막대는 그 서고의 온도(또는 습도) 최저에서 최고까지, 옅은 띠는 기준 범위입니다. 평균이 띠 가운데에 있어도 양 끝이 띠를 넘으면 매일 그 시간만큼 기록물이 기준 밖에 있었습니다.": "The bar runs from the zone's lowest to highest reading; the pale band is the reference range. Even when the mean sits in the middle, ends that cross the band mean the records spend those hours outside it every day.",
    "온도 범위": "Temperature range",
    "습도 범위": "Humidity range",
    "기준 범위": "Reference band",
    "최저~최고": "Low to high",
    "평균": "Mean",
    "측정": "Readings",
    "기준 이탈": "Outside",
    "온도 평균": "Temp mean",
    "최저": "Low",
    "최고": "High",
    "이탈": "Outside",
    "습도 평균": "RH mean",
    # ── 04 흐름 ──────────────────────────────────────────────────
    "04 — 흐름": "04 — Trend",
    "한 달이 어디서 밀렸나": "Where the month slipped",
    "날마다의 평균을 이어 그립니다. 띠는 기준 범위이고, 선이 띠를 벗어난 날이 위험한 날입니다. 숫자는 표에서 확인하세요.": "The daily means are joined into a line. The band is the reference range, and the days the line leaves it are the risky ones. Check the numbers in the table.",
    "온도 흐름": "Temperature trend",
    "습도 흐름": "Humidity trend",
    "날짜": "Date",
    "변동": "Swing",
    "판정": "Verdict",
    # ── 05 할 일 ─────────────────────────────────────────────────
    "05 — 할 일": "05 — To do",
    "이번 주에 할 세 가지": "Three things to do this week",
    "점수를 가장 많이 잃은 축부터 정합니다. 확인이 끝나면 일지에 무엇을 적을지 함께 남깁니다.": "They start from the axis that lost the most points. Each one leaves what to write in the log once the check is done.",
    "확인 목록": "Checklist",
    # ── 06 보고서 ────────────────────────────────────────────────
    "06 — 보고서": "06 — Report",
    "숫자에 조건을 붙여": "Put the conditions next to the numbers",
    "문장마다 그 숫자가 나온 조건(측정 수·기간·기준·재질)을 함께 적습니다. 이 보고서는 기록물의 상태를 판정하지 않고, 확인할 자리와 근거만 남깁니다.": "Every sentence carries the conditions that produced the number — readings, period, band and material. This report does not judge the condition of the records; it leaves the places to check and the evidence for them.",
    "문장 복사": "Copy sentences",
    "Markdown 저장": "Save Markdown",
    "CSV 저장": "Save CSV",
    "인쇄 · PDF": "Print · PDF",
    # ── 07 규칙 ──────────────────────────────────────────────────
    "07 — 규칙": "07 — Rules",
    "무엇을 세고, 무엇은 세지 않는가": "What is counted, and what is not",
    "법정과 참고를 가른다": "Legal and reference are kept apart",
    "종이·행정박물의 20±2℃·50±5%는 「공공기록물 관리에 관한 법률 시행령」 별표 6의 법정 기준입니다. 사진·필름·자기매체의 습도는 국가기록원 연구와 NISO TR01의 참고값이며 법정 기준이 아닙니다. 화면과 보고서는 어느 쪽인지 늘 밝힙니다.": "The 20±2°C and 50±5% for paper and objects is the legal band in Annex 6 of the Enforcement Decree of the Public Records Management Act. The humidity ranges for photographs, film and magnetic media come from National Archives of Korea research and NISO TR01 and are not a legal standard. The screen and the report always say which one applies.",
    "기준값은 이 도구의 것": "Tool limits are this tool's own",
    "하루 변동 3.0℃·10%p, 곰팡이 위험 65% 이상이 6시간 이상, 건조 위험 35% 이하, 월 평균 변화 2.0℃·5%p는 법령이 아니라 이 도구가 정한 실무 기준입니다. 기관 기준이 더 엄하면 그 기준으로 바꿔 읽으세요.": "A daily swing of 3.0°C or 10%p, mould risk at 65% or more for six hours, dry air at 35% or less, and a monthly drift of 2.0°C or 5%p are working limits set by this tool, not by law. If your institution is stricter, read the log against that.",
    "일지는 남지 않는다": "The log does not stay",
    "붙여넣은 일지는 브라우저 안에서만 읽고, 판정이 끝나면 아무것도 저장하지 않습니다. 내려받는 보고서·CSV는 사용자가 직접 저장할 때만 만들어집니다. 표본은 모두 가상 기관의 가상 측정값입니다.": "A pasted log is read in the browser only, and nothing is kept once the verdict is done. The report and CSV are made only when the user saves them. Every sample is invented, from an invented institution.",
    "측정이 5회보다 적은 서고는 점수에 넣되 심각한 지적으로 올리지 않습니다. 일지에 시각이 없으면 곰팡이 지속 시간을 세지 못하고, 하루 한 번만 잰 날은 변동을 볼 수 없습니다. 서고 안 선반별 편차와 기록물 자체의 상태는 이 도구가 보지 못합니다.": "A zone with fewer than five readings counts in the score but is not raised as a serious finding. Without times, mould duration cannot be counted, and a day with one reading shows no swing. Shelf-level differences inside a zone and the condition of the records are beyond this tool.",
    # ── 바닥글 ───────────────────────────────────────────────────
    "서고 온·습도 일지에서 기준 이탈·변동·곰팡이 위험·빈 날을 가려 보존 판정과 보고 문장을 만드는 정적 페이지입니다. 일지를 저장하거나 어디로 보내지 않습니다.": "A static page that reads a storage temperature and humidity log for excursions, swings, mould risk and missing days, and turns them into a verdict and report sentences. It neither stores nor sends the log.",
    "바닥글 링크": "Footer links",
    "GitHub 저장소": "GitHub repository",
    "사용 안내": "User guide",
    "MIT 라이선스": "MIT licence",
    "만든 사람": "Made by",
    "© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
    "버전": "Version",
    "· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
    "이 도구는 브라우저에서 일지를 셉니다. JavaScript를 켜 주세요.": "This tool reads the log in your browser. Please turn on JavaScript.",
}


def main() -> None:
    (ROOT / "data" / "i18n-ko-en.json").write_text(
        json.dumps(DICT, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    keys = [k for k in DICT if not k.startswith("__")]
    print(f"{len(keys)} keys written")


if __name__ == "__main__":
    main()
