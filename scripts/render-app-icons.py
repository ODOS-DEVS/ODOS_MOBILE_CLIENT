#!/usr/bin/env python3
"""Draw the app icon PNGs from the vector files in assets/images/source.

Run with: npm run generate-icons

Edit the SVG files, never the PNGs. Pillow is the only requirement, so this
reads just the SVG these files use: rect, path (M L H V A Z), and one group
with "translate(x y) scale(s)". Anything else stops the script with an error.
"""

from __future__ import annotations

import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "images"
SOURCE = ASSETS / "source"
GRID = 1024  # every source file has viewBox="0 0 1024 1024"
OVERSAMPLE = 4

# name -> (pixels, has alpha). The App Store rejects an icon with an alpha
# channel, so icon.png must stay opaque.
OUTPUTS = {
    "icon": (1024, False),
    "adaptive-icon": (1024, True),
    "adaptive-icon-monochrome": (1024, True),
    "notification-icon": (96, True),
    "splash": (1024, True),
    "splash-dark": (1024, True),
    "logo-mark": (1024, True),
    "logo-mark-dark": (1024, True),
    "favicon": (192, True),
}

# Android promises to show only the central 66dp circle of the 108dp layer.
SAFE_RADIUS = GRID * 33 / 108
MASKED = ("adaptive-icon", "adaptive-icon-monochrome")

ARGUMENTS = {"M": 2, "L": 2, "H": 1, "V": 1, "A": 7, "Z": 0}


def arc_points(x0, y0, rx, ry, large, sweep, x1, y1):
    """SVG endpoint arc (without rotation) as a run of short lines."""
    dx, dy = (x0 - x1) / 2, (y0 - y1) / 2
    fit = (dx / rx) ** 2 + (dy / ry) ** 2
    if fit > 1:
        rx, ry = rx * math.sqrt(fit), ry * math.sqrt(fit)
        fit = 1.0
    k = math.sqrt(max(0.0, 1 / fit - 1)) * (-1 if large == sweep else 1)
    cx = k * rx * dy / ry + (x0 + x1) / 2
    cy = -k * ry * dx / rx + (y0 + y1) / 2
    start = math.atan2((y0 - cy) / ry, (x0 - cx) / rx)
    turn = math.atan2((y1 - cy) / ry, (x1 - cx) / rx) - start
    if sweep and turn < 0:
        turn += 2 * math.pi
    if not sweep and turn > 0:
        turn -= 2 * math.pi
    steps = max(8, int(abs(turn) * max(rx, ry) / 2))
    return [
        (cx + rx * math.cos(start + turn * i / steps), cy + ry * math.sin(start + turn * i / steps))
        for i in range(1, steps + 1)
    ]


def subpaths(d: str):
    tokens = re.findall(r"[A-Za-z]|-?\d+(?:\.\d+)?", d)
    shapes, points, i = [], [], 0
    while i < len(tokens):
        command = tokens[i]
        if command not in ARGUMENTS:
            raise SystemExit(f"Unsupported path command: {command}")
        count = ARGUMENTS[command]
        v = [float(t) for t in tokens[i + 1 : i + 1 + count]]
        i += 1 + count
        if command == "M":
            points = [(v[0], v[1])]
        elif command == "L":
            points.append((v[0], v[1]))
        elif command == "H":
            points.append((v[0], points[-1][1]))
        elif command == "V":
            points.append((points[-1][0], v[0]))
        elif command == "A":
            if v[2] != 0:
                raise SystemExit("Rotated arcs are not supported.")
            points += arc_points(*points[-1], v[0], v[1], v[3] == 1, v[4] == 1, v[5], v[6])
        else:
            shapes.append(points)
    return shapes


def render(svg: Path, size: int) -> Image.Image:
    big = size * OVERSAMPLE
    unit = big / GRID
    canvas = Image.new("RGBA", (big, big), (0, 0, 0, 0))

    def paint(mask: Image.Image, colour: str):
        # Alpha only ever holds 0 or 255 here, so a plain paste is exact.
        canvas.paste(Image.new("RGBA", (big, big), colour), (0, 0), mask)

    def walk(node, scale, tx, ty):
        for child in node:
            tag = child.tag.rsplit("}", 1)[-1]
            if tag == "g":
                move = re.fullmatch(
                    r"translate\((\S+) (\S+)\) scale\((\S+)\)", child.get("transform", "")
                )
                if not move:
                    raise SystemExit(f"{svg.name}: unsupported group transform")
                x, y, s = map(float, move.groups())
                walk(child, scale * s, tx + x * scale, ty + y * scale)
                continue

            mask = Image.new("1", (big, big), 0)
            if tag == "rect":
                x, y = float(child.get("x", 0)), float(child.get("y", 0))
                w, h = float(child.get("width")), float(child.get("height"))
                ImageDraw.Draw(mask).rounded_rectangle(
                    [
                        (tx + x * scale) * unit,
                        (ty + y * scale) * unit,
                        (tx + (x + w) * scale) * unit - 1,
                        (ty + (y + h) * scale) * unit - 1,
                    ],
                    radius=float(child.get("rx", 0)) * scale * unit,
                    fill=1,
                )
            elif tag == "path":
                holes = child.get("fill-rule") == "evenodd"
                for shape in subpaths(child.get("d")):
                    layer = Image.new("1", (big, big), 0)
                    ImageDraw.Draw(layer).polygon(
                        [((tx + x * scale) * unit, (ty + y * scale) * unit) for x, y in shape], fill=1
                    )
                    join = ImageChops.logical_xor if holes else ImageChops.logical_or
                    mask = join(mask, layer)
            else:
                raise SystemExit(f"{svg.name}: unsupported element <{tag}>")
            paint(mask, child.get("fill"))

    walk(ET.parse(svg).getroot(), 1.0, 0.0, 0.0)
    return canvas.resize((size, size), Image.Resampling.BOX)


def reach(image: Image.Image) -> float:
    """Distance from the centre to the farthest painted pixel."""
    alpha = image.getchannel("A")
    middle = image.width / 2
    farthest = 0.0
    for y in range(image.height):
        box = alpha.crop((0, y, image.width, y + 1)).getbbox()
        if box:
            for x in (box[0], box[2]):
                farthest = max(farthest, math.hypot(x - middle, y + 0.5 - middle))
    return farthest


def main() -> None:
    for name, (size, has_alpha) in OUTPUTS.items():
        image = render(SOURCE / f"{name}.svg", size)
        if name in MASKED and reach(image) > SAFE_RADIUS:
            sys.exit(f"{name}: artwork leaves Android's safe circle and would be clipped.")
        if not has_alpha:
            if image.getchannel("A").getextrema()[0] < 255:
                sys.exit(f"{name}: the background must cover the whole square.")
            image = image.convert("RGB")
        image.save(ASSETS / f"{name}.png", format="PNG", optimize=True)
        print(f"{name}.png  {size}x{size}{'' if has_alpha else '  opaque'}")


if __name__ == "__main__":
    main()
