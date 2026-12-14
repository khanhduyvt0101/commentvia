#!/usr/bin/env python3
"""Open Graph image (1200x630) in the look of the hero's end frame (design-spec §3.2).

Run: uv run --with pillow scripts/generate-og-image.py public/og-image.png
Pillow is a one-off tool here (not a project dependency); font: the self-hosted Inter variable woff2.
The tally numbers are the website's labelled example, and the image says "Example" too.
"""
from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
INTER = ROOT / "src/assets/inter-latin-wght-normal.woff2"
MARK = ROOT / "src/assets/commentvia-mark.png"

# Light tokens (packages/util/lib/design-tokens.ts).
PAPER = "#FAF7F2"
RAISED = "#FFFFFF"
INK = "#141218"
MUTED = "#6B6672"
LINE = "#E7E1D8"
ACCENT = "#A800B7"
OK = "#0F9B5F"
OK_INK = "#0B7A4B"

W, H = 1200, 630
SCALE = 2  # draw at 2x, downsample once for smooth edges


def inter(size: int, weight: int) -> ImageFont.FreeTypeFont:
    font = ImageFont.truetype(str(INTER), size * SCALE)
    font.set_variation_by_axes([weight])
    return font


def s(*values: float) -> Any:
    """Scale design pixels to the 2x canvas (Any: Pillow wants fixed-size tuples)."""
    return tuple(round(v * SCALE) for v in values)


def shadow_card(canvas: Image.Image, box: tuple[int, int, int, int], radius: int) -> None:
    x1, y1, x2, y2 = box
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).rounded_rectangle(s(x1, y1 + 18, x2, y2 + 18), radius=radius * SCALE, fill=(20, 18, 24, 46))
    canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(26 * SCALE)))
    ImageDraw.Draw(canvas).rounded_rectangle(s(*box), radius=radius * SCALE, fill=RAISED, outline=LINE, width=SCALE)


def tick(draw: ImageDraw.ImageDraw, cx: float, cy: float) -> None:
    draw.ellipse(s(cx - 10, cy - 10, cx + 10, cy + 10), fill=OK)
    draw.line([s(cx - 4.5, cy + 0.5), s(cx - 1, cy + 4), s(cx + 5, cy - 3.5)], fill=RAISED, width=3 * SCALE, joint="curve")


def ghost_bill_line(draw: ImageDraw.ImageDraw) -> None:
    """Dashed line stepping up behind the ledger: per-contact pricing (illustration)."""
    steps = [(600, 560), (690, 560), (690, 500), (780, 500), (780, 420), (870, 420), (870, 330), (960, 330), (960, 230), (1050, 230), (1050, 120), (1160, 120)]
    for (ax, ay), (bx, by) in zip(steps, steps[1:]):
        length = max(abs(bx - ax), abs(by - ay))
        for start in range(0, int(length), 14):
            t1, t2 = start / length, min(start + 7, length) / length
            draw.line([s(ax + (bx - ax) * t1, ay + (by - ay) * t1), s(ax + (bx - ax) * t2, ay + (by - ay) * t2)], fill="#CFC9D3", width=3 * SCALE)


def build(output: Path) -> None:
    canvas = Image.new("RGBA", s(W, H), PAPER)
    draw = ImageDraw.Draw(canvas)
    ghost_bill_line(draw)

    # Brand.
    mark = Image.open(MARK).convert("RGBA").resize(s(40, 40), Image.Resampling.LANCZOS)
    canvas.alpha_composite(mark, s(72, 64))
    draw.text(s(124, 70), "CommentVia", font=inter(26, 700), fill=INK)

    # Copy.
    draw.text(s(72, 168), "Comment-to-DM for Instagram creators", font=inter(22, 600), fill=ACCENT)
    title = inter(74, 760)
    draw.text(s(68, 206), "Every comment.", font=title, fill=INK)
    draw.text(s(68, 290), "Accounted for.", font=title, fill=INK)
    body = inter(23, 450)
    draw.text(s(72, 400), "Your link by DM in seconds, and what", font=body, fill=MUTED)
    draw.text(s(72, 432), "happened to every single comment.", font=body, fill=MUTED)
    draw.rounded_rectangle(s(72, 494, 392, 548), radius=14 * SCALE, fill=ACCENT)
    draw.text(s(232, 521), "One flat price · Free plan", font=inter(21, 650), fill=RAISED, anchor="mm")

    # Ledger card.
    lx1, ly1, lx2, ly2 = 690, 92, 1110, 548
    shadow_card(canvas, (lx1, ly1, lx2, ly2), 28)
    draw = ImageDraw.Draw(canvas)
    for x in range(lx1 + 34, lx2 - 20, 22):  # perforated top edge
        draw.ellipse(s(x - 4, ly1 - 4, x + 4, ly1 + 4), fill=PAPER)
    num = inter(40, 760)
    small = inter(16, 550)
    draw.text(s(lx1 + 32, ly1 + 34), "1,240", font=num, fill=INK)
    draw.text(s(lx1 + 32, ly1 + 84), "comments", font=small, fill=MUTED)
    draw.text(s(lx1 + 200, ly1 + 34), "1,240", font=num, fill=OK_INK)
    draw.text(s(lx1 + 200, ly1 + 84), "accounted for", font=small, fill=MUTED)
    draw.line([s(lx1 + 28, ly1 + 122), s(lx2 - 28, ly1 + 122)], fill=LINE, width=SCALE)

    rows = [("link please", "Sent"), ("LINK!!", "Opened"), ("need the link", "Sent"), ("Link?", "Sent"), ("can I get the link?", "Opened")]
    row_font = inter(18, 500)
    status_font = inter(16, 650)
    for index, (comment, status) in enumerate(rows):
        y = ly1 + 150 + index * 54
        draw.ellipse(s(lx1 + 32, y, lx1 + 64, y + 32), fill="#EFE9F0")
        draw.rounded_rectangle(s(lx1 + 76, y + 2, lx1 + 150, y + 10), radius=4 * SCALE, fill=LINE)
        draw.text(s(lx1 + 76, y + 14), comment, font=row_font, fill=INK)
        tick(draw, lx2 - 118, y + 16)
        draw.text(s(lx2 - 100, y + 16), status, font=status_font, fill=OK_INK, anchor="lm")

    # Price tag pinned at the ledger's top right.
    tag = (lx2 - 96, ly1 - 30, lx2 + 34, ly1 + 40)
    shadow_card(canvas, tag, 16)
    draw = ImageDraw.Draw(canvas)
    draw.rounded_rectangle(s(*tag), radius=16 * SCALE, fill=RAISED, outline=ACCENT, width=2 * SCALE)
    draw.text(s(tag[0] + 65, tag[1] + 28), "$15", font=inter(30, 780), fill=ACCENT, anchor="mm")
    draw.text(s(tag[0] + 65, tag[1] + 54), "/ month", font=inter(14, 600), fill=MUTED, anchor="mm")

    # End-frame line + Example label.
    draw.text(s((lx1 + lx2) / 2, ly2 + 34), "1,240 comments · 1,240 accounted for · still $15", font=inter(17, 600), fill=INK, anchor="mm")
    draw.rounded_rectangle(s(lx1, ly2 + 56, lx1 + 78, ly2 + 80), radius=12 * SCALE, fill="#EFEAE3")
    draw.text(s(lx1 + 39, ly2 + 68), "Example", font=inter(13, 650), fill=MUTED, anchor="mm")

    canvas.convert("RGB").resize((W, H), Image.Resampling.LANCZOS).save(output, "PNG", optimize=True)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("usage: generate-og-image.py <output.png>")
    build(Path(sys.argv[1]))
