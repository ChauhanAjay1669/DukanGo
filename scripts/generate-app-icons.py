#!/usr/bin/env python3
"""Generate DukaanGo app icons + splash screens (customer & delivery).

Usage:  python scripts/generate-app-icons.py
Needs:  Pillow  (pip install pillow)
Outputs PNGs into apps/customer-mobile/assets/ and apps/delivery-mobile/assets/.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DEEP = (11, 61, 46)       # #0B3D2E
DARK = (7, 35, 27)        # #07231B
EMERALD = (18, 160, 107)  # #12A06B
ORANGE = (255, 122, 26)   # #FF7A1A
CREAM = (246, 243, 236)   # #F6F3EC
WHITE = (255, 255, 255)
GOLD = (245, 179, 1)      # #F5B301

FONT_CANDIDATES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
]


def font(size):
    for path in FONT_CANDIDATES:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def vertical_gradient(size, top, bottom):
    img = Image.new("RGB", size, top)
    draw = ImageDraw.Draw(img)
    for y in range(size[1]):
        t = y / max(size[1] - 1, 1)
        draw.line([(0, y), (size[0], y)], fill=tuple(
            round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img


def draw_bag(draw, cx, cy, scale, delivery=False):
    """White shopping bag with orange handle; delivery adds a gold pin badge."""
    w, h = 420 * scale, 460 * scale
    x0, y0, x1, y1 = cx - w / 2, cy - h / 2 + 60 * scale, cx + w / 2, cy + h / 2 + 60 * scale
    # handle
    draw.arc([cx - 130 * scale, y0 - 190 * scale, cx + 130 * scale, y0 + 90 * scale],
             start=180, end=360, fill=ORANGE, width=max(8, int(42 * scale)))
    # bag body (slightly tapered via polygon)
    draw.polygon([(x0, y0), (x1, y0), (x1 - 36 * scale, y1), (x0 + 36 * scale, y1)], fill=WHITE)
    # awning stripe on bag top
    stripe_h = 74 * scale
    stripes = 6
    for i in range(stripes):
        sx0 = x0 + (w / stripes) * i
        sx1 = x0 + (w / stripes) * (i + 1)
        draw.polygon([(sx0, y0), (sx1, y0),
                      (sx1 - 6 * scale, y0 + stripe_h), (sx0 - 6 * scale, y0 + stripe_h)],
                     fill=ORANGE if i % 2 == 0 else EMERALD)
    # D letter
    f = font(int(300 * scale))
    draw.text((cx, cy + 130 * scale), "D", font=f, fill=DEEP, anchor="mm")
    if delivery:
        # gold location-pin badge bottom-right
        px, py, r = x1 - 30 * scale, y1 - 40 * scale, 105 * scale
        draw.ellipse([px - r, py - r, px + r, py + r], fill=GOLD)
        draw.polygon([(px - 52 * scale, py + 62 * scale), (px + 52 * scale, py + 62 * scale),
                      (px, py + 165 * scale)], fill=GOLD)
        draw.ellipse([px - 42 * scale, py - 42 * scale, px + 42 * scale, py + 42 * scale], fill=WHITE)


def make_icon(delivery=False):
    img = vertical_gradient((1024, 1024), EMERALD, DARK).convert("RGBA")
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse([-260, -300, 420, 380], fill=ORANGE + (70,))
    od.ellipse([700, 680, 1240, 1220], fill=EMERALD + (90,))
    od.ellipse([760, -180, 1120, 180], fill=GOLD + (60,))
    img.alpha_composite(overlay)
    draw = ImageDraw.Draw(img)
    draw_bag(draw, 512, 500, 1.05, delivery=delivery)
    return img.convert("RGB")


def make_adaptive(delivery=False):
    img = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw_bag(draw, 512, 500, 0.92, delivery=delivery)
    return img


def make_splash(delivery=False):
    img = vertical_gradient((1242, 2436), EMERALD, DARK).convert("RGBA")
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse([-350, -350, 500, 500], fill=ORANGE + (70,))
    od.ellipse([850, 1950, 1600, 2700], fill=EMERALD + (90,))
    img.alpha_composite(overlay)
    draw = ImageDraw.Draw(img)
    draw_bag(draw, 621, 980, 1.25, delivery=delivery)
    title = "DukaanGo Delivery" if delivery else "DukaanGo"
    draw.text((621, 1520), title, font=font(118), fill=WHITE, anchor="mm")
    draw.text((621, 1665), "Har Dukaan, Ab Online!", font=font(56),
              fill=(255, 209, 168), anchor="mm")
    return img.convert("RGB")


def main():
    targets = [
        (ROOT / "apps/customer-mobile/assets", False),
        (ROOT / "apps/delivery-mobile/assets", True),
    ]
    for folder, delivery in targets:
        folder.mkdir(parents=True, exist_ok=True)
        make_icon(delivery).save(folder / "icon.png")
        make_adaptive(delivery).save(folder / "adaptive-icon.png")
        make_splash(delivery).save(folder / "splash.png")
        make_icon(delivery).resize((48, 48)).save(folder / "favicon.png")
        print(f"Wrote icons to {folder}")


if __name__ == "__main__":
    main()
