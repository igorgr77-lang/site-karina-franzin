"""Extrai os contornos da Barlow Condensed para wordmark-paths.json.

Uso: python -I scripts/marca/text-to-path.py scripts/marca/fonts scripts/marca/wordmark-paths.json
"""
import json
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont


def glyph_run(font_path, text):
    font = TTFont(font_path)
    glyph_set = font.getGlyphSet()
    cmap = font.getBestCmap()
    hmtx = font["hmtx"]
    glyphs = []
    for ch in text:
        name = cmap[ord(ch)]
        pen = SVGPathPen(glyph_set)
        glyph_set[name].draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))
        glyphs.append({"ch": ch, "d": pen.getCommands(), "adv": hmtx[name][0]})
    return {"upm": font["head"].unitsPerEm, "cap": font["OS/2"].sCapHeight, "glyphs": glyphs}


def main(fonts_dir, out_path):
    data = {
        "nome": glyph_run(f"{fonts_dir}/BarlowCondensed-ExtraBoldItalic.ttf", "KARINA FRANZIN"),
        "descritor": glyph_run(f"{fonts_dir}/BarlowCondensed-SemiBold.ttf", "ASSESSORIA DE CORRIDA"),
        "seloNome": glyph_run(f"{fonts_dir}/BarlowCondensed-Bold.ttf", "KARINA FRANZIN"),
    }
    with open(out_path, "w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=1)
    print(f"ok: {out_path}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
