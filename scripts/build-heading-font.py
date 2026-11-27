#!/usr/bin/env python3
"""제목 글꼴(Gowun Batang)에서 공개 화면이 실제로 쓰는 글자만 잘라, 글꼴 선언 파일 끝에 직접 넣는다.

왜: 글꼴 파일을 따로 받으면 화면을 처음 그린 뒤에야 도착해서 제목이 기본 글꼴로 먼저 그려졌다가 바뀐다
(2026-11-27 실측, 홈 제목 0.1~0.24초). 선언 파일 안에 넣은 글꼴은 받을 것이 없어 몇 ms 면 준비된다.
font-loader.tsx 가 이 글꼴이 준비될 때까지 화면 그리기를 잠깐 미뤄, 처음부터 제목 글꼴로 그려지게 한다.

실행: python3 scripts/build-heading-font.py
- fonttools 가 필요하다(pip install fonttools). woff2 를 읽고 쓰는 brotli 모듈이 없으면 node 의 zlib 로 대신한다.
- 글자 목록은 scripts/heading-font-chars.json. 선언 파일은 public/fonts/v1/fonts-2.css.
- 조각(unicode-range)마다 필요한 글자만 남긴 작은 글꼴을 만들어 "Gowun Batang Core" 라는 이름으로 선언 맨 뒤에 붙인다.
  화면은 이 이름을 먼저 찾고(globals.css --font-heading), 목록에 없는 글자는 원래 조각("Gowun Batang")을 받아 쓴다.
- 여러 번 돌려도 표시(heading-inline) 사이만 다시 쓴다. 내용이 바뀌면 선언 파일 이름의 번호와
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
CSS = ROOT / "public/fonts/v1/fonts-2.css"
CHARS = ROOT / "scripts/heading-font-chars.json"
FAMILY = "Gowun Batang"
# 잘라 넣은 글꼴의 이름. globals.css 의 --font-heading 맨 앞에 둔다. 이름을 따로 두어야 이 글꼴만 골라 준비할 수 있다(font-loader.tsx)
INLINE_FAMILY = "Gowun Batang Core"
START, END = "/* heading-inline:start */", "/* heading-inline:end */"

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


def main() -> None:
    css = CSS.read_text(encoding="utf-8")
    if START in css:
        css = css[: css.index(START)].rstrip() + "\n"
    chars_by_weight = {
        weight: text
        for weight, text in json.loads(CHARS.read_text(encoding="utf-8")).items()
        if weight != "note"
    }

    # 선언에서 조각(굵기·파일·글자 범위)을 읽는다
    faces = []
    for block in re.findall(r"@font-face\{([^}]*)\}", css):
        if FAMILY not in block or "data:" in block:
            continue
        ranges = []
        for part in re.search(r"unicode-range:([^;]*);", block).group(1).split(","):
            low, _, high = part.strip()[2:].partition("-")
            ranges.append((int(low, 16), int(high or low, 16)))
        faces.append(
            {
                "weight": re.search(r"font-weight:([^;]*);", block).group(1).strip(),
                "url": re.search(r"url\(([^)]*)\)", block).group(1),
                "ranges": ranges,
            }
        )

    rules, total = [], 0
    for weight, text in chars_by_weight.items():
        by_file: dict[str, list[int]] = {}
        for code in sorted({ord(ch) for ch in text}):
            face = next(
                (
                    f
                    for f in faces
                    if f["weight"] == weight
                    and any(low <= code <= high for low, high in f["ranges"])
                ),
                None,
            )
            if face is None:
                sys.exit(f"선언에 없는 글자: U+{code:04X} ({chr(code)}) 굵기 {weight}")
            by_file.setdefault(face["url"], []).append(code)
        for url, codes in sorted(by_file.items()):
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
            data = out.getvalue()
            total += len(data)
            rules.append(
                "@font-face{font-family:'%s';font-style:normal;font-weight:%s;font-display:swap;"
                "src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s;}"
                % (
                    INLINE_FAMILY,
                    weight,
                    base64.b64encode(data).decode("ascii"),
                    ",".join(f"U+{code:x}" for code in codes),
                )
            )

    CSS.write_text(
        css
        + START
        + "\n/* 제목 글자만 잘라 넣은 글꼴. scripts/build-heading-font.py 가 만든다. 손으로 고치지 않는다 */\n"
        + "\n".join(rules)
        + "\n"
        + END
        + "\n",
        encoding="utf-8",
    )
    print(f"넣은 선언 {len(rules)}개, 글꼴 {total / 1024:.1f}KB(선언 파일에는 base64 로 {total * 4 / 3 / 1024:.1f}KB)")


if __name__ == "__main__":
    main()
