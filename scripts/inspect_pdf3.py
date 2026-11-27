import zlib, re

y = open("storage/app/private/signatures/teacher-supervisor-signatures.pdf","rb").read()

pattern = re.compile(rb'stream\r?\n(.*?)\r?\nendstream', re.S)
count = 0
for m in pattern.finditer(y):
    data = m.group(1)
    try:
        d = zlib.decompress(data)
        count += 1
        # find text in this stream
        if b'Tj' in d or b'TJ' in d or b'Tf' in d:
            print("=== decompressed stream %d (%d bytes) ===" % (count, len(d)))
            # print ascii-printable parts
            printable = re.sub(rb'[^\x20-\x7e]', b' ', d)
            print(printable[:500])
            break
    except Exception:
        pass
else:
    print("no decompressed stream with Tj/TJ/Tf found")
