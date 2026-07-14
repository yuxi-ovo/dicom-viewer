from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "marketing"
FONT = "/System/Library/Fonts/STHeiti Medium.ttc"

PROMOS = [
    {
        "input": "/var/folders/q5/3f454hnd1ps63lpb0c2y8d380000gn/T/codex-clipboard-b3baf987-62c6-4871-bcee-16785839f5cb.png",
        "output": "dicom-promo-01.png",
        "kicker": "DICOM VIEWER  /  医学影像浏览器",
        "title": "DICOM影像浏览器  定制开发",
        "subtitle": "真实项目界面展示，支持按需求调整功能、交互与部署方式",
        "tags": ["多平面阅片", "测量标注", "窗宽窗位"],
        "index": "01",
    },
    {
        "input": "/var/folders/q5/3f454hnd1ps63lpb0c2y8d380000gn/T/codex-clipboard-b18798ca-b418-4a48-8533-45fae5d818b0.png",
        "output": "dicom-promo-02.png",
        "kicker": "MPR  /  360 VIEW",
        "title": "MPR多平面重建  360°查看",
        "subtitle": "轴位、冠状位、矢状位联动，支持空间定位与裁剪控制",
        "tags": ["MPR多平面", "360°视图", "空间定位"],
        "index": "02",
    },
    {
        "input": "/var/folders/q5/3f454hnd1ps63lpb0c2y8d380000gn/T/codex-clipboard-67c34ded-fa71-477f-9577-07ca2157a588.png",
        "output": "dicom-promo-03.png",
        "kicker": "3D VOLUME RENDERING",
        "title": "3D体渲染  色彩与透明度控制",
        "subtitle": "支持体数据重建、裁剪、采样和渲染参数定制",
        "tags": ["3D体渲染", "色彩/透明度", "裁剪控制"],
        "index": "03",
    },
]

SIZE = 2048
BG = (9, 12, 18, 255)
SURFACE = (19, 24, 34, 255)
ACCENT = (40, 231, 186, 255)
TEXT = (248, 249, 251, 255)
MUTED = (179, 187, 199, 255)
BORDER = (58, 64, 75, 255)
GRID = (24, 28, 36, 255)
TAG_BG = (27, 33, 43, 255)


def font(size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT, size=size)


def rounded_image(source: Image.Image, size: tuple[int, int], radius: int) -> Image.Image:
    image = source.convert("RGB").resize(size, Image.Resampling.LANCZOS).convert("RGBA")
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0], size[1]), radius=radius, fill=255)
    image.putalpha(mask)
    return image


def draw_tag(draw: ImageDraw.ImageDraw, value: str, x: int, y: int) -> int:
    tag_font = font(28)
    box = draw.textbbox((0, 0), value, font=tag_font)
    width = box[2] - box[0] + 74
    draw.rounded_rectangle((x, y, x + width, y + 64), radius=10, fill=TAG_BG, outline=BORDER, width=2)
    draw.ellipse((x + 22, y + 27, x + 32, y + 37), fill=ACCENT)
    draw.text((x + 44, y + 14), value, font=tag_font, fill=TEXT)
    return width


for promo in PROMOS:
    canvas = Image.new("RGBA", (SIZE, SIZE), BG)
    draw = ImageDraw.Draw(canvas)

    for value in range(0, SIZE + 1, 128):
        draw.line((value, 0, value, SIZE), fill=GRID, width=1)
        draw.line((0, value, SIZE, value), fill=GRID, width=1)

    draw.rectangle((96, 106, 214, 114), fill=ACCENT)
    draw.text((96, 160), promo["kicker"], font=font(26), fill=ACCENT)
    draw.text((96, 242), promo["title"], font=font(68), fill=TEXT)
    draw.text((100, 338), promo["subtitle"], font=font(30), fill=MUTED)
    draw.text((1845, 188), promo["index"], font=font(92), fill=(38, 43, 52, 255))

    shot_box = (96, 526, 1952, 1628)
    shot_size = (shot_box[2] - shot_box[0], shot_box[3] - shot_box[1])
    source = Image.open(promo["input"])
    shot = rounded_image(source, shot_size, 18)

    shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    shadow_draw = ImageDraw.Draw(shadow)
    shadow_draw.rounded_rectangle((88, 532, 1960, 1648), radius=24, fill=(0, 0, 0, 180))
    shadow = shadow.filter(ImageFilter.GaussianBlur(28))
    canvas.alpha_composite(shadow)
    canvas.alpha_composite(shot, dest=(shot_box[0], shot_box[1]))

    draw = ImageDraw.Draw(canvas)
    draw.rounded_rectangle(shot_box, radius=18, outline=BORDER, width=2)

    tag_x = 96
    for tag in promo["tags"]:
        tag_x += draw_tag(draw, tag, tag_x, 1715) + 18

    draw.text((96, 1880), "功能可定制  /  支持本地与服务器部署", font=font(28), fill=MUTED)
    draw.text((1608, 1885), "WEB DICOM VIEWER", font=font(22), fill=(105, 113, 126, 255))

    output = OUT / promo["output"]
    canvas.convert("RGB").save(output, quality=95, optimize=True)
    print(output)
