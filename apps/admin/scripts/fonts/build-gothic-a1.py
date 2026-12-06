"""백오피스 한글 글꼴 Gothic A1(HanYang I&C, SIL OFL 1.1) 줄이기.

원본 TTF는 저장소에 두지 않습니다. 아래 주소에서 받아 인자로 넘기면, 한글 완성형(KS X 1001 2350자) + 소스에 쓰인 비ASCII 글자만 남긴
woff2를 src/_app/styles/fonts/에 만듭니다(영문·숫자는 DM Sans가 맡으므로 ASCII는 뺌). OFL 예약 이름 규칙에 따라 이름표는 "Avocado Admin Gothic"으로 바꿉니다.

    https://raw.githubusercontent.com/google/fonts/main/ofl/gothica1/GothicA1-Regular.ttf
    https://raw.githubusercontent.com/google/fonts/main/ofl/gothica1/GothicA1-Bold.ttf

    pip install fonttools brotli
    python3 apps/admin/scripts/fonts/build-gothic-a1.py GothicA1-Regular.ttf GothicA1-Bold.ttf   (저장소 루트에서)
"""

import pathlib
import sys

from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parents[4]
OUT = ROOT / "apps/admin/src/_app/styles/fonts"
FAMILY = "Avocado Admin Gothic"
WEIGHTS = {"regular": 400, "bold": 700}

chars = set()
for hi in range(0xA1, 0xFE):
    for lo in range(0xA1, 0xFF):
        try:
            ch = bytes([hi, lo]).decode("euc_kr")
        except UnicodeDecodeError:
            continue
        if not (0x4E00 <= ord(ch) <= 0x9FFF or 0xF900 <= ord(ch) <= 0xFAFF):  # 한자는 소스에 쓰인 것만
            chars.add(ch)
for root in ("apps/admin/src", "packages/domain/src", "packages/ui/src"):
    for path in (ROOT / root).rglob("*"):
        if path.suffix in {".ts", ".tsx", ".json", ".css"}:
            chars.update(path.read_text(encoding="utf-8").replace("\n", ""))
text = "".join(sorted(c for c in chars if ord(c) > 0x7E))

for src in sys.argv[1:]:
    style = "bold" if "bold" in src.lower() else "regular"
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.notdef_outline = True
    font = subset.load_font(src, opts)
    sub = subset.Subsetter(opts)
    sub.populate(text=text)
    sub.subset(font)
    for record in font["name"].names:
        if record.nameID in (1, 4, 16, 21):
            record.string = FAMILY
        elif record.nameID == 6:
            record.string = f"{FAMILY.replace(' ', '')}-{style.title()}"
        elif record.nameID == 3:
            record.string = f"{FAMILY} {style} subset"
    out = OUT / f"gothic-a1-{WEIGHTS[style]}.woff2"
    subset.save_font(font, str(out), opts)
    print(f"{out.relative_to(ROOT)}: {len(text)}자, {out.stat().st_size / 1024:.0f}KB")
