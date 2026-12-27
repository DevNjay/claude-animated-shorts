# python scripts/sheet.py out/sheet.jpg out/stills/*.jpg  -> contact sheet with frame names
import sys
from PIL import Image, ImageDraw
files = sys.argv[2:]
W, H, C = 270, 480, 6
sheet = Image.new("RGB", (W * C, H * ((len(files) + C - 1) // C)))
for i, f in enumerate(files):
    im = Image.open(f).resize((W, H))
    ImageDraw.Draw(im).text((4, 4), f.split("/")[-1], fill="black")
    sheet.paste(im, (i % C * W, i // C * H))
sheet.save(sys.argv[1], quality=88)
