from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"D:\Downloads\游戏")
ASSETS = ROOT / "assets"
ASSETS.mkdir(exist_ok=True)

BASE = 64
DARK = (11, 19, 24, 255)
LINE = (28, 42, 50, 255)
BROWN = (138, 99, 64, 255)
BROWN_HI = (201, 162, 106, 255)
GOLD = (242, 193, 78, 255)
GOLD_HI = (255, 243, 190, 255)
GOLD_DARK = (110, 69, 16, 255)
TEAL = (95, 208, 197, 255)
TEAL_DARK = (31, 102, 100, 255)
STEEL = (109, 133, 141, 255)

def logo_layer():
    img = Image.new("RGBA", (BASE, BASE), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 矿石
    d.rectangle((42, 45, 49, 52), fill=GOLD_DARK)
    d.rectangle((43, 44, 48, 51), fill=GOLD)
    d.rectangle((43, 44, 45, 46), fill=GOLD_HI)
    d.polygon([(15, 48), (20, 44), (23, 51), (18, 54)], fill=TEAL_DARK)
    d.polygon([(16, 48), (20, 45), (22, 50), (18, 52)], fill=TEAL)
    d.rectangle((25, 52, 31, 55), fill=GOLD_DARK)
    d.rectangle((26, 51, 30, 54), fill=GOLD)
    # 木柄
    d.line((19, 51, 39, 29), fill=GOLD_DARK, width=7)
    d.line((20, 50, 39, 29), fill=BROWN, width=4)
    d.line((21, 49, 38, 30), fill=BROWN_HI, width=1)
    # 镐头
    pts = [(22, 22), (27, 15), (38, 16), (48, 24), (46, 28), (38, 22), (28, 25), (24, 28)]
    d.polygon(pts, fill=GOLD_DARK)
    inset = [(24, 22), (28, 17), (37, 18), (45, 24), (44, 25), (37, 21), (28, 23), (25, 26)]
    d.polygon(inset, fill=GOLD)
    d.line((28, 17, 37, 18), fill=GOLD_HI, width=1)
    d.rectangle((31, 21, 34, 27), fill=STEEL)
    d.rectangle((31, 21, 34, 22), fill=(180, 200, 205, 255))
    # 火花
    d.rectangle((55, 16, 57, 18), fill=GOLD_HI)
    d.rectangle((52, 21, 54, 23), fill=GOLD)
    d.rectangle((10, 29, 12, 31), fill=GOLD)
    return img

def background():
    img = Image.new("RGBA", (BASE, BASE), DARK)
    d = ImageDraw.Draw(img)
    for x in range(0, BASE, 8):
        d.line((x, 0, x, BASE), fill=(17, 28, 34, 255))
    for y in range(0, BASE, 8):
        d.line((0, y, BASE, y), fill=(17, 28, 34, 255))
    d.rectangle((0, 0, BASE - 1, BASE - 1), outline=LINE, width=2)
    d.rectangle((3, 3, BASE - 4, BASE - 4), outline=(38, 58, 68, 255), width=1)
    return img

def scaled(img, size):
    return img.resize((size, size), Image.NEAREST)

# 完整图标（兼容旧版 Android）
icon = background()
icon.alpha_composite(logo_layer())
scaled(icon, 1024).save(ASSETS / "icon-only.png")

# 自适应图标：前景透明 + 背景
fg = Image.new("RGBA", (BASE, BASE), (0, 0, 0, 0))
fg.alpha_composite(logo_layer())
scaled(fg, 1024).save(ASSETS / "icon-foreground.png")
scaled(background(), 1024).save(ASSETS / "icon-background.png")

# 启动图
splash = Image.new("RGBA", (2732, 2732), DARK)
d = ImageDraw.Draw(splash)
for x in range(0, 2732, 80):
    d.line((x, 0, x, 2732), fill=(15, 24, 29, 255))
for y in range(0, 2732, 80):
    d.line((0, y, 2732, y), fill=(15, 24, 29, 255))
icon_big = scaled(icon, 760)
splash.alpha_composite(icon_big, ((2732 - 760) // 2, 720))
font_path = r"C:\Windows\Fonts\msyh.ttc"
try:
    title_font = ImageFont.truetype(font_path, 130)
    sub_font = ImageFont.truetype(font_path, 54)
except Exception:
    title_font = ImageFont.load_default()
    sub_font = ImageFont.load_default()

def centered(text, font, y, fill):
    box = d.textbbox((0, 0), text, font=font)
    w = box[2] - box[0]
    d.text(((2732 - w) / 2, y), text, font=font, fill=fill)

centered("放置小矿场", title_font, 1580, GOLD)
centered("IDLE MINE · PIXEL", sub_font, 1750, (180, 196, 201, 255))
splash.convert("RGB").save(ASSETS / "splash.png")
splash.convert("RGB").save(ASSETS / "splash-dark.png")

print("wrote", ASSETS)
for path in sorted(ASSETS.iterdir()):
    print(path.name, path.stat().st_size)
