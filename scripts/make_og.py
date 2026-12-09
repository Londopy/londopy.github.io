#!/usr/bin/env python3
"""Generate Open Graph cards (1200x630) in the site's survey-sheet style.

Writes:
  public/og-image.png            the site-wide card (home / about / fallback)
  public/og/<name>.png           one card per project in src/data/projects.json

Run from the repo root:  python scripts/make_og.py
Requires Pillow. Fonts are resolved from a candidate list (Georgia, JetBrains
Mono, DejaVu on Windows or Linux), so it runs on either.
"""
import json
import os
from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
PAPER = "#f4eee2"
INK = "#2b1f13"
DIM = "#5a4631"
FAINT = "#6f5c46"
CONTOUR = "#d9c7a8"
ACCENT = "#b03b0c"
STAR = "#a15c00"

LANG = {
    "Rust": "#dea584", "Python": "#3572a5", "TypeScript": "#3178c6",
    "C++": "#f34b7d", "Bash": "#89e051", "JavaScript": "#f1e05a",
    "x86 ASM": "#c9a227", "Astro": "#ff5a03", "Zig": "#f7a41d",
    "Nexium": "#4fd1c5", "Svelte": "#ff3e00", "Gleam": "#ffaff3", "C": "#8b949e",
    "C#": "#178600", "Odin": "#60affe", "Go": "#00add8",
}

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def find_font(candidates):
    for p in candidates:
        if os.path.exists(p):
            return p
    raise SystemExit("no font found among:\n  " + "\n  ".join(candidates))


SERIF_B = find_font([
    "C:/Windows/Fonts/georgiab.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
])
MONO = find_font([
    "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf",
    "C:/Windows/Fonts/JetBrainsMonoNerdFont-Regular.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    "C:/Windows/Fonts/DejaVuSansMono.ttf",
])
SANS = find_font([
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "C:/Windows/Fonts/DejaVuSans.ttf",
    "C:/Windows/Fonts/segoeui.ttf",
])
# JetBrains Mono has no U+2605, so draw the star with a font that has it
SYMBOL = find_font([
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    "C:/Windows/Fonts/DejaVuSansMono.ttf",
    "C:/Windows/Fonts/seguisym.ttf",
])

LEFT = 84


def base_card(label):
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    # a few contour rings off the right edge, like the corner of a map sheet
    for r in range(90, 520, 46):
        d.ellipse([1080 - r, 470 - r * 0.8, 1080 + r, 470 + r * 0.8], outline=CONTOUR, width=2 if r % 138 == 90 else 1)
    d.rectangle([22, 22, W - 23, H - 23], outline=INK, width=2)
    d.rectangle([14, 14, W - 15, H - 15], outline=FAINT, width=1)
    d.text((LEFT, 64), label, font=ImageFont.truetype(MONO, 18), fill=ACCENT)
    return img, d


def wrap(d, text, font, max_w, max_lines):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font) <= max_w:
            cur = t
        else:
            if cur:
                lines.append(cur)
            cur = w
            if len(lines) >= max_lines:
                break
    if cur and len(lines) < max_lines:
        lines.append(cur)
    # if the wrapped lines dropped content, ellipsize the last line
    if len(" ".join(lines)) < len(text):
        last = lines[-1] if lines else ""
        while last and d.textlength(last + " …", font) > max_w:
            last = last.rsplit(" ", 1)[0] if " " in last else last[:-1]
        lines[-1] = last + " …"
    return lines[:max_lines]


def lang_dots(d, x, y, langs, font):
    for name in langs:
        d.ellipse([x, y + 4, x + 15, y + 19], fill=LANG.get(name, FAINT), outline=INK)
        d.text((x + 24, y), name, font=font, fill=INK)
        x += 24 + d.textlength(name, font) + 34


def project_card(p, out):
    name = p["name"]
    img, d = base_card("LONDO.ME / PROJECTS")

    size = 76
    while size > 40:
        fn = ImageFont.truetype(SERIF_B, size)
        if d.textlength(name, fn) <= 860:
            break
        size -= 2
    d.text((LEFT - 3, 100), name, font=fn, fill=INK)

    stars = p.get("stars") or 0
    if stars >= 2:
        fs = ImageFont.truetype(SYMBOL, 26)
        s = f"\u2605 {stars}"
        d.text((W - 84 - d.textlength(s, fs), 64), s, font=fs, fill=STAR)

    y = 210
    award = p.get("award")
    if award:
        d.text((LEFT, y), f"{award['place']}, {award['event']}", font=ImageFont.truetype(MONO, 20), fill=ACCENT)
        y += 40

    ft = ImageFont.truetype(SANS, 27)
    for i, line in enumerate(wrap(d, p["tagline"], ft, 860, 4 if not award else 3)):
        d.text((LEFT, y + i * 42), line, font=ft, fill=DIM)

    langs = [x.strip() for x in p["language"].split(" + ") if x.strip()]
    lang_dots(d, LEFT, 482, langs, ImageFont.truetype(MONO, 20))
    d.text((LEFT, 540), f"londo.me/projects/{name}", font=ImageFont.truetype(MONO, 22), fill=ACCENT)
    img.save(out, optimize=True)


def main_card(data, out):
    img, d = base_card("LONDO.ME")
    d.text((LEFT - 4, 104), "London C.", font=ImageFont.truetype(SERIF_B, 92), fill=INK)

    ft = ImageFont.truetype(SANS, 31)
    for i, line in enumerate(["Software for climbing, emergency medicine,",
                              "Windows, security and amateur radio."]):
        d.text((LEFT, 250 + i * 46), line, font=ft, fill=DIM)

    flang = ImageFont.truetype(MONO, 20)
    lang_dots(d, LEFT, 392, ["Rust", "Python", "TypeScript", "Nexium", "Go"], flang)
    d.text((LEFT, 440), f"{len(data['projects'])} projects in {len(data['clusters'])} areas", font=flang, fill=FAINT)
    d.text((LEFT, 540), "londo.me", font=ImageFont.truetype(MONO, 22), fill=ACCENT)
    img.save(out, optimize=True)


def run():
    data = json.load(open(os.path.join(ROOT, "src/data/projects.json"), encoding="utf-8"))
    os.makedirs(os.path.join(ROOT, "public/og"), exist_ok=True)
    main_card(data, os.path.join(ROOT, "public/og-image.png"))
    print("wrote public/og-image.png")
    for p in data["projects"]:
        project_card(p, os.path.join(ROOT, "public/og", p["name"] + ".png"))
    print(f"wrote {len(data['projects'])} cards into public/og/")


if __name__ == "__main__":
    run()
