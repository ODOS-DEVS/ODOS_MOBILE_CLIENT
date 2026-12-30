#!/usr/bin/env python3
"""Draw the app icons: the ODOS wordmark, with the same font and proportions as the app.

Run with: npm run generate-icons

Pillow is the only requirement. The proportions are the ones in
components/brand/Wordmark.tsx: change them there and here together.
"""

from __future__ import annotations

import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "images"
FONT = ROOT / "assets" / "fonts" / "Montserrat-Bold.ttf"

LETTER_SPACING = -0.045
DOT = 0.21
DOT_GAP = 0.05

WHITE, INK, ORANGE = "#ffffff", "#111111", "#ff6a2b"
OVERSAMPLE = 4

# Android promises to show only the central 66dp circle of the 108dp layer.
SAFE_RADIUS = 33 / 108

# name -> pixels, words, share of the width they fill, background, letters, dot
ICONS = {
    # The App Store refuses an icon with an alpha channel, so these have a background.
    "icon": (1024, "odos", 0.76, WHITE, INK, ORANGE),
    "icon-dark": (1024, "odos", 0.76, INK, WHITE, ORANGE),
    # iOS colours this one itself, from its greys.
    "icon-tinted": (1024, "odos", 0.76, "#000000", WHITE, "#b0b0b0"),
    "adaptive-icon": (1024, "odos", 0.55, None, INK, ORANGE),
    # One colour each: the phone uses only their shape.
    "adaptive-icon-monochrome": (1024, "odos", 0.55, None, WHITE, WHITE),
    # Four letters can't be read this small, so it is the first and the dot.
    "notification-icon": (96, "o", 0.88, None, WHITE, WHITE),
    "favicon": (192, "o", 0.88, None, ORANGE, ORANGE),
}


def wordmark(text: str, width: int, letters: str, dot: str) -> Image.Image:
    """The word and its dot, cropped to what is painted, `width` pixels wide."""
    em = 1000
    font = ImageFont.truetype(str(FONT), em)
    sheet = Image.new("RGBA", (em * (len(text) + 2), em * 2), (0, 0, 0, 0))
    draw = ImageDraw.Draw(sheet)
    x, baseline = em / 2, em * 1.4
    for letter in text:
        draw.text((x, baseline), letter, font=font, fill=letters, anchor="ls")
        x += font.getlength(letter) + LETTER_SPACING * em
    x += DOT_GAP * em
    draw.ellipse([x, baseline - DOT * em, x + DOT * em, baseline], fill=dot)
    word = sheet.crop(sheet.getbbox())
    return word.resize((width, round(word.height * width / word.width)), Image.Resampling.LANCZOS)


def reach(image: Image.Image) -> float:
    """How far from the centre anything is painted, as a share of the width."""
    left, top, right, bottom = image.getchannel("A").getbbox()
    middle = image.width / 2
    return max(math.hypot(x - middle, y - middle) for x in (left, right) for y in (top, bottom)) / image.width


def main() -> None:
    for name, (size, text, share, background, letters, dot) in ICONS.items():
        big = size * OVERSAMPLE
        word = wordmark(text, round(big * share), letters, dot)
        image = Image.new("RGBA", (big, big), background or (0, 0, 0, 0))
        # Centred by everything painted, the tall "d" included.
        image.alpha_composite(word, ((big - word.width) // 2, (big - word.height) // 2))
        image = image.resize((size, size), Image.Resampling.BOX)
        if name.startswith("adaptive") and reach(image) > SAFE_RADIUS:
            sys.exit(f"{name}: the word leaves Android's safe circle and would be clipped.")
        if background:
            image = image.convert("RGB")
        image.save(ASSETS / f"{name}.png", format="PNG", optimize=True)
        print(f"{name}.png  {size}x{size}")


if __name__ == "__main__":
    main()
