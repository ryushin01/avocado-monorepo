"""홍보 사이트 한글 글꼴(나눔스퀘어라운드, 네이버 나눔글꼴, SIL OFL) 줄이기.

원본 scripts/fonts/NanumSquareRound.woff(눈누 웹폰트 파일)에서 한글 완성형(KS X 1001 2350자) + 소스에 쓰인 비ASCII 글자만 남겨
src/_app/styles/fonts/nanum-square-round.woff2를 만듭니다. 영문·숫자는 Quicksand가 맡으므로 ASCII는 뺍니다.
이름표는 예약 이름 규칙에 따라 "Avocado Round"로 바꿉니다.

    pip install fonttools brotli
    python3 apps/web/scripts/build-font.py        (저장소 루트에서)
"""

import pathlib

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parents[3]
SRC = ROOT / "apps/web/scripts/fonts/NanumSquareRound.woff"
OUT = ROOT / "apps/web/src/_app/styles/fonts/nanum-square-round.woff2"
FAMILY = "Avocado Round"

chars = set()
# KS X 1001 완성형: EUC-KR 두 바이트(한글 음절·기호)
for hi in range(0xA1, 0xFE):
    for lo in range(0xA1, 0xFF):
        try:
            ch = bytes([hi, lo]).decode("euc_kr")
            if not (0x4E00 <= ord(ch) <= 0x9FFF or 0xF900 <= ord(ch) <= 0xFAFF):  # 한자는 소스에 쓰인 것만
                chars.add(ch)
        except UnicodeDecodeError:
            pass
for root in ("apps/web/src", "packages/domain/src"):
    for path in (ROOT / root).rglob("*"):
        if path.suffix in {".ts", ".tsx", ".json", ".css", ".md"}:
            chars.update(path.read_text(encoding="utf-8").replace("\n", ""))
text = "".join(sorted(c for c in chars if ord(c) > 0x7E))

opts = subset.Options()
opts.flavor = "woff2"
opts.layout_features = ["*"]
opts.notdef_outline = True
font = subset.load_font(str(SRC), opts)
sub = subset.Subsetter(opts)
sub.populate(text=text)
sub.subset(font)
for record in font["name"].names:
    if record.nameID in (1, 4, 16, 21):
        record.string = FAMILY
    elif record.nameID == 6:
        record.string = FAMILY.replace(" ", "") + "-Regular"
    elif record.nameID == 3:
        record.string = FAMILY + " subset"
subset.save_font(font, str(OUT), opts)
print(f"{OUT.relative_to(ROOT)}: {len(text)}자, {OUT.stat().st_size / 1024:.0f}KB")
