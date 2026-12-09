#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""화면 실조작 검증 (Playwright) — 기준일 고정 → 표본 → 점수 → 필터 → 잘 관리된 달 → 내보내기 → 영문판 → 모바일.

정적 서버를 이 프로세스 안에서 띄우고 실제 브라우저로 눌러 확인한다. 실패하면 종료코드 1.

사용법: python3 scripts/e2e_check.py [--shots snapshots]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import pathlib
import re
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")
sys.path.insert(0, str(ROOT / "scripts"))

import sandbox_browser as sb  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")
TODAY = "2026-12-09"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory: pathlib.Path, port: int = 0):
    handler = functools.partial(Quiet, directory=str(directory))
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", port), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default="")
    args = ap.parse_args()

    shots = pathlib.Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    httpd = serve(ROOT)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/index.html"

    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = sb.launch(p, attempts=5, retry_wait=(0.5, 1.0, 2.0, 3.0))
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        sb.goto(page, url, attempts=4)
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)

        # 기준일을 고정하고 표본을 다시 만든다 — 어느 날 실행해도 같은 장면
        page.fill("#today-input", TODAY)
        page.click("#sample-busy-2")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '92.9'", timeout=15000)

        check("응답 200", page.title().startswith("Openclock"), page.title())
        check("h1 하나", page.locator("h1").count() == 1)
        check("표본 자동 판정 — 입력 상태", "청구" in page.inner_text("#input-status"), page.inner_text("#input-status"))
        check("표본 점수 92.9", abs(float(page.inner_text("#score")) - 92.9) < 0.05, page.inner_text("#score"))
        check("등급 A", page.inner_text("#grade") == "A", page.inner_text("#grade"))
        check("발견 8건", page.locator("#findings li").count() == 8, str(page.locator("#findings li").count()))
        check("높음 6건", page.inner_text("#c-high") == "6", page.inner_text("#c-high"))
        check("네 축 막대", page.locator("#axis-bars .axis").count() == 4, str(page.locator("#axis-bars .axis").count()))
        check("오늘 카드 4장", page.locator("#clock-cards .clock-card").count() == 4, str(page.locator("#clock-cards .clock-card").count()))
        check("대장 12행", page.locator("#reg-table tbody tr").count() == 12, str(page.locator("#reg-table tbody tr").count()))
        check("14일 띠", page.locator("#day-strip .day-cell").count() == 14, str(page.locator("#day-strip .day-cell").count()))
        check("타임라인 1개", page.locator("#timeline svg").count() == 1, str(page.locator("#timeline svg").count()))
        check("전체 12", page.inner_text("#k-total") == "12", page.inner_text("#k-total"))
        check("진행 7", page.inner_text("#k-pending") == "7", page.inner_text("#k-pending"))
        check("오늘 마감 1", page.inner_text("#k-today") == "1", page.inner_text("#k-today"))
        check("3일 안 1", page.inner_text("#k-soon") == "1", page.inner_text("#k-soon"))
        check("기한 지남 2", page.inner_text("#k-over") == "2", page.inner_text("#k-over"))
        check("보고서 문장 7개", page.locator("#report-body li").count() == 7, str(page.locator("#report-body li").count()))
        check("할 일 카드 3장", page.locator("#fix-cards .fixcard").count() == 3, str(page.locator("#fix-cards .fixcard").count()))

        if shots:
            page.screenshot(path=str(shots / "openclock-01-busy-1920.png"), full_page=True)

        page.click('.seg[data-sev="high"]')
        check("높음 필터 6건", page.locator("#findings li").count() == 6, str(page.locator("#findings li").count()))
        page.click('.seg[data-sev="low"]')
        check("낮음 필터 1건", page.locator("#findings li").count() == 1, page.inner_text("#findings")[:30])
        page.click('.seg[data-sev="all"]')

        page.click('.reg-seg[data-status="urgent"]')
        check("급함 필터 4행", page.locator("#reg-table tbody tr").count() == 4, str(page.locator("#reg-table tbody tr").count()))
        page.click('.reg-seg[data-status="all"]')

        check("행 번호 표시", "행" in page.inner_text("#findings .finding__line"), page.inner_text("#findings .finding__line")[:30])
        check("오늘 마감 카드", "오늘 마감" in page.inner_text("#clock-cards"), page.inner_text("#clock-cards")[:60])

        page.click("#sample-clean")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '100.0'", timeout=15000)
        page.wait_for_selector("#findings .finding--empty", timeout=10000)
        check("잘 관리된 달 100.0", page.inner_text("#score") == "100.0", page.inner_text("#score"))
        check("A+ 등급", page.inner_text("#grade") == "A+", page.inner_text("#grade"))
        check("발견 없음 문장", "찾지 못했습니다" in page.inner_text("#findings"), page.inner_text("#findings")[:40])
        check("기한 지남 0", page.inner_text("#k-over") == "0", page.inner_text("#k-over"))

        # 기준일을 미래로 옮기면 같은 대장이 더 급해진다
        page.fill("#today-input", "2026-12-24")
        page.dispatch_event("#today-input", "change")
        page.wait_for_timeout(500)
        check("기준일 이동 — 점수 하락", float(page.inner_text("#score")) < 100, page.inner_text("#score"))
        check("기준일 이동 — 기한 지남 증가", int(page.inner_text("#k-over")) > 0, page.inner_text("#k-over"))
        page.fill("#today-input", TODAY)
        page.dispatch_event("#today-input", "change")
        page.wait_for_timeout(400)

        # 공휴일 더하기 상자
        page.click("#holiday-toggle")
        check("공휴일 상자 열림", page.locator("#holiday-box").is_visible())
        page.click("#holiday-toggle")

        # 다시 손볼 달로 돌리고 내보내기
        page.click("#sample-busy-2")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '92.9'", timeout=15000)
        with page.expect_download() as dl:
            page.click("#export-csv")
        csv = pathlib.Path(dl.value.path())
        text = csv.read_text(encoding="utf-8-sig")
        check("CSV 내려받기", "청구번호" in text.splitlines()[0] and text.count("\n") >= 13, text.splitlines()[0][:40])
        with page.expect_download() as dl2:
            page.click("#export-md")
        md = pathlib.Path(dl2.value.path()).read_text(encoding="utf-8")
        check("Markdown 내려받기", "정보공개 청구 기한 판정" in md, md[:40])
        page.click("#copy-report")
        page.wait_for_timeout(300)

        # 영문판
        en = ctx.new_page()
        en.on("console", lambda m: errors.append("en:" + m.text) if m.type == "error" else None)
        en.goto(url + "?lang=en", wait_until="load")
        en.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        en.fill("#today-input", TODAY)
        en.click("#sample-busy-2")
        en.wait_for_function("document.querySelector('#score').textContent.trim() === '92.9'", timeout=15000)
        check("영문 html lang", en.evaluate("document.documentElement.lang") == "en", en.evaluate("document.documentElement.lang"))
        en_txt = en.inner_text("body")
        ratio = len(HANGUL.findall(en_txt)) / max(1, len(re.findall(r"[A-Za-z\uac00-\ud7af]", en_txt)))
        check("영문판 한글 0.1% 미만", ratio < 0.001, f"{ratio:.4f}")
        check("영문 표본 점수 92.9", en.inner_text("#score") == "92.9", en.inner_text("#score"))
        check("영문 h1", "The request is in" in en.inner_text("h1"), en.inner_text("h1")[:40])
        if shots:
            en.screenshot(path=str(shots / "openclock-06-en-1920.png"), full_page=True)
        en.close()

        # 모바일
        mob = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        mp = mob.new_page()
        mp.on("console", lambda m: errors.append("m:" + m.text) if m.type == "error" else None)
        mp.goto(url, wait_until="load")
        mp.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        ow = mp.evaluate("Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
        check("390 가로 넘침 0", ow <= 1, f"{ow}px")
        small = mp.evaluate("""() => [...document.querySelectorAll('a,button,input,select,textarea,summary')]
            .filter(el => el.offsetParent !== null)
            .filter(el => Number(getComputedStyle(el).opacity) > 0.05)
            .filter(el => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && (r.height < 44 || r.width < 24); }).length""")
        check("390 터치 타겟 44px", small == 0, f"{small} small")
        if shots:
            mp.screenshot(path=str(shots / "openclock-07-390.png"), full_page=True)
        mob.close()

        check("콘솔 오류 0", len(errors) == 0, "; ".join(errors[:3]))
        ctx.close()
        browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} 통과")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
