import zlib, re

y = open("storage/app/private/signatures/teacher-supervisor-signatures.pdf","rb").read()
y2 = open("storage/app/private/signatures/teacher-signatures.pdf","rb").read()

def images(y):
    # extract all image XObject streams (FlateDecode containing PNG-ish data)
    out = []
    for m in re.finditer(rb'stream\r?\n(.*?)\r?\nendstream', y, re.S):
        data = m.group(1)
        try:
            d = zlib.decompress(data)
            if b'\x89PNG' in d[:8] or b'PNG' in d[:4]:
                out.append(d)
        except Exception:
            pass
    return out

for name, f in [("teacher-signatures.pdf", y2), ("teacher-supervisor-signatures.pdf", y)]:
    imgs = images(f)
    print(f"{name}: decompressed_image_like_streams={len(imgs)}")
    for i, im in enumerate(imgs[:3]):
        print(f"   sample {i}: len={len(im)} first_bytes={im[:8]}")
