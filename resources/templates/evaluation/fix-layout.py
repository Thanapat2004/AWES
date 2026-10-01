#!/usr/bin/env python3
"""
Prepare an evaluation Word template so the exported file matches the official PDF page by page.

    python3 resources/templates/evaluation/fix-layout.py <original.docx> <output.docx> <page-start>...

1. Thai digits: every Arabic digit in the template's own text becomes ๐–๙ (placeholders ${...} are kept as they are),
   so numbers look the same on computers without the TH SarabunIT๙ font.
2. Fixed pages: each paragraph whose text starts with one of the <page-start> strings gets "page break before",
   and the blank filler paragraphs that used to push it onto the next page are removed. A longer value can then
   no longer move later pages.

The kso3-2568 template was made with (original kept in docs/samples/kso3-2568-original.docx):

    python3 resources/templates/evaluation/fix-layout.py docs/samples/kso3-2568-original.docx \
        resources/templates/evaluation/kso3-2568.docx \
        "- ๒ -" "- 3 -" "แบบประเมินองค์ประกอบที่ ๑" "- ๓ -" "- ๔ -" "แบบประเมินองค์ประกอบที่ 2" "แบบประเมินองค์ประกอบที่ 3"

("- ๒ -" appears twice: page 2 of ส่วนที่ 1–4 and page 2 of องค์ประกอบที่ 1.) Match strings are compared before the
digit conversion, exactly as they are in the original file.
"""
import re
import shutil
import sys
import tempfile
import zipfile

THAI = str.maketrans('0123456789', '๐๑๒๓๔๕๖๗๘๙')
PARAGRAPH = re.compile(r'<w:p[ >].*?</w:p>', re.S)
TEXT = re.compile(r'(<w:t(?: [^>]*)?>)([^<]*)(</w:t>)')


def text_of(paragraph: str) -> str:
    return ''.join(m.group(2) for m in TEXT.finditer(paragraph))


def is_filler(paragraph: str) -> bool:
    """An empty paragraph with nothing anchored to it."""
    return text_of(paragraph).strip() == '' and not re.search(r'<w:(drawing|pict|sectPr|object)\b|<mc:AlternateContent', paragraph)


def thai_digits(xml: str) -> str:
    def convert(m: re.Match) -> str:
        parts = re.split(r'(\$\{[^}]*\})', m.group(2))
        return m.group(1) + ''.join(p if p.startswith('${') else p.translate(THAI) for p in parts) + m.group(3)

    return TEXT.sub(convert, xml)


def top_level_paragraphs(body: str):
    """(start, end) of paragraphs that are direct children of <w:body> (not inside tables / text boxes)."""
    spans, depth, start = [], 0, 0
    for m in re.finditer(r'<(/?)w:(p|tbl|txbxContent)\b[^>]*?(/?)>', body):
        closing, tag, empty = m.groups()
        if empty:
            continue
        if not closing:
            if depth == 0:
                start = m.start()
            depth += 1
        else:
            depth -= 1
            if depth == 0 and tag == 'p':
                spans.append((start, m.end()))
    return spans


def fix(xml: str, page_starts: list[str]) -> tuple[str, int, int]:
    head, body = xml[: xml.index('<w:body>')], xml[xml.index('<w:body>'):]
    spans = top_level_paragraphs(body)
    starts = [i for i, (a, b) in enumerate(spans) if any(text_of(body[a:b]).strip().startswith(s) for s in page_starts)]
    remove = set()
    for i in starts:
        j = i - 1
        while j >= 0 and is_filler(body[spans[j][0]:spans[j][1]]) and spans[j][1] == spans[j + 1][0]:
            remove.add(j)
            j -= 1

    out, cursor = [], 0
    for i, (a, b) in enumerate(spans):
        out.append(body[cursor:a])
        paragraph = body[a:b]
        if i in starts and '<w:pageBreakBefore' not in paragraph:
            if '<w:pPr>' in paragraph:
                paragraph = paragraph.replace('<w:pPr>', '<w:pPr><w:pageBreakBefore/>', 1)
            else:
                paragraph = re.sub(r'(<w:p[^>]*>)', r'\1<w:pPr><w:pageBreakBefore/></w:pPr>', paragraph, count=1)
        if i not in remove:
            out.append(paragraph)
        cursor = b
    out.append(body[cursor:])

    return thai_digits(head + ''.join(out)), len(starts), len(remove)


def main() -> None:
    source, target, *page_starts = sys.argv[1:]
    with tempfile.NamedTemporaryFile(suffix='.docx', delete=False) as tmp:
        with zipfile.ZipFile(source) as zin, zipfile.ZipFile(tmp.name, 'w', zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                data = zin.read(item.filename)
                if item.filename == 'word/document.xml':
                    xml, pages, removed = fix(data.decode('utf-8'), page_starts)
                    data = xml.encode('utf-8')
                    print(f'page breaks: {pages} · filler paragraphs removed: {removed}')
                elif re.match(r'word/(header|footer)\d*\.xml$', item.filename):
                    data = thai_digits(data.decode('utf-8')).encode('utf-8')
                zout.writestr(item, data)
    shutil.move(tmp.name, target)


if __name__ == '__main__':
    main()
