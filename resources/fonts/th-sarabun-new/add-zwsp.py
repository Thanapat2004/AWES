#!/usr/bin/env python3
"""
TH Sarabun New (SIPA, GPL-2) has no glyph for U+200B ZERO WIDTH SPACE. mPDF inserts U+200B between Thai words to
find line-break points, so without it every word boundary prints as a box. This adds an empty, zero-width glyph
`uni200B` and maps U+200B to it (the font's own U+200C glyph is drawn as a thin bar, so it cannot be reused).
Safe to run again. Needs fontTools:  pip install fonttools

    python3 resources/fonts/th-sarabun-new/add-zwsp.py resources/fonts/th-sarabun-new/*.ttf
"""
import sys

from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph

NAME = 'uni200B'

for path in sys.argv[1:]:
    font = TTFont(path)
    if NAME not in font.getGlyphOrder():
        font.setGlyphOrder(font.getGlyphOrder() + [NAME])
        font['glyf'][NAME] = Glyph()
        font['hmtx'][NAME] = (0, 0)
        font['maxp'].numGlyphs = len(font.getGlyphOrder())
    for table in font['cmap'].tables:
        if table.isUnicode():
            table.cmap[0x200B] = NAME
    font.save(path)
    print('U+200B → empty glyph:', path)
