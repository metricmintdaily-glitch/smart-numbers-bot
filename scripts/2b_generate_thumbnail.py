import json
import os
import textwrap
from PIL import Image, ImageDraw, ImageFont

SCRIPT_PATH = "build/script.json"
THEMES_PATH = "config/themes.json"
OUT_THUMB = "build/thumbnail.jpg"

with open(SCRIPT_PATH, "r", encoding="utf-8") as f:
    script = json.load(f)

with open(THEMES_PATH, "r", encoding="utf-8") as f:
    themes = json.load(f)

title = script.get("title", "Metric Mint Daily")
search_text = f"{title} {script.get('caption', '')}".lower()

# Pick best matching theme by keyword
selected_key = "policy_money"
best_hits = 0
for key, cfg in themes.items():
    hits = sum(1 for kw in cfg.get("keywords", []) if kw in search_text)
    if hits > best_hits:
        best_hits = hits
        selected_key = key

theme = themes[selected_key]
theme["key"] = selected_key

# Save chosen theme back into build/script.json so Remotion can read it
script["theme"] = theme
with open(SCRIPT_PATH, "w", encoding="utf-8") as f:
    json.dump(script, f, ensure_ascii=False, indent=2)

# Generate eye-catching 1080x1920 vertical thumbnail (for Shorts/Reels/FB)
W, H = 1080, 1920
img = Image.new("RGB", (W, H), theme["bg_start"])
draw = ImageDraw.Draw(img)

# Simple vertical gradient
r1, g1, b1 = int(theme["bg_start"][1:3], 16), int(theme["bg_start"][3:5], 16), int(theme["bg_start"][5:7], 16)
r2, g2, b2 = int(theme["bg_end"][1:3], 16), int(theme["bg_end"][3:5], 16), int(theme["bg_end"][5:7], 16)
for y in range(H):
    ratio = y / H
    r = int(r1 + (r2 - r1) * ratio)
    g = int(g1 + (g2 - g1) * ratio)
    b = int(b1 + (b2 - b1) * ratio)
    draw.line([(0, y), (W, y)], fill=(r, g, b))

def load_font(size):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()

badge_font = load_font(44)
title_font = load_font(88)
brand_font = load_font(40)

# Accent frame border
draw.rectangle([42, 42, W - 42, H - 42], outline=theme["accent"], width=8)

# Top badge pill
badge_text = theme["label"].upper()
draw.rounded_rectangle([90, 260, 560, 355], radius=24, fill=theme["accent"])
draw.text((125, 282), badge_text, font=badge_font, fill=theme["badge_text"])

# Wrapped headline
clean_title = title.replace("#Shorts", "").strip()
lines = textwrap.wrap(clean_title, width=16)[:5]
y_pos = 520
for line in lines:
    draw.text((90, y_pos), line, font=title_font, fill="#FFFFFF")
    y_pos += 118

# Bottom brand bar
draw.text((90, H - 220), "@metricmint.daily", font=brand_font, fill=theme["accent"])

os.makedirs("build", exist_ok=True)
img.save(OUT_THUMB, "JPEG", quality=92)
print(f"Selected theme: {selected_key} | Saved thumbnail to {OUT_THUMB}")