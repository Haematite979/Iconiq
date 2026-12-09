"""Convert the 10 uploaded WhatsApp design images into clean portfolio JPEGs."""
from PIL import Image
import os

SRC = "/home/z/my-project/upload"
DST = "/home/z/my-project/public/images/portfolio"

# (source filename, destination filename)
mapping = [
    ("IMG-20261111-WA0192.jpg", "iconiq-gradient-wordmark.jpg"),
    ("IMG-20261116-WA0053(1).jpg", "iconiq-pen-bulb-brand.jpg"),
    ("IMG-20261116-WA0053.jpg", "iconiq-pen-bulb-brand-alt.jpg"),
    ("IMG-20261207-WA0095.jpg", "december-don-reach-again.jpg"),
    ("IMG-20261207-WA0096.jpg", "brand-identity-services.jpg"),
    ("IMG-20261207-WA0097.jpg", "aanuoluwapo-congratulations.jpg"),
    ("IMG-20261207-WA0098.jpg", "iphone-17-pro-poster.jpg"),
    ("IMG-20261207-WA0099.jpg", "iphone-17-series-poster.jpg"),
    ("IMG-20261207-WA0100.jpg", "ea-fc-26-cover-concept.jpg"),
    ("IMG-20261207-WA0101.jpg", "graduation-omotoso.jpg"),
]

os.makedirs(DST, exist_ok=True)
for src_name, dst_name in mapping:
    src_path = os.path.join(SRC, src_name)
    dst_path = os.path.join(DST, dst_name)
    im = Image.open(src_path).convert("RGB")
    # Re-save as baseline JPEG (strips JFIF/progressive quirks), quality 88
    im.save(dst_path, "JPEG", quality=88, optimize=True)
    kb = os.path.getsize(dst_path) / 1024
    print(f"{dst_name}: {im.size[0]}x{im.size[1]} {kb:.0f}KB")
print("done")
