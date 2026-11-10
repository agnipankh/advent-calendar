"""Turn the full-size ornament paintings into small web sprites.

Reads the paintings in docs/art-source/ornaments/, removes a flat magenta
background if a painting has no transparency, trims each to its painted
area, and writes 256px-wide PNGs to assets/images/ornaments/.

The clear-glass paintings arrive with real partial transparency, which is
kept, so the tree shows through them.

Run from the repository root:  python3 tools/prepare_ornaments.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

SOURCE = Path("docs/art-source/ornaments")
TARGET = Path("assets/images/ornaments")
NAMES = ("red", "green", "cream", "glass", "star-glass", "star-gold")
SPRITE_WIDTH = 256
VISIBLE_ALPHA = 24


def with_transparency(image: Image.Image) -> Image.Image:
    pixels = np.asarray(image.convert("RGBA")).astype(np.int16)
    if (pixels[..., 3] < 255).any():
        return image.convert("RGBA")
    red, green, blue = pixels[..., 0], pixels[..., 1], pixels[..., 2]
    magenta = np.minimum(red, blue) - green
    alpha = np.clip(255 - (magenta - 40) * 4, 0, 255)
    keyed = pixels.copy()
    keyed[..., 3] = alpha
    return Image.fromarray(keyed.astype(np.uint8), "RGBA")


def trimmed(image: Image.Image) -> Image.Image:
    alpha = np.asarray(image)[..., 3]
    rows = np.flatnonzero((alpha > VISIBLE_ALPHA).any(axis=1))
    columns = np.flatnonzero((alpha > VISIBLE_ALPHA).any(axis=0))
    return image.crop((columns[0], rows[0], columns[-1] + 1, rows[-1] + 1))


def sprite(name: str) -> Image.Image:
    art = trimmed(with_transparency(Image.open(SOURCE / f"{name}.png")))
    height = round(art.height * SPRITE_WIDTH / art.width)
    return art.resize((SPRITE_WIDTH, height), Image.LANCZOS)


def main() -> None:
    TARGET.mkdir(parents=True, exist_ok=True)
    for name in NAMES:
        image = sprite(name)
        image.save(TARGET / f"{name}.png", optimize=True)
        print(f"{name}: {image.width}x{image.height}")


if __name__ == "__main__":
    main()
