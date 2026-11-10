"""Turn the full-size story card paintings into web-sized JPEGs.

Reads docs/art-source/cards/day-NN.png and writes 960px-wide JPEGs to
assets/images/cards/day-NN.jpg. Paintings that are missing are skipped
and listed.

Run from the repository root:  python3 tools/prepare_cards.py
"""
from pathlib import Path

from PIL import Image

SOURCE = Path("docs/art-source/cards")
TARGET = Path("assets/images/cards")
CARD_WIDTH = 960
JPEG_QUALITY = 84
DAYS = range(1, 26)


def main() -> None:
    TARGET.mkdir(parents=True, exist_ok=True)
    missing = []
    for day in DAYS:
        source = SOURCE / f"day-{day:02d}.png"
        if not source.exists():
            missing.append(day)
            continue
        art = Image.open(source).convert("RGB")
        height = round(art.height * CARD_WIDTH / art.width)
        art.resize((CARD_WIDTH, height), Image.LANCZOS).save(
            TARGET / f"day-{day:02d}.jpg", quality=JPEG_QUALITY, optimize=True, progressive=True
        )
    print(f"prepared {len(DAYS) - len(missing)} of {len(DAYS)}; missing days: {missing or 'none'}")


if __name__ == "__main__":
    main()
