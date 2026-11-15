#!/usr/bin/env python3
"""Compare PNG pairs with no tolerance. Usage: python compare-font-pixels.py before.png after.png diff.png"""

import sys
from PIL import Image, ImageChops

before, after = (Image.open(p).convert("RGB") for p in sys.argv[1:3])
assert before.size == after.size, "Image dimensions changed"
diff = ImageChops.difference(before, after)
diff.save(sys.argv[3])
count = sum(p != (0, 0, 0) for p in diff.get_flattened_data())
print(f"{count} changed pixels; bounding box: {diff.getbbox()}")
sys.exit(bool(count))
