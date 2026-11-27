import zlib, re

y = open("storage/app/private/signatures/teacher-supervisor-signatures.pdf","rb").read()

pattern = re.compile(rb'stream\r?\n(.*?)\r?\nendstream', re.S)
decoded = []
for m in pattern.finditer(y):
    data = m.group(1)
    try:
        d = zlib.decompress(data)
        decoded.append(d)
    except Exception:
        pass

print("successfully decompressed:", len(decoded))

all_text = b"".join(decoded)
for kw in ["น.ส.มนฤทัย".encode(), "นายสมพล".encode(), "นางกัญญารัตน์".encode(), "นายไกร".encode(), "โรงเรียน".encode(), "ลายเซ็น".encode(), "supervisor".encode(), "ครู".encode(), "ผู้บริหาร".encode()]:
    print(kw.decode("latin-1"), "->", kw in all_text)
