"""
Sets photos of real food into the drawn steel: light and color matched, a shadow under every piece,
and a hint of the food's color in the metal. See README.md.
Usage: python set.py <folder of cutouts> <folder of drawings>
"""
import json, math, random, sys
from pathlib import Path
import cv2
import numpy as np

CUTS, DRAWN = Path(sys.argv[1]), Path(sys.argv[2])
TRAYS = json.loads((Path(__file__).parent / "../tray.json").read_text())
FINE = 2  # drawn at twice the size, then halved
_cuts = {}


def cut(name):
    if name not in _cuts:
        _cuts[name] = cv2.imread(str(CUTS / f"{name}.png"), -1)[..., [2, 1, 0, 3]].astype(np.float32) / 255
    return _cuts[name]


def grade(rgb, wb=(1, 1, 1), exp=1.0, sat=1.0):
    """White balance, brightness and color strength, in linear light, with a soft shoulder."""
    x = np.clip(rgb, 0, 1) ** 2.2 * np.array(wb, np.float32) * exp
    grey = (x * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True)
    x = np.clip(grey + (x - grey) * sat, 0, None)
    x = np.where(x > 0.7, 0.7 + 0.3 * (1 - np.exp(-(x - 0.7) / 0.3)), x)
    return np.clip(x ** (1 / 2.2), 0, 1)


def moved(a, dx, dy, blur):
    """A blurred, shifted copy of a shape, worked out at a quarter of the size."""
    h, w = a.shape
    q = cv2.resize(a, (w // 4, h // 4), interpolation=cv2.INTER_AREA)
    q = cv2.GaussianBlur(q, (0, 0), max(0.4, blur / 4))
    q = cv2.warpAffine(q, np.array([[1, 0, dx / 4], [0, 1, dy / 4]], np.float32), (w // 4, h // 4))
    return cv2.resize(q, (w, h), interpolation=cv2.INTER_LINEAR)


def steel(tray, well, density, margin):
    """The empty compartment, cut from the drawn tray, in linear light."""
    layout = TRAYS[tray]
    w = layout["wells"][well]
    art = cv2.imread(str(DRAWN / f"{tray}-tray.png"), -1).astype(np.float32)
    art = art[..., :3] * (art[..., 3:] / 255) + np.array([75, 59, 36], np.float32) * (1 - art[..., 3:] / 255)  # on the counter's color
    k, d = art.shape[1] / layout["width"], density * FINE
    size = (round((w["w"] + 2 * margin) * d), round((w["h"] + 2 * margin) * d))
    at = np.array([[k / d, 0, (w["x"] - margin) * k], [0, k / d, (w["y"] - margin) * k]], np.float32)
    back = cv2.warpAffine(art, at, size, flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    return w, d, size, (back[..., ::-1].astype(np.float32) / 255) ** 2.2


def write(name, linear):
    h, w = linear.shape[:2]
    out = cv2.resize(np.clip(linear, 0, 1) ** (1 / 2.2), (w // FINE, h // FINE), interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(DRAWN / f"{name}.png"), (out[..., ::-1] * 255 + 0.5).astype(np.uint8))
    print(name)


def serve(name, tray, scene):
    density, margin = (2.5, 11) if tray == "desktop" else (3.5, 6)
    well, d, (cw, ch), img = steel(tray, scene["well"], density, margin)
    wide = TRAYS["desktop"]["wells"][scene["well"]]  # foods are laid out for this one
    sx, sy = well["w"] / wide["w"], well["h"] / wide["h"]
    u = (sx + sy) / 2 * d
    layers = []
    for p in scene["pieces"]:
        im = cut(p["cut"])
        if p.get("turned"):
            im = im.transpose(1, 0, 2)
        a = im[..., 3:]
        rgb = grade(im[..., :3], **{**scene.get("grade", {}), **p.get("grade", {})}) ** 2.2
        g = np.dstack([rgb * a, a]).astype(np.float32)
        z = p["w"] * u / im.shape[1]
        if z < 0.6:
            g, z = cv2.resize(g, None, fx=z, fy=z, interpolation=cv2.INTER_AREA), 1
        r = math.radians(p.get("r", 0))
        c, s = math.cos(r) * z, math.sin(r) * z
        cx, cy = cw / 2 + p["x"] * sx * d, ch / 2 + p["y"] * sy * d
        at = np.array([[c, -s, cx - c * g.shape[1] / 2 + s * g.shape[0] / 2], [s, c, cy - s * g.shape[1] / 2 - c * g.shape[0] / 2]], np.float32)
        layers.append((cv2.warpAffine(g, at, (cw, ch), flags=cv2.INTER_LINEAR), p.get("h", scene["h"]) * u))

    shade = np.array([0.90, 0.96, 1.0], np.float32)
    dark = lambda x, m: x * (1 - m[..., None] * shade)
    # the soft light all the food blocks together
    every = np.max([g[..., 3] for g, _ in layers], axis=0)
    img = dark(img, np.clip(moved(every, 6 * u, 8 * u, 18 * u) * 0.5, 0, 0.9))
    # a hint of its color in the polished steel
    small, cover = np.zeros((ch // 8, cw // 8, 3), np.float32), np.zeros((ch // 8, cw // 8), np.float32)
    for g, _ in layers:
        q = cv2.resize(g, (cw // 8, ch // 8), interpolation=cv2.INTER_AREA)
        small, cover = small * (1 - q[..., 3:]) + q[..., :3], cover * (1 - q[..., 3]) + q[..., 3]
    small, cover = (cv2.GaussianBlur(x, (0, 0), 9 * u / 8) for x in (small, cover))
    near = cover[..., None]
    tint = np.where(near > 0.02, small / np.maximum(near, 0.02), 1)
    tint = cv2.resize(tint / np.maximum(tint.max(-1, keepdims=True), 0.05), (cw, ch))
    img = img * (1 - 0.24 * np.clip(cv2.resize(near, (cw, ch))[..., None] * 1.6, 0, 1) * (1 - tint))
    # each piece: a dark line where it touches, the shadow it throws, and a rounder edge away from the light
    for g, h in layers:
        a = g[..., 3]
        touch = np.clip(moved(a, h * 0.08, h * 0.11, h * 0.10) * 0.78, 0, 1)
        throw = np.clip(moved(a, h * 0.5, h * 0.66, h * 0.34) * 0.66, 0, 1)
        img = dark(img, 1 - (1 - touch) * (1 - throw))
        lit = np.clip((moved(a, -h * 0.10, -h * 0.13, h * 0.16) - 0.45) / 0.45, 0, 1)
        img = img * (1 - a[..., None]) + g[..., :3] * (1 - 0.34 * (1 - lit))[..., None]
    write(f"{tray}-{name}", img)


def fill(name, tray, well, photo, inset, radius, **g):
    """A compartment full to the wall: the photo itself, shaded where the wall stands over it."""
    density, margin = (2.5, 11) if tray == "desktop" else (3.5, 6)
    w, d, (cw, ch), img = steel(tray, well, density, margin)
    u = d * w["w"] / TRAYS["desktop"]["wells"][well]["w"]
    im = cut(photo)[..., :3]
    z = max(cw / im.shape[1], ch / im.shape[0])
    im = cv2.resize(im, None, fx=z, fy=z, interpolation=cv2.INTER_AREA)
    top, left = (im.shape[0] - ch) // 2, (im.shape[1] - cw) // 2
    food = grade(im[top : top + ch, left : left + cw], **g) ** 2.2
    yy, xx = np.mgrid[:ch, :cw].astype(np.float32)

    def inside(dx, dy):  # distance to the edge of the filling, positive inside
        qx = np.abs(xx - cw / 2 - dx) - (w["w"] / 2 - inset - radius) * d
        qy = np.abs(yy - ch / 2 - dy) - (w["h"] / 2 - inset - radius) * d
        return radius * d - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0)

    wall = np.clip(1 - inside(9 * u, 11 * u) / (17 * u), 0, 1) ** 1.3 * 0.6
    seam = np.clip(1 - inside(0, 0) / (7 * u), 0, 1) ** 1.5 * 0.55
    m = np.clip(inside(0, 0) + 0.5, 0, 1)[..., None]
    write(f"{tray}-{name}", img * (1 - m) + food * ((1 - wall) * (1 - seam))[..., None] * m)


def can(name, photo, **g):
    """A photo of the contents under the rim of the drawn can."""
    n, r = 1500, 0.4535
    im = grade(cv2.resize(cut(photo)[..., :3], (n, n), interpolation=cv2.INTER_AREA), **g)
    yy, xx = np.mgrid[:n, :n].astype(np.float32) - n / 2 + 0.5
    far = np.hypot(xx, yy) / n
    wall = np.clip((np.hypot(xx - 0.016 * n, yy - 0.020 * n) / n - (r - 0.045)) / 0.05, 0, 1) ** 1.3 * 0.62
    seam = np.clip((far - (r - 0.02)) / 0.02, 0, 1) ** 1.5 * 0.55
    rim = cv2.resize(cv2.imread(str(DRAWN / "can.png"), -1), (n, n), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
    m = np.clip((r - far) * n + 0.5, 0, 1)[..., None]
    out = im * ((1 - wall) * (1 - seam))[..., None] * m + rim[..., 2::-1] * (1 - m)
    out = np.dstack([np.clip(out, 0, 1)[..., ::-1], np.maximum(rim[..., 3:], m)])
    cv2.imwrite(str(DRAWN / f"can-{name}.png"), (cv2.resize(out, (1000, 1000), interpolation=cv2.INTER_AREA) * 255 + 0.5).astype(np.uint8))
    print("can", name)


def at(name, x, y, w, r=0, **more):
    return dict(cut=name, x=x, y=y, w=w, r=r, **more)


def scatter(names, scale, rx, ry, n, seed, **more):
    """Loose pieces round the edge of a heap, so it doesn't end in a line."""
    rand, out = random.Random(seed), []
    for k in range(n):
        t = rand.uniform(0, 2 * math.pi)
        c, s = math.cos(t), math.sin(t)
        far = rand.choice([0.90, 0.95, 0.97, 1, 1, 1.03, 1.05]) if k < n * 0.93 else rand.uniform(1.06, 1.12)
        name = rand.choice(names)
        x, y = (math.copysign(abs(v) ** (2 / 2.7), v) * half * far for v, half in ((c, rx), (s, ry)))
        out.append((far, at(name, x, y, cut(name).shape[1] * scale * rand.uniform(0.9, 1.1), rand.uniform(-50, 50), **more)))
    return [p for _, p in sorted(out, key=lambda q: -q[0])]


# Positions and widths are in the desktop tray's own units, from the middle of the compartment.
FOODS = {
    "bacon": dict(well="protein", h=8, grade=dict(wb=(1.0, 1.06, 1.14), exp=1.42, sat=0.86), pieces=[
        at("bacon-1", -4, -46, 326), at("bacon-2", 6, -86, 322, -3), at("bacon-3", -3, 20, 328, 6), at("bacon-4", 3, 78, 330, 4)]),
    "wings": dict(well="protein", h=16, grade=dict(wb=(0.98, 1.02, 1.08), sat=0.88), pieces=[at("wings", 0, 2, 312)]),
    "broccoli": dict(well="vegetable", h=16, grade=dict(exp=1.06, sat=0.84), pieces=[at("broccoli", 0, 0, 222)]),
    "tomatoes": dict(well="vegetable", h=18, grade=dict(exp=0.92, sat=0.9), pieces=[at("tomatoes", -2, 4, 262, -76)]),
    "watermelon": dict(well="fruit", h=13, grade=dict(wb=(1.02, 1, 0.95), sat=0.95), pieces=[
        at("watermelon-1", -68, -26, 108, -10), at("watermelon-2", 74, -26, 98), at("watermelon-3", 6, -52, 96, 30),
        at("watermelon-4", -16, 42, 112, 6), at("watermelon-5", 72, 48, 100, -8)]),
    "grapes": dict(well="fruit", h=16, grade=dict(exp=1.12), pieces=[at("grapes", 2, 0, 222, turned=True)]),
    "oats": dict(well="starch", h=9, grade=dict(wb=(1, 1, 0.97), exp=0.92), pieces=[at("oats", 0, 0, 306)] + scatter(
        [f"flake-{i}" for i in range(1, 18)], 306 / 4100, 133, 82, 150, 5, h=3, grade=dict(exp=0.8, wb=(1, 0.97, 0.9)))),
}

for food, scene in FOODS.items():
    serve(food, "desktop", scene)
    serve(food, "phone", scene)
# a wider picture for the food list
serve("tomatoes-wide", "desktop", {**FOODS["tomatoes"], "well": "fruit", "pieces": [at("tomatoes", 0, -6, 238, 8)]})
fill("popcorn", "desktop", "fruit", "popcorn", 17, 40)
for tray, inset, radius in (("desktop", 17, 40), ("phone", 8, 24)):
    fill("rigatoni", tray, "starch", "rigatoni", inset, radius, wb=(1, 1, 1.04), exp=1.1)
can("chili", "chili", wb=(1, 1, 1.05), exp=0.98, sat=0.88)
can("peanut-butter", "peanut-butter", wb=(1, 1.02, 1.02), sat=0.88)
can("tomato", "tomato-sauce", exp=1.15, sat=0.95)
