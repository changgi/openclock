#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""표본 일지 두 벌을 만든다 — 손볼 곳이 많은 달 / 잘 관리된 달.

같은 측정값을 한국어·영어 머리글로 두 번 쓴다(판정은 언어와 무관하게 같다).
서고·기관명은 모두 가상(한빛기록원)이며, 난수는 고정 시드라 다시 돌려도 같다.

실행: python3 scripts/build_samples.py
"""
from __future__ import annotations

import pathlib
import random

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

KO_HEAD = "서고,날짜,시각,온도(℃),습도(%),재질"
EN_HEAD = "Zone,Date,Time,Temperature(C),Humidity(%RH),Material"


def rows_busy():
    rnd = random.Random(20261209)
    out = []
    skip = {6, 11, 19, 25, 28}          # 일지가 빠진 날
    for day in range(1, 31):
        if day in skip:
            continue
        date = f"2026-11-{day:02d}"
        # A서고 — 오후에 더워지고, 중순에 습도가 솟는다
        for time in ("09:00", "15:00"):
            pm = time == "15:00"
            t = 20.3 + 0.02 * day + (1.1 if pm else 0)
            h = 51.0 + 0.05 * day + (2.0 if pm else 0)
            if day >= 20 and pm:
                t += 3.3                      # 늦은 오후 22℃ 초과
            if 12 <= day <= 14:
                h += 17.0 if pm else 16.0     # 65% 이상이 사흘 이어짐
            if day >= 24:
                h += 2.5
            t += rnd.uniform(-0.35, 0.35)
            h += rnd.uniform(-1.2, 1.2)
            out.append(("A서고", date, time, round(t, 1), round(h, 1), "종이"))
        # B서고 — 대체로 안정, 사흘만 오후에 올라간다
        for time in ("09:00", "15:00"):
            pm = time == "15:00"
            t = 20.0 + (0.9 if pm else 0)
            h = 49.5 + (1.0 if pm else 0)
            if day in (7, 8, 9) and pm:
                t += 1.6
            t += rnd.uniform(-0.3, 0.3)
            h += rnd.uniform(-1.0, 1.0)
            out.append(("B서고", date, time, round(t, 1), round(h, 1), "행정박물"))
    return out


def rows_clean():
    rnd = random.Random(20261210)
    out = []
    for day in range(1, 31):
        date = f"2026-10-{day:02d}"
        for time in ("09:00", "16:00"):
            pm = time == "16:00"
            for zone, mat, base in (("A서고", "종이", 20.0), ("B서고", "행정박물", 20.2)):
                t = base + (0.4 if pm else 0) + rnd.uniform(-0.25, 0.25)
                h = 50.0 + (0.8 if pm else 0) + rnd.uniform(-1.1, 1.1)
                out.append((zone, date, time, round(t, 1), round(h, 1), mat))
    return out


EN_MAP = {"A서고": "Stack A", "B서고": "Stack B", "종이": "Paper", "행정박물": "Objects"}


def to_csv(rows, head, lang="ko"):
    def cell(v):
        return EN_MAP.get(str(v), str(v)) if lang == "en" else str(v)
    return "\ufeff" + head + "\n" + "\n".join(",".join(cell(c) for c in r) for r in rows) + "\n"


def main() -> None:
    busy = rows_busy()
    clean = rows_clean()
    files = {
        "sample-busy-ko.csv": to_csv(busy, KO_HEAD),
        "sample-busy-en.csv": to_csv(busy, EN_HEAD, "en"),
        "sample-clean-ko.csv": to_csv(clean, KO_HEAD),
        "sample-clean-en.csv": to_csv(clean, EN_HEAD, "en"),
    }
    for name, text in files.items():
        (DATA / name).write_text(text, encoding="utf-8")

    def js_str(s: str) -> str:
        return s.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n")

    js = [
        "/*! 표본 — 모두 가상 기관(한빛기록원)·가상 측정값. 언어별 머리글만 다르고 값은 같다. */",
        f'export const SAMPLE_BUSY_KO = "{js_str(files["sample-busy-ko.csv"])}";',
        "",
        f'export const SAMPLE_BUSY_EN = "{js_str(files["sample-busy-en.csv"])}";',
        "",
        f'export const SAMPLE_CLEAN_KO = "{js_str(files["sample-clean-ko.csv"])}";',
        "",
        f'export const SAMPLE_CLEAN_EN = "{js_str(files["sample-clean-en.csv"])}";',
        "",
        "export function sample(kind, lang = 'ko') {",
        "  const en = lang === 'en';",
        "  if (kind === 'clean') return en ? SAMPLE_CLEAN_EN : SAMPLE_CLEAN_KO;",
        "  return en ? SAMPLE_BUSY_EN : SAMPLE_BUSY_KO;",
        "}",
        "",
    ]
    (DATA / "samples.js").write_text("\n".join(js), encoding="utf-8")
    print(f"busy {len(busy)} rows · clean {len(clean)} rows · samples.js written")


if __name__ == "__main__":
    main()
