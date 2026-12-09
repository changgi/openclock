#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Openclock 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용."""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (244, 242, 234)
CARD = (255, 253, 248)
INK = (21, 32, 43)
MUT = (74, 85, 96)
FAINT = (93, 90, 78)
RULE = (214, 210, 194)
NAVY = (27, 58, 70)
SIGNAL = (156, 74, 47)
AMBER = (138, 106, 31)
OK = (47, 107, 87)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


sans = lambda s: _font(FONT_SANS, s)
sans_b = lambda s: _font(FONT_SANS_B, s)
serif_b = lambda s: _font(FONT_SERIF_B, s)
mono = lambda s: _font(FONT_MONO, s)


def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def icon(size, path, letter="OC"):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = max(6, size // 7)
    rounded(d, (0, 0, size - 1, size - 1), r, NAVY)
    # clock tick
    c = size / 2
    rr = size * 0.30
    d.ellipse((c - rr, c - rr, c + rr, c + rr), outline=(232, 240, 241), width=max(2, size // 24))
    d.line((c, c, c, c - rr * 0.62), fill=(232, 240, 241), width=max(2, size // 28))
    d.line((c, c, c + rr * 0.5, c + rr * 0.28), fill=SIGNAL, width=max(2, size // 28))
    img.save(path)
    return img


def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    icon(512, ASSETS / "icon-512.png")
    icon(192, ASSETS / "icon-192.png")
    icon(180, ASSETS / "apple-touch-icon.png")
    icon(32, ASSETS / "favicon-32.png")
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Openclock">
  <rect width="64" height="64" rx="13" fill="#1b3a46"/>
  <circle cx="32" cy="32" r="18" fill="none" stroke="#e8f0f1" stroke-width="3.2"/>
  <path d="M32 20v12l8 5" fill="none" stroke="#e8f0f1" stroke-width="3.2" stroke-linecap="round"/>
  <circle cx="32" cy="32" r="2.6" fill="#9c4a2f"/>
</svg>
"""
    (ASSETS / "favicon.svg").write_text(svg, encoding="utf-8")

    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for y in range(H):
        if y % 4 == 0:
            d.line((0, y, W, y), fill=(240, 237, 228), width=1)
    d.rectangle((0, 0, W, 78), fill=(250, 248, 241))
    d.line((0, 78, W, 78), fill=RULE, width=2)
    d.text((64, 26), "Openclock", font=serif_b(30), fill=INK)
    d.text((205, 34), "정보공개 청구 기한", font=sans(17), fill=FAINT)
    d.text((W - 64, 38), "changgi.github.io/openclock", font=mono(15), fill=FAINT, anchor="ra")

    d.text((64, 140), "청구는 들어왔고,", font=serif_b(58), fill=INK)
    d.text((64, 210), "법정 시계는 이미 돈다", font=serif_b(58), fill=NAVY)
    d.text((66, 300), "접수일부터 10일, 연장 10일. 첫날을 넣고 토·공휴일을 빼서 세는 결정기한과", font=sans(22), fill=MUT)
    d.text((66, 336), "오늘 마감·기한 지남·통지 누락을 청구별로. 대장은 브라우저를 떠나지 않습니다.", font=sans(22), fill=MUT)

    # specimen card
    x0, y0, x1, y1 = 700, 130, 1136, 512
    rounded(d, (x0, y0, x1, y1), 18, CARD, RULE, 2)
    d.rectangle((x0, y0, x1, y0 + 46), fill=(240, 236, 225))
    d.text((x0 + 20, y0 + 15), "표본 · 한빛기록원 2026-12", font=sans_b(15), fill=INK)
    d.text((x0 + 20, y0 + 74), "A", font=serif_b(56), fill=NAVY)
    d.text((x0 + 96, y0 + 88), "92.9", font=serif_b(44), fill=NAVY)
    d.text((x0 + 200, y0 + 96), "/ 100", font=mono(18), fill=FAINT)
    rows = [("오늘 마감", "1건", AMBER), ("기한 지남", "2건", SIGNAL), ("지연 결정", "2건", SIGNAL), ("연장", "1건", OK)]
    for i, (k, v, col) in enumerate(rows):
        ry = y0 + 190 + i * 58
        d.text((x0 + 24, ry), k, font=sans(18), fill=MUT)
        d.text((x1 - 24, ry - 3), v, font=sans_b(21), fill=col, anchor="ra")
        d.line((x0 + 24, ry + 38, x1 - 24, ry + 38), fill=(231, 226, 212), width=1)

    d.text((64, 470), "10일", font=serif_b(40), fill=NAVY)
    d.text((64, 520), "결정기한", font=sans(16), fill=MUT)
    d.text((196, 470), "10일", font=serif_b(40), fill=NAVY)
    d.text((196, 520), "연장 범위", font=sans(16), fill=MUT)
    d.text((328, 470), "30일", font=serif_b(40), fill=NAVY)
    d.text((328, 520), "이의신청", font=sans(16), fill=MUT)

    d.line((64, 580, W - 64, 580), fill=RULE, width=2)
    d.text((64, 594), "법 제11조①·제29조② — 일 단위, 첫날 산입, 공휴일·토요일 제외", font=mono(14), fill=FAINT)
    img.save(ROOT / "og.png")
    print("icons + og.png")


if __name__ == "__main__":
    main()
