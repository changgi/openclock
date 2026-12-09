#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""check_i18n.py — KO/EN 전환 엔진을 실브라우저로 검사한다 (en_switch 검사 안정판).

  python3 check_i18n.py https://example.com
  python3 check_i18n.py https://example.com --json out.json --strict
  python3 check_i18n.py https://example.com --skip-auto       # 자동 판별 생략

검사 항목
  en_switch   ?lang=en 에서 한글 비율 < 0.05 (라틴+한글 중) · <html lang/data-lang> 동기
  ko_return   ?lang=ko 로 돌아오면 한글이 다시 보인다
  toggle      KO|EN 컨트롤이 보이고 링크가 44×44 이상, aria-current 가 현재 언어
  persist     토글 클릭 → localStorage 저장 → ?lang 없는 다음 페이지에서도 같은 언어
  auto        시간대·브라우저 언어 4조합: 서울/ko→ko, 뉴욕/en→en, 뉴욕/ko→ko, 서울/en→ko
  attrs       영문 화면에 aria-label·alt·placeholder·title 로 남은 한글 수(정보)
  overflow    390px 가로 넘침 0
  console     콘솔 오류 0

Chromium 은 sandbox_browser.launch() 로 띄운다(--disable-gpu · --disable-dev-shm-usage · 3회 재시도).
종료코드: 실패 1 (--strict 면 attrs·overflow·console 도 실패로 계산).
"""
from __future__ import annotations

import argparse
import json
import sys

import sandbox_browser as sb

AUTO_CASES = [
    ("auto_seoul_ko", "Asia/Seoul", "ko-KR", "ko"),
    ("auto_newyork_en", "America/New_York", "en-US", "en"),
    ("auto_newyork_ko", "America/New_York", "ko-KR", "ko"),
    ("auto_seoul_en", "Asia/Seoul", "en-US", "ko"),
]


def _state(page):
    return page.evaluate(
        """() => ({
            lang: document.documentElement.lang || '',
            dataLang: document.documentElement.getAttribute('data-lang') || '',
            source: document.documentElement.getAttribute('data-i18n-source') || '',
            text: document.body ? document.body.innerText : ''
        })"""
    )


def _toggle(page):
    return page.evaluate(
        """() => {
            const box = document.querySelector('.ls, #ls-fixed, #lang-switch, .lang-switch, [data-lang-btn]');
            if (!box) return null;
            const links = [...box.querySelectorAll('a')].map(a => {
                const r = a.getBoundingClientRect();
                return {label: (a.textContent || '').trim(), href: a.getAttribute('href'),
                        w: Math.round(r.width), h: Math.round(r.height),
                        current: a.getAttribute('aria-current') === 'true',
                        set: a.getAttribute('data-set') || ''};
            }).filter(l => l.w || l.h);   /* display:none 인 반대쪽 링크는 크기가 0 */
            const cs = getComputedStyle(box);
            const r = box.getBoundingClientRect();
            return {placed: box.getAttribute('data-placed') || box.id, links,
                    bg: cs.backgroundColor, color: cs.color,
                    x: Math.round(r.x), y: Math.round(r.y)};
        }"""
    )


def _attrs_ko(page):
    return page.evaluate(
        """() => {
            const out = [];
            const ATTR = ['aria-label', 'alt', 'placeholder', 'title', 'aria-description'];
            document.querySelectorAll('[aria-label],[alt],[placeholder],[title],[aria-description]').forEach(el => {
                ATTR.forEach(a => {
                    const v = el.getAttribute(a) || '';
                    if (/[\\uac00-\\ud7af]/.test(v) && !/^(script|style)$/i.test(el.tagName)) {
                        out.push((el.tagName.toLowerCase()) + '[' + a + ']=' + v.slice(0, 60));
                    }
                });
            });
            return out;
        }"""
    )


def check(url: str, skip_auto: bool = False, timeout: int = 30000, settle: int = 1500,
          with_console: bool = True) -> dict:
    from playwright.sync_api import sync_playwright

    base = url.split("?")[0]
    rec = {"url": url, "base": base, "checks": {}, "notes": []}

    def put(key, ok, detail="", skip=False):
        rec["checks"][key] = {"ok": bool(ok), "detail": detail, "skip": bool(skip)}

    with sync_playwright() as p:
        browser = sb.launch(p)
        try:
            # ── ?lang=en / ?lang=ko ────────────────────────────────────────
            ctx = browser.new_context(viewport={"width": 1280, "height": 900}, locale="ko-KR", timezone_id="Asia/Seoul")
            page = ctx.new_page()
            errors = []
            if with_console:
                page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            sb.goto(page, base + "?lang=en", timeout=timeout, settle_ms=settle)
            en = _state(page)
            en_ratio = sb.korean_ratio(en["text"])
            put("en_switch", en_ratio < 0.05 and (en["lang"].startswith("en") or en["dataLang"] == "en"),
                f"ko_ratio={en_ratio} lang={en['lang']} data-lang={en['dataLang'] or '-'} source={en['source'] or '-'}")
            engine = "v2.1" if en["source"] else ("legacy" if en_ratio < 0.05 else "none")
            rec["engine"] = engine
            put("engine_v21", engine == "v2.1", engine)

            sb.goto(page, base + "?lang=ko", timeout=timeout, settle_ms=settle)
            ko = _state(page)
            ko_ratio = sb.korean_ratio(ko["text"])
            put("ko_return", ko_ratio > 0.05 and ko["lang"].startswith("ko"), f"ko_ratio={ko_ratio} lang={ko['lang']}")

            # ── toggle ────────────────────────────────────────────────────
            tog = _toggle(page)
            if not tog:
                put("toggle", False, "KO|EN 컨트롤 없음")
            else:
                small = [l for l in tog["links"] if l["w"] < 44 or l["h"] < 44]
                cur = [l for l in tog["links"] if l["current"]]
                put("toggle", not small and bool(cur),
                    f"placed={tog['placed']} links={tog['links']} small={len(small)} current={[c['label'] for c in cur]}")

            # ── 390px 기하 ────────────────────────────────────────────────
            m = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                                    locale="ko-KR", timezone_id="Asia/Seoul")
            mp = m.new_page()
            sb.goto(mp, base + "?lang=ko", timeout=timeout, settle_ms=settle)
            ov = mp.evaluate("document.scrollingElement.scrollWidth - window.innerWidth")
            put("overflow_390", ov <= 0, f"{ov}px")
            mt = _toggle(mp)
            if mt:
                mlinks = [l for l in mt["links"] if l["w"] and l["h"]]
                inside = mt["x"] >= -1 and mt["x"] < 390
                put("toggle_390", all(l["w"] >= 44 and l["h"] >= 44 for l in mlinks) and inside,
                    f"placed={mt['placed']} x={mt['x']} y={mt['y']} links={mlinks}")
            else:
                put("toggle_390", False, "390px 에 토글 없음")
            m.close()

            # ── persistence: 토글 클릭 → 다음 페이지 ─────────────────────
            pc = browser.new_context(viewport={"width": 1280, "height": 900}, locale="ko-KR", timezone_id="Asia/Seoul")
            pp = pc.new_page()
            sb.goto(pp, base + "?lang=ko", timeout=timeout, settle_ms=settle)
            clicked = False
            for sel in ('.ls a[data-set="en"]', '#ls-fixed a[data-set="en"]',
                        '#lang-switch a:nth-of-type(2)', '.lang-switch a:nth-of-type(2)'):
                el = pp.query_selector(sel)
                if el:
                    el.click()
                    pp.wait_for_load_state("domcontentloaded")
                    pp.wait_for_timeout(settle)
                    clicked = True
                    break
            stored = pp.evaluate("() => { try { return localStorage.getItem('i18n-lang'); } catch (e) { return 'ERR'; } }")
            sb.goto(pp, base, timeout=timeout, settle_ms=settle)
            after = _state(pp)
            if rec.get("engine") != "v2.1":
                put("persist", True, "구판 엔진 — v2.1 영속 검사 생략(localStorage/i18n-lang 없음)", skip=True)
            else:
                put("persist", clicked and stored == "en" and after["lang"].startswith("en"),
                    f"clicked={clicked} storage={stored} next_lang={after['lang']} source={after['source']}")
            pc.close()

            # ── auto: 시간대·브라우저 언어 ────────────────────────────────
            if not skip_auto and rec.get("engine") == "v2.1":
                for name, tz, loc, want in AUTO_CASES:
                    c2 = browser.new_context(viewport={"width": 1280, "height": 900}, locale=loc, timezone_id=tz)
                    p2 = c2.new_page()
                    sb.goto(p2, base, timeout=timeout, settle_ms=settle)
                    st = _state(p2)
                    got = "en" if st["lang"].startswith("en") else "ko"
                    put(name, got == want and st["source"] == "auto",
                        f"tz={tz} locale={loc} want={want} got={got} source={st['source']}")
                    c2.close()
            elif not skip_auto:
                put("auto", True, "구판 엔진 — 자동 판별 검사 생략(data-i18n-source 없음)", skip=True)

            # ── attrs / console ──────────────────────────────────────────
            sb.goto(page, base + "?lang=en", timeout=timeout, settle_ms=settle)
            left = _attrs_ko(page)
            put("attrs", len(left) == 0, f"{len(left)}건 " + "; ".join(left[:3]))
            put("console", len(errors) == 0, f"{len(errors)}건 " + "; ".join(errors[:2]))
            ctx.close()
        finally:
            browser.close()

    rec["korean_ratio"] = {"en": en_ratio, "ko": ko_ratio}
    return rec


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="KO/EN 전환 엔진 실브라우저 검사")
    ap.add_argument("url")
    ap.add_argument("--json")
    ap.add_argument("--skip-auto", action="store_true")
    ap.add_argument("--strict", action="store_true", help="attrs·overflow·console 도 실패로 계산")
    ap.add_argument("--timeout", type=int, default=30000)
    ap.add_argument("--settle", type=int, default=1500)
    a = ap.parse_args(argv)
    rec = check(a.url, a.skip_auto, a.timeout, a.settle)
    soft = {"attrs", "overflow_390", "console"}
    fails = [k for k, v in rec["checks"].items() if not v["ok"] and not v.get("skip") and (a.strict or k not in soft)]
    print(f"== {a.url}")
    for k, v in rec["checks"].items():
        tag = "SKIP" if v.get("skip") else ("PASS" if v["ok"] else "FAIL")
        print(f"  {tag} {k}" + (f" — {v['detail']}" if v["detail"] else ""))
    print(f"== {'통과' if not fails else '실패: ' + ', '.join(fails)}  (한글 비율 {rec['korean_ratio']})")
    if a.json:
        json.dump(rec, open(a.json, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
