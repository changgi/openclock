#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""sandbox_browser.py — 샌드박스(리눅스 CI·컨테이너)에서 Chromium 을 안정적으로 띄우는 공용 도우미.

2026-12-08 실전: 이 샌드박스의 Chromium 이 간헐적으로 죽었다
  · libnspr4.so 미탐색        → LD_LIBRARY_PATH 로 /workspace/.libs/chromerun 연결
  · GPU 프로세스 크래시       → --disable-gpu
  · /dev/shm 부족             → --disable-dev-shm-usage
  · 그래도 첫 실행이 죽는 경우 → 같은 인자로 3회까지 새로 띄운다(백오프 0.4s·1.2s)

쓰는 곳: design_17_audit.py · release_gate.py · audit_ui_craft.py(--live) · check_i18n.py
사본을 만들 때는 이 파일을 그대로 복사한다(서로 달라지면 게이트마다 다른 조건으로 재는 셈).
"""
from __future__ import annotations

import os
import time

FLAGS = [
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--font-render-hinting=none",
    "--no-proxy-server",
]

LIB_CANDIDATES = (
    "/workspace/.libs/chromerun",
    "./.libs/chromerun",
    "../.libs/chromerun",
    "../pwlibs",
    "/workspace/pwlibs",
)


def lib_path() -> str:
    """Chromium 전용 공유 라이브러리 폴더(없으면 빈 문자열)."""
    env = os.environ.get("CHROME_LIB_PATH") or os.environ.get("DESIGN17_PW_LIBS")
    if env and os.path.isdir(env):
        return env
    here = os.path.dirname(os.path.abspath(__file__))
    for rel in LIB_CANDIDATES:
        cand = rel if rel.startswith("/") else os.path.normpath(os.path.join(here, rel))
        if os.path.isdir(cand):
            return cand
    return ""


def browser_env() -> dict:
    """브라우저 프로세스에만 넘길 환경(LD_LIBRARY_PATH 오염은 파이썬 _ssl 을 깨뜨린다)."""
    env = dict(os.environ)
    lib = lib_path()
    if lib:
        cur = env.get("LD_LIBRARY_PATH", "")
        if lib not in cur.split(os.pathsep):
            env["LD_LIBRARY_PATH"] = (lib + os.pathsep + cur).strip(os.pathsep)
    return env


def launch(playwright, attempts: int = 3, extra_flags=(), retry_wait=(0.4, 1.2)):
    """안정 실행. 성공하면 Browser, 모두 실패하면 마지막 예외를 올린다."""
    args = list(FLAGS) + [f for f in extra_flags if f not in FLAGS]
    last = None
    for i in range(max(1, attempts)):
        try:
            return playwright.chromium.launch(headless=True, args=args, env=browser_env())
        except Exception as exc:  # noqa: BLE001 - 어떤 실패든 같은 인자로 한 번 더
            last = exc
            if i + 1 < attempts and i < len(retry_wait):
                time.sleep(retry_wait[i])
    raise RuntimeError(f"Chromium 실행 실패({attempts}회): {type(last).__name__}: {last}")


def goto(page, url: str, wait_until: str = "domcontentloaded", timeout: int = 30000,
         settle_ms: int = 1500, attempts: int = 2):
    """페이지 이동 재시도. 성공하면 True, 계속 실패하면 마지막 예외를 올린다."""
    last = None
    for i in range(max(1, attempts)):
        try:
            page.goto(url, wait_until=wait_until, timeout=timeout)
            if settle_ms:
                page.wait_for_timeout(settle_ms)
            return True
        except Exception as exc:  # noqa: BLE001
            last = exc
            if i + 1 < attempts:
                page.wait_for_timeout(500)
    raise RuntimeError(f"페이지 이동 실패({attempts}회) {url}: {type(last).__name__}: {str(last)[:160]}")


def korean_ratio(text: str) -> float:
    """(라틴+한글) 글자 중 한글 비율 — 0.05 미만이면 영문판으로 본다."""
    import re
    letters = re.findall(r"[A-Za-z\uac00-\ud7af]", text or "")
    if not letters:
        return 0.0
    return round(sum(1 for c in letters if "\uac00" <= c <= "\ud7af") / len(letters), 3)


def contrast_ratio(rgb1, rgb2) -> float:
    """WCAG 대비 — rgb1/rgb2 는 (r,g,b) 0~255. 4.5 이상이면 본문 AA."""
    def lum(c):
        out = []
        for v in c:
            v = v / 255.0
            out.append(v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4)
        return 0.2126 * out[0] + 0.7152 * out[1] + 0.0722 * out[2]
    a, b = lum(rgb1), lum(rgb2)
    hi, lo = max(a, b), min(a, b)
    return round((hi + 0.05) / (lo + 0.05), 2)


def parse_rgb(css: str):
    """'rgba(18, 22, 30, 0.92)' → (18,22,30)."""
    import re
    m = re.search(r"rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)", css or "")
    if not m:
        return None
    return tuple(int(float(x)) for x in m.groups())


def blend(fg, bg, alpha: float):
    """반투명 배경을 흰/검정 기준으로 합성(대비 계산용, 보수적으로 흰 바탕)."""
    return tuple(int(round(f * alpha + b * (1 - alpha))) for f, b in zip(fg, bg))
