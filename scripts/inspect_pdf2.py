import zlib, re

y = open("storage/app/private/signatures/teacher-supervisor-signatures.pdf","rb").read()

# Count /Subtype /Image (image XObjects) and /Type /XObject
xobj = re.findall(rb'/XObject\s*<<', y)
img_subtype = re.findall(rb'/Subtype\s*/Image\b', y)
print("XObject dict refs:", len(xobj))
print("Subtype /Image:", len(img_subtype))
print("Type /Page:", len(re.findall(rb'/Type\s*/Page[^s]', y)))

# Try to list image names
names = re.findall(rb'/(\w+)\s*<<\s*/Subtype\s*/Image', y)
print("image objects (name):", len(names), names[:10])
