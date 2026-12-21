"""Prepare optimized WebP imagery for the 7 НЕБО website.

Sources are the original photographs extracted from the club presentation
(research/pdf/images). Run from the project root:
    PYTHONPATH=research/pylibs python scripts/optimize_images.py
"""
from __future__ import annotations

import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "research" / "pdf" / "images"
OUT = ROOT / "public" / "images"
OUT.mkdir(parents=True, exist_ok=True)

# output name -> (source file, target width, optional focus crop as (l, t, r, b) fractions)
MAP: dict[str, tuple[str, int, tuple[float, float, float, float] | None]] = {
    "showgirls-stairs.webp": ("img-4.jpeg", 1100, None),
    "showgirls-floor.webp": ("img-98.jpeg", 1000, None),
    "showgirls-chandelier.webp": ("img-55.jpeg", 1000, None),
    "duo-doorway.webp": ("img-63.jpeg", 1000, None),
    "portrait-cage.webp": ("img-16.jpeg", 853, None),
    "gogo-bar.webp": ("img-14.jpeg", 1200, None),
    "gogo-solo.webp": ("img-25.jpeg", 1000, None),
    "lounge.webp": ("img-42.jpeg", 1500, None),
    "bar.webp": ("img-103.jpeg", 1600, None),
    "chillout.webp": ("img-43.jpeg", 1200, None),
    "chandelier.webp": ("img-109.jpeg", 1000, None),
    "security-room.webp": ("img-76.jpeg", 1400, None),
    "red-silk.webp": ("img-24.jpeg", 1400, None),
}


def process() -> None:
    total = 0
    for name, (src_name, width, crop) in MAP.items():
        src = SRC / src_name
        if not src.exists():
            print(f"! missing {src}")
            continue
        im = Image.open(src).convert("RGB")
        if crop:
            w, h = im.size
            im = im.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.Resampling.LANCZOS)
        dst = OUT / name
        im.save(dst, "WEBP", quality=82, method=6)
        size = dst.stat().st_size
        total += size
        print(f"{name:32s} {im.width}x{im.height}  {size / 1024:6.0f} KB")
    print(f"total: {total / 1024 / 1024:.2f} MB")


def make_og() -> None:
    """1200x630 Open Graph card composed from the real stage photography."""
    W, H = 1200, 630
    bg = Image.open(SRC / "img-14.jpeg").convert("RGB")
    bg = bg.resize((int(bg.width * H / bg.height), H), Image.Resampling.LANCZOS)
    # shift to show performers on the right side
    left = max(0, bg.width - W - 40)
    canvas = Image.new("RGB", (W, H), (10, 10, 10))
    canvas.paste(bg.crop((left, 0, left + min(W, bg.width), H)), (max(0, W - bg.width + left), 0))

    # cinematic gradient scrim: dark from left, red glow bottom
    scrim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    px = scrim.load()
    for x in range(W):
        for y in range(0, H, 2):
            a = int(250 * max(0.0, 1 - x / 860) ** 1.25)
            px[x, y] = (10, 10, 10, a)
            px[x, y + 1] = (10, 10, 10, a)
    canvas = Image.alpha_composite(canvas.convert("RGBA"), scrim)
    # bottom vignette
    vig = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(vig)
    for y in range(H - 220, H):
        a = int(170 * ((y - (H - 220)) / 220) ** 1.4)
        d.line([(0, y), (W, y)], fill=(10, 10, 10, a))
    canvas = Image.alpha_composite(canvas, vig)

    font_dir = ROOT / "public" / "fonts"
    serif = lambda s: ImageFont.truetype(str(font_dir / "Oranienbaum-Regular.ttf"), s)
    sans_path = ROOT / "node_modules" / "@fontsource" / "manrope" / "files" / "manrope-cyrillic-500-normal.woff2"
    # PIL cannot read woff2 reliably; fall back to a system sans if present
    sans_candidates = [
        r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    sans_file = next((p for p in sans_candidates if os.path.exists(p)), None)
    sans = (lambda s: ImageFont.truetype(sans_file, s)) if sans_file else (lambda s: ImageFont.load_default())

    d = ImageDraw.Draw(canvas)
    silver = (217, 217, 217, 255)
    red = (230, 30, 30, 255)
    white = (232, 236, 239, 255)

    # small label
    d.text((78, 76), "КАРАОКЕ  ·  ШОУ-КЛУБ  ·  ТЕАТР  ·  ЛАУНЖ-БАР", font=sans(20), fill=silver)
    # big wordmark
    d.text((70, 106), "7 НЕБО", font=serif(146), fill=white)
    # red rule
    d.rectangle([80, 292, 470, 298], fill=red)
    # headline
    d.text((76, 330), "ТВОЙ ВЕЧЕР", font=serif(74), fill=white)
    d.text((76, 400), "НА СЕДЬМОМ НЕБЕ", font=serif(74), fill=white)
    d.text((80, 512), "Караоке. Шоу-клуб. Театр. Лаунж-бар.", font=sans(26), fill=(217, 217, 217, 255))
    # age badge
    d.rounded_rectangle([1080, 40, 1146, 82], radius=6, outline=silver, width=2)
    d.text((1093, 47), "18+", font=sans(24), fill=silver)
    canvas.convert("RGB").save(OUT / "og-image.jpg", "JPEG", quality=88, optimize=True)
    print("og-image.jpg", (OUT / "og-image.jpg").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    process()
    make_og()
