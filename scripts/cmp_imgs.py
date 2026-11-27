import re

for name in ["teacher-signatures.pdf", "teacher-supervisor-signatures.pdf"]:
    y = open("storage/app/private/signatures/" + name, "rb").read()
    img = len(re.findall(rb'/Subtype\s*/Image\b', y))
    pages = len(re.findall(rb'/Type\s*/Page[^s]', y))
    print(f"{name}: pages={pages}, image_subtype_tokens={img}")
