# Color check from Leonxlnx/cook references/target-and-bar.md.
# The skill's sample resizes to 256x144 for a 16:9 frame.
# These stills are 3:4, so the resize is 192x256. The 4x4 grid is unchanged.
# usage: python3 scripts/color_check.py reference.png render.png

import sys

import numpy as np
from PIL import Image


def cells(path, grid=4):
    img = Image.open(path).convert("RGB").resize((192, 256)).convert("HSV")
    hsv = np.asarray(img).astype(float) / 255.0
    h, w = hsv.shape[:2]
    out = []
    for y in range(grid):
        for x in range(grid):
            c = hsv[y * h // grid : (y + 1) * h // grid, x * w // grid : (x + 1) * w // grid]
            out.append((c[..., 1].mean(), c[..., 2].mean()))
    return np.array(out)


reference, render = sys.argv[1], sys.argv[2]
delta = cells(render) - cells(reference)
for name, col in (("saturation", 0), ("brightness", 1)):
    worst = delta[np.abs(delta[:, col]).argmax(), col]
    print(f"{name}: mean delta {delta[:, col].mean():+.3f}, worst cell {worst:+.3f}")
