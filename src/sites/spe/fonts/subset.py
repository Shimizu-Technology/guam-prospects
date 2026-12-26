"""Rebuilds the Zen Kaku Gothic New subsets from the characters this site uses.

Needs fonttools and brotli. Give it a folder with the original TTFs from
https://github.com/google/fonts/tree/main/ofl/zenkakugothicnew:

    python3 src/sites/spe/fonts/subset.py /path/to/ttfs
"""

import pathlib
import re
import subprocess
import sys

HERE = pathlib.Path(__file__).parent
SITE = HERE.parent
source = pathlib.Path(sys.argv[1])

used = set()
for path in [*SITE.rglob("*.ts"), *SITE.rglob("*.tsx")]:
    if path.name in ("find.ts", "readings.ts") or path.parent.name == "checks":
        continue
    text = path.read_text(encoding="utf-8")
    # Search words only show after a buyer types them, and comments never do.
    text = re.sub(r"/\*.*?\*/|^\s*//.*$", "", text, flags=re.S | re.M)
    if path.name == "goods.ts":
        text = re.sub(r"\b(?:words|maybe|attrs):\s*\"[^\"]*\"", "", text)
    used |= set(text)
japanese = {c for c in used if ord(c) >= 0x3000}
# All kana, so the search box and a typed name don't mix typefaces.
japanese |= {chr(c) for c in range(0x3041, 0x30FF)}
japanese |= set("、。・「」（）：！？～ー〒")
latin = {chr(c) for c in range(0x20, 0x7F)} | set("\u00a0©·–—‘’“”…→\u200b")


def subset(weight: str, chars: set, name: str) -> None:
    text = HERE / "chars.tmp"
    text.write_text("".join(sorted(chars)), encoding="utf-8")
    out = HERE / f"{name}.woff2"
    subprocess.run(
        [
            sys.executable, "-m", "fontTools.subset", str(source / f"ZenKakuGothicNew-{weight}.ttf"),
            f"--text-file={text}", f"--output-file={out}", "--flavor=woff2",
            "--layout-features=kern,liga,palt,vert,vrt2,vkrn,vpal,tnum",
        ],
        check=True,
    )
    text.unlink()
    print(out.name, len(chars), out.stat().st_size)


for weight, tag in [("Medium", "500"), ("Bold", "700")]:
    subset(weight, latin, f"zen-kaku-latin-{tag}")
    subset(weight, japanese, f"zen-kaku-ja-{tag}")
subset("Black", set("空から、海。"), "zen-kaku-headline-900")
