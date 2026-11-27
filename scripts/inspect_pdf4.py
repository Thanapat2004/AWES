import zlib, re

y = open("storage/app/private/signatures/teacher-supervisor-signatures.pdf","rb").read()

# Count occurrences of each image name pattern: /Name << /Subtype /Image
# Look for /Im1 << /Subtype /Image etc.
names = re.findall(rb'(/Im\d+)\s*<<', y)
print("image refs (name):", len(names), names[:10])

# Also count /Subtype /Image occurrences (may be compressed)
img = re.findall(rb'/Subtype\s*/Image\b', y)
print("Subtype /Image tokens:", len(img))

# Check for image file data (PNG signature at end of streams)
png_sigs = y.count(b'\x89PNG')
print("PNG signatures:", png_sigs)

# Count distinct XObject names
xobj = re.findall(rb'/(\w+)\s*<<\s*/Type\s*/XObject', y)
print("XObject names:", xobj[:20])
