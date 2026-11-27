#!/usr/bin/env python3
"""공개 화면이 실제로 쓰는 글자만 잘라 낸 글꼴을 글꼴 선언 파일 끝에 직접 넣는다(제목 Gowun Batang, 본문 Noto Sans KR).

왜: 글꼴 파일을 따로 받으면 화면을 처음 그린 뒤에야 도착해서 글자가 기본 글꼴로 먼저 그려졌다가 바뀐다
(2026-11-27 실측, 홈 제목 0.1~0.24초). 선언 파일 안에 넣은 글꼴은 받을 것이 없어 몇 ms 면 준비된다.
font-loader.tsx 가 이 글꼴이 준비될 때까지 화면 그리기를 잠깐 미뤄, 처음부터 웹 글꼴로 그려지게 한다.

실행: python3 scripts/build-core-fonts.py
- fonttools 가 필요하다(pip install fonttools). woff2 를 읽고 쓰는 brotli 모듈이 없으면 node 의 zlib 로 대신한다.
- 글자 목록은 scripts/core-font-chars.json(글꼴 → 굵기 → 글자). 선언 파일은 public/fonts/v1/fonts-3.css.
- 조각(unicode-range)마다 필요한 글자만 남긴 작은 글꼴을 만들어 "<글꼴 이름> Core" 라는 이름으로 선언 맨 뒤에 붙인다.
  화면은 이 이름을 먼저 찾고(globals.css --font-sans, --font-heading), 목록에 없는 글자는 원래 조각을 받아 쓴다.
- 여러 번 돌려도 표시(core-inline) 사이만 다시 쓴다. 내용이 바뀌면 선언 파일 이름의 번호와
  font-loader.tsx 의 FONT_CSS_REVISION 을 올린다(/fonts 는 브라우저에 오래 저장된다).
"""
import base64
import io
import json
import re
import subprocess
import sys
import types
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSS = ROOT / "public/fonts/v1/fonts-3.css"
CHARS = ROOT / "scripts/core-font-chars.json"
# 잘라 넣은 글꼴 이름에 붙이는 말. 이름을 따로 두어야 이 글꼴만 골라 준비할 수 있다(font-loader.tsx 가 " Core" 로 찾는다)
CORE_SUFFIX = " Core"
START, END = "/* core-inline:start */", "/* core-inline:end */"

try:
    import brotli  # noqa: F401
except ModuleNotFoundError:
    # brotli 모듈이 없을 때: node 에 들어 있는 brotli 로 대신한다
    def _node(code: str, data: bytes) -> bytes:
        return subprocess.run(
            ["node", "-e", code], input=data, capture_output=True, check=True
        ).stdout

    _READ = "const z=require('zlib'),c=[];process.stdin.on('data',d=>c.push(d)).on('end',()=>process.stdout.write("
    shim = types.ModuleType("brotli")
    shim.MODE_FONT = 2
    shim.decompress = lambda data: _node(
        _READ + "z.brotliDecompressSync(Buffer.concat(c))))", data
    )
    shim.compress = lambda data, **_: _node(
        _READ
        + "z.brotliCompressSync(Buffer.concat(c),{params:{[z.constants.BROTLI_PARAM_MODE]:z.constants.BROTLI_MODE_FONT,[z.constants.BROTLI_PARAM_QUALITY]:11}})))",
        data,
    )
    sys.modules["brotli"] = shim

from fontTools import subset  # noqa: E402
from fontTools.ttLib import TTFont  # noqa: E402


def read_faces(css: str) -> list[dict]:
    """선언에서 조각(글꼴·굵기·파일·글자 범위)을 읽는다. 잘라 넣은 글꼴(data:)은 뺀다"""
    faces = []
    for block in re.findall(r"@font-face\{([^}]*)\}", css):
        if "data:" in block:
            continue
        ranges = []
        for part in re.search(r"unicode-range:([^;]*);", block).group(1).split(","):
            low, _, high = part.strip()[2:].partition("-")
            ranges.append((int(low, 16), int(high or low, 16)))
        faces.append(
            {
                "family": re.search(r"font-family:'([^']*)'", block).group(1),
                "weight": re.search(r"font-weight:([^;]*);", block).group(1).strip(),
                "url": re.search(r"url\(([^)]*)\)", block).group(1),
                "ranges": ranges,
            }
        )
    return faces


def cut(url: str, codes: list[int]) -> bytes:
    """조각 파일에서 codes 글자만 남긴 woff2"""
    font = TTFont(ROOT / "public" / url.lstrip("/"))
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.notdef_outline = True
    options.name_IDs = []
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=codes)
    subsetter.subset(font)
    out = io.BytesIO()
    font.flavor = "woff2"
    font.save(out)
    return out.getvalue()


def main() -> None:
    css = CSS.read_text(encoding="utf-8")
    if START in css:
        css = css[: css.index(START)].rstrip() + "\n"
    chars = json.loads(CHARS.read_text(encoding="utf-8"))
    faces = read_faces(css)

    rules = []
    for family, by_weight in chars.items():
        if family == "note":
            continue
        total = 0
        for weight, text in by_weight.items():
            by_file: dict[str, list[int]] = {}
            # 띄어쓰기(U+20)는 늘 넣는다. 조각 대부분의 글자 범위에 들어 있어서, 빠지면 띄어쓰기 하나 때문에 조각을 여럿 받는다
            for code in sorted({ord(ch) for ch in text} | {0x20}):
                face = next(
                    (
                        f
                        for f in faces
                        if f["family"] == family
                        and f["weight"] == weight
                        and any(low <= code <= high for low, high in f["ranges"])
                    ),
                    None,
                )
                if face is None:
                    # 글꼴에 없는 글자(폭 없는 공백 등)는 건너뛴다. 브라우저가 다음 글꼴로 그린다
                    print(f"  건너뜀: U+{code:04X} ({family} {weight} 선언에 없음)")
                    continue
                by_file.setdefault(face["url"], []).append(code)
            for url, codes in sorted(by_file.items()):
                data = cut(url, codes)
                total += len(data)
                rules.append(
                    "@font-face{font-family:'%s';font-style:normal;font-weight:%s;font-display:swap;"
                    "src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s;}"
                    % (
                        family + CORE_SUFFIX,
                        weight,
                        base64.b64encode(data).decode("ascii"),
                        ",".join(f"U+{code:x}" for code in codes),
                    )
                )
        print(f"{family}: {total / 1024:.1f}KB")

    CSS.write_text(
        css
        + START
        + "\n/* 화면에 쓰는 글자만 잘라 넣은 글꼴. scripts/build-core-fonts.py 가 만든다. 손으로 고치지 않는다 */\n"
        + "\n".join(rules)
        + "\n"
        + END
        + "\n",
        encoding="utf-8",
    )
    print(f"넣은 선언 {len(rules)}개, 선언 파일 {CSS.stat().st_size / 1024:.0f}KB")


if __name__ == "__main__":
    main()
