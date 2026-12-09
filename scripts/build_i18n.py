#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build_i18n.py — 한국어→영어 사전을 i18n 엔진에 넣어 i18n.js 한 파일로 만든다.

  python3 build_i18n.py dict.json docs/i18n.js [i18n.template.js] [--html docs/index.html]

dict.json
  {
    "__title_en": "English <title>",
    "__meta": {"og:locale": "en_US", "og:title": "…", "description": "…"},
    "__rules": [["(\\\\d+)개", "g", "$1 items"], ["(\\\\d+(?:,\\\\d+)*)억원", "g", "", "eok"]],
    "__css": "사이트별 보정 CSS",
    "화면에 보이는 한국어": "the English edition"
  }

--html 을 주면 첫 `</head>` 앞에 <script src="./i18n.js" defer></script> 를 넣는다
(이미 있으면 아무것도 하지 않는다). 삽입은 문자열 replace 가 아니라 토큰 스캔이라
인라인 스크립트 안의 "</head>" 문자열이나 워드(.doc) 내보내기 HTML 을 건드리지 않는다.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys

HEAD_TAG = re.compile(r"<!--|-->|<script\b|</script\s*>|<style\b|</style\s*>|</head\s*>", re.I)


def norm_key(key: str) -> str:
    """엔진의 lookup() 과 같은 규칙 — 연속 공백(줄바꿈·탭·NBSP)을 한 칸으로."""
    return re.sub(r"\s+", " ", str(key or "")).strip()


def normalize_dict(raw: dict, warn=print) -> dict:
    """사전 키를 엔진 규칙으로 정규화한다. 같은 키가 다른 값으로 겹치면 경고 후 마지막 값."""
    out, seen = {}, {}
    for k, v in raw.items():
        if k.startswith("__"):
            out[k] = v
            continue
        nk = norm_key(k)
        if not nk:
            continue
        if nk in seen and seen[nk] != v:
            warn(f"[warn] 키 충돌(공백만 다름): {nk!r} — 앞 값 {seen[nk]!r} → {v!r}")
        seen[nk] = v
        out[nk] = v
    return out


def build(dict_path: str, out_path: str, template_path: str) -> tuple[int, int]:
    raw = json.load(open(dict_path, encoding="utf-8"))
    d = normalize_dict(raw)
    title = d.pop("__title_en", "")
    rules = d.pop("__rules", [])
    css = d.pop("__css", "")
    meta = d.pop("__meta", {})
    items = sorted(d.items(), key=lambda kv: kv[0])
    body = "{\n" + ",\n".join(
        json.dumps(k, ensure_ascii=False) + ": " + json.dumps(v, ensure_ascii=False)
        for k, v in items
    ) + "\n}"
    tpl = open(template_path, encoding="utf-8").read()
    for ph in ("/*__DICT__*/{}", "/*__RULES__*/[]", "/*__TITLE__*/''", "/*__META__*/{}", "/*__CSS__*/''"):
        if ph not in tpl:
            raise SystemExit(f"템플릿에 자리표시자가 없습니다: {ph} ({template_path})")
    out = (tpl.replace("/*__DICT__*/{}", body)
              .replace("/*__RULES__*/[]", json.dumps(rules, ensure_ascii=False))
              .replace("/*__TITLE__*/''", json.dumps(title, ensure_ascii=False))
              .replace("/*__META__*/{}", json.dumps(meta, ensure_ascii=False))
              .replace("/*__CSS__*/''", json.dumps(css, ensure_ascii=False)))
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with open(out_path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(out)
    return len(items), len(rules)


def first_head_close(html: str) -> int:
    """인라인 <script>/<style>/주석 밖의 첫 </head> 위치(없으면 -1).

    워드(.doc) HTML 내보내기나 인라인 스크립트에는 "</head>" 가 문자열로 들어 있다.
    문자열 replace("<head>", …) 로 넣으면 그 문자열이 깨져 스크립트가 죽는다.
    """
    in_script = in_style = in_comment = False
    for m in HEAD_TAG.finditer(html or ""):
        tok = m.group(0).lower()
        if in_comment:
            if tok.startswith("-->"):
                in_comment = False
            continue
        if in_script:
            if tok == "</script>":
                in_script = False
            continue
        if in_style:
            if tok == "</style>":
                in_style = False
            continue
        if tok == "<!--":
            in_comment = True
        elif tok.startswith("<script"):
            in_script = True
        elif tok == "</head>":
            return m.start()
    return -1


def insert_script(html: str, src: str = "./i18n.js", attrs: str = "") -> tuple[str, bool]:
    """첫 </head> 앞에 스크립트 한 줄을 넣는다. (html, 넣었나)"""
    if not html:
        return html, False
    if re.search(r'<script[^>]+src=["\'][^"\']*' + re.escape(src.split("/")[-1]) + r'["\']', html, re.I):
        return html, False
    pos = first_head_close(html)
    if pos < 0:
        return html, False
    tag = f'<script src="{src}"{(" " + attrs.strip()) if attrs else ""} defer></script>'
    prefix = "" if html[:pos].endswith("\n") else "\n"
    return html[:pos] + prefix + tag + "\n" + html[pos:], True


def inject_html(html_path: str, src: str = "./i18n.js", attrs: str = "") -> bool:
    raw = open(html_path, encoding="utf-8", errors="replace").read()
    new, changed = insert_script(raw, src, attrs)
    if changed:
        with open(html_path, "w", encoding="utf-8", newline="") as fh:
            fh.write(new)
    return changed


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="사전 JSON → i18n.js (필요하면 HTML 첫 </head> 앞 삽입)")
    ap.add_argument("dict")
    ap.add_argument("out")
    ap.add_argument("template", nargs="?", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "i18n.template.js"))
    ap.add_argument("--html", action="append", default=[], help="스크립트 줄을 넣을 HTML (여러 번 가능)")
    ap.add_argument("--src", default="./i18n.js")
    ap.add_argument("--attrs", default='data-base="ko"', help='script 에 붙일 속성 (예: data-slot=".topbar__inner")')
    a = ap.parse_args(argv)
    n, r = build(a.dict, a.out, a.template)
    print(f"{a.out}: {n} entries, {r} rules, {os.path.getsize(a.out)} bytes")
    for h in a.html:
        changed = inject_html(h, a.src, a.attrs)
        print(("  inserted → " if changed else "  skipped(이미 있음/</head> 없음) → ") + h)
    return 0


if __name__ == "__main__":
    sys.exit(main())
