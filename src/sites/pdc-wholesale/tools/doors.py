#!/usr/bin/env python3
"""
Cuts the three yellow doors out of PDC's own photo, so the opening's doors can go up and down.

From banana-ripening-chambers.jpg, and their own photos of the cold storage and the dry aisles, it writes:
  doors-shut.png            the photo with all three doors down (B1 is up in the original)
  door-1.png ... door-3.png each door by itself, with its own number and signs
  room-1.png ... room-3.png what shows when that door is up. 1 is the real room behind B1, straight from the photo.
  doors-front.png           the posts and the bench that stand in front of the doors

Everything is their own pixels; nothing is generated and nothing on the doors is changed. All coordinates are pixels of the original photo.
The places are repeated in ../bays.ts, for the page.

Needs opencv-python-headless and numpy:
  python doors.py <folder with the originals> <folder to write to>
"""
import sys
from pathlib import Path

import cv2
import numpy as np

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)

CROP = (0, 440, 1365, 1860)  # left, top, right, bottom of doors-shut.png
TRAVEL = 269  # how far B1 has gone up in the photo
# Door outlines as they hang when shut: top left, top right, bottom right, bottom left
DOORS = [
    [(202.6, 980.4), (550, 980.4), (550.4, 1250.6), (203.4, 1250.6)],
    [(594, 981.3), (933.6, 983.6), (933, 1251.6), (594, 1251.6)],
    [(978, 985.6), (1315.6, 986.7), (1314, 1253), (979, 1253)],
]
BOX = [(200, 978, 553, 1256), (592, 979, 936, 1257), (976, 983, 1318, 1259)]  # what each room picture covers
ROOM_SCALE, DOOR_SCALE = 2.6, 1.6

read = lambda name: cv2.imread(str(SRC / name)).astype(np.float32)
photo = read("banana-ripening-chambers.jpg")
H, W = photo.shape[:2]
rng = np.random.default_rng(7)


def region(shape, points, soft=0.7):
    """A polygon as an antialiased mask."""
    big = np.zeros((shape[0] * 4, shape[1] * 4), np.uint8)
    cv2.fillPoly(big, [np.round(np.array(points) * 4).astype(np.int32)], 255)
    mask = cv2.resize(big, (shape[1], shape[0]), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return cv2.GaussianBlur(mask, (0, 0), soft) if soft else mask


def blend(under, over, mask):
    return under * (1 - mask[..., None]) + over * mask[..., None]


def shifted(img, dy):
    return cv2.warpAffine(img, np.float32([[1, 0, 0], [0, 1, dy]]), (img.shape[1], img.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


# ---- All three doors down ----
shut = photo.copy()
# What's over B1 once its door is down: the same stretch of wall, tracks and roof from over B2.
sx0, sx1, sy0, sy1 = 590, 929, 717, 983
dx0, dx1, dy0, dy1 = 203, 547, 706, 983
over = cv2.resize(photo[sy0:sy1, sx0:sx1], (dx1 - dx0, dy1 - dy0), interpolation=cv2.INTER_CUBIC)
plate = photo.copy()
plate[dy0:dy1, dx0:dx1] = over
shut = blend(shut, plate, region((H, W), [(dx0, dy0 + 3), (dx1, dy0 + 3), (dx1, dy1), (dx0, dy1)], 0.9))

# The first door, brought down, and toned to the other two, which hang in a little less light.
raised = shifted(photo, TRAVEL)
tone = photo[1000:1040, 640:900].mean((0, 1)) / raised[1000:1040, 260:500].mean((0, 1))
raised *= 1 + (tone.mean() - 1) * 0.8
# The gap under it, and its shade on the floor
gap = np.zeros((H, W), np.float32)
gap[1249:1256, 204:549] = 1
gap = cv2.GaussianBlur(gap, (0, 0), 1.4)
shut *= 1 - 0.86 * gap[..., None]
shut = blend(shut, raised, region((H, W), DOORS[0]))


save = lambda name, img: cv2.imwrite(str(OUT / name), np.clip(img, 0, 255).astype(np.uint8))
l, t, r, b = CROP
save("doors-shut.png", shut[t:b, l:r])

# ---- Each door by itself ----
whole = shut.copy()  # where a post or the bench hides a door's edge, the panel above it is the same
for x0, x1, y0, y1 in [(590, 600, 1192, 1254), (976, 996, 1193, 1256), (1303, 1318, 1226, 1256), (536, 552, 1190, 1254)]:
    whole[y0:y1, x0:x1] = shut[y0 - 68 : y1 - 68, x0:x1]
for i, quad in enumerate(DOORS):
    x0, y0, x1, y1 = BOX[i]
    s = DOOR_SCALE
    size = (round((x1 - x0) * s), round((y1 - y0) * s))
    big = cv2.resize(whole[y0:y1, x0:x1], size, interpolation=cv2.INTER_LANCZOS4)
    alpha = region((size[1], size[0]), [((x - x0) * s, (y - y0) * s) for x, y in quad], 0.6)
    save(f"door-{i + 1}.png", np.dstack([big, alpha * 255]))

# ---- What's behind them ----
def grain(img, amount):
    n = rng.standard_normal(img.shape[:2]).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), 0.8)
    return img + (n / n.std())[..., None] * amount


def room(box, source=None, crop=None, light=1.0):
    x0, y0, x1, y1 = box
    s = ROOM_SCALE
    w, h = round((x1 - x0) * s), round((y1 - y0) * s)
    if source is None:
        img = cv2.resize(photo[y0:y1, x0:x1], (w, h), interpolation=cv2.INTER_LANCZOS4)
        img = grain(cv2.bilateralFilter(img, 9, 22, 3) * 1.2, 1.4)
    else:
        a, b_, c, d = crop
        img = cv2.resize(read(source)[b_:d, a:c], (w, h), interpolation=cv2.INTER_AREA) * light
        # Depth: the jambs and the lintel throw their shade in, and it's darkest by the edges.
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        u, v = xx / w, yy / h
        edge = lambda d_, reach: np.clip(d_ / reach, 0, 1) ** 0.7
        shade = (0.38 + 0.62 * edge(u, 0.17)) * (0.38 + 0.62 * edge(1 - u, 0.17)) * (0.35 + 0.65 * edge(v, 0.24)) * (0.62 + 0.38 * edge(1 - v, 0.1))
        img *= shade[..., None]
        img = grain(img, 1.6)
        # The rubber seal round the way in, as it is on B1
        seal = np.zeros((h, w), np.float32)
        seal[:, : round(9 * s)] = 1
        seal[:, w - round(9 * s) :] = 1
        seal[: round(9.5 * s)] = 1
        seal = cv2.GaussianBlur(seal, (0, 0), 1.1)
        rubber = np.zeros_like(img) + np.float32([27, 25, 19])
        for x, tone_ in [(round(4.4 * s), 62), (w - round(4.4 * s), 58)]:
            cv2.line(rubber, (x, 0), (x, h), (tone_, tone_, tone_ - 8), round(1.4 * s))
        rubber = grain(cv2.GaussianBlur(rubber, (0, 0), 1.5), 1.6)
        img = blend(img, rubber, seal)
    # It meets the floor outside without an edge.
    alpha = np.ones((h, w), np.float32)
    fade = round(4 * s)
    alpha[h - fade :] = np.linspace(1, 0, fade)[:, None]
    m = round(1.2 * s)
    alpha[:, :m] *= np.linspace(0, 1, m)[None]
    alpha[:, w - m :] *= np.linspace(1, 0, m)[None]
    return np.dstack([img, alpha * 255])


save("room-1.png", room(BOX[0]))
save("room-2.png", room(BOX[1], "cold-storage-eggs.jpg", (40, 330, 1322, 1365), 1.14))
save("room-3.png", room(BOX[2], "warehouse-racking-vertical.jpg", (0, 1030, 861, 1730), 1.0))

# ---- In front of the doors ----
fx0, fy0, fx1, fy1 = 183, 1188, 1321, 1264
posts = [
    [(539, 1194.4), (598.3, 1194.4), (598.3, 1255.6), (591.4, 1255.6), (591.4, 1200), (546, 1200), (546, 1255), (539, 1255)],
    [(937, 1196), (993.4, 1196.4), (993.4, 1257.8), (986.4, 1257.8), (986.4, 1202), (944.4, 1202), (944.4, 1257.6), (937, 1257.6)],
    [(187, 1209), (209, 1209), (209, 1257), (187, 1257)],
    [(1305.4, 1229), (1314.6, 1229), (1314.6, 1261.6), (1305.4, 1261.6)],
]
mask = np.zeros((H, W), np.float32)
for p in posts:
    mask = np.maximum(mask, region((H, W), p, 0.5))
save("doors-front.png", np.dstack([photo, mask * 255])[fy0:fy1, fx0:fx1])
