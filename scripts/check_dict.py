#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""사전 누락 검사 — index.html 의 한국어 텍스트·속성이 data/i18n-ko-en.json 에 모두 있는지.

i18n 엔진은 '보이는 한국어 문자열을 키로' 번역한다. 하나라도 빠지면 영문 화면에 그 문장만
한글로 남으므로, 커밋 전에 이 검사를 통과시킨다. (i18n.js 는 이 사전에서 생성한다.)

사용법: python3 scripts/check_dict.py
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
HANGUL = re.compile(r"[\uac00-\ud7af]")


def norm(s: str) -> str:
    return re.sub(r"\s+", " ", s or "").strip()


def main() -> int:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    body = html.split("<body>", 1)[1] if "<body>" in html else html
    body = re.sub(r"<script\b.*?</script\s*>", " ", body, flags=re.S | re.I)
    body = re.sub(r"<style\b.*?</style\s*>", " ", body, flags=re.S | re.I)

    keys = {norm(k) for k in json.loads((ROOT / "data/i18n-ko-en.json").read_text(encoding="utf-8")) if not k.startswith("__")}

    texts = []
    for m in re.finditer(r">([^<>]+)<", body):
        s = norm(m.group(1))
        if s and HANGUL.search(s):
            texts.append(s)

    attrs = []
    for m in re.finditer(r'(aria-label|alt|placeholder|title)="([^"]*)"', html):
        s = norm(m.group(2))
        if s and HANGUL.search(s):
            attrs.append(s)

    missing = sorted({s for s in texts + attrs if s not in keys})
    unused = sorted(k for k in keys if k not in set(texts) and k not in set(attrs) and k not in {
        # app.js 가 런타임에 쓰는 문장은 HTML 에 없다.
    } and k.startswith(("0 ", "·")) is False and False)

    print(f"HTML 한국어 조각 {len(set(texts))}개 · 속성 {len(set(attrs))}개 · 사전 {len(keys)}개")
    if missing:
        print(f"\n누락 {len(missing)}건")
        for s in missing:
            print("  ✗ " + s[:120])
        return 1
    print("누락 0 — 영문 화면에 남을 한글 문장이 없습니다.")
    void = unused
    return 0


if __name__ == "__main__":
    sys.exit(main())
