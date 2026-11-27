import zlib, re

y = open("storage/app/private/signatures/teacher-supervisor-signatures.pdf","rb").read()

# Find all XObject objects with /Subtype /Image via regex on the uncompressed PDF
# mPDF may embed objects in compressed streams; handle both.
# Strategy: find all /Subtype /Image tokens and look at nearby object data
# Count images and check their dimensions via /Width and /Height
count = 0
img_count = 0
for m in re.finditer(rb'/Subtype\s*/Image\b', y):
    img_count += 1
    # look for /Width and /Height in following ~200 chars
    seg = y[m.start():m.start()+400]
    w = re.search(rb'/Width\s+(\d+)', seg)
    h = re.search(rb'/Height\s+(\d+)', seg)
    if w and h:
        count += 1
        print(f"image @ {m.start()}: Width={w.group(1).decode()} Height={h.group(1).decode()}")

print("total Subtype /Image:", img_count)
print("images with dims:", count)
