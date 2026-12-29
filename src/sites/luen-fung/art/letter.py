"""Paints the truck's words. See README.md in this folder."""
import json, math, random, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

FONTS = sys.argv[1]
OUT = sys.argv[2]
FACE = {
    "caps": f"{FONTS}/francois-one/files/francois-one-latin-400-normal.woff2",
    "roman": f"{FONTS}/gupter/files/gupter-latin-700-normal.woff2",
    "script": f"{FONTS}/yesteryear/files/yesteryear-latin-400-normal.woff2",
}
# name: (face, text, tracking, wobble, squeeze, detail). A painter squeezes a long line to fit; smaller detail keeps more points.
SIGN = {
    "seafood": ("caps", "SEAFOOD", 14, 0.8, 1, 1.4),
    "beef": ("caps", "BEEF", 14, 0.8, 1, 1.4),
    "poultry": ("caps", "POULTRY", 14, 0.8, 1, 1.4),
    "pork": ("caps", "PORK", 14, 0.8, 1, 1.4),
    "produce": ("caps", "PRODUCE", 14, 0.8, 1, 1.4),
    "dry": ("caps", "DRY FOOD & ICE CREAM", 14, 0.8, 1, 1.4),
    "dry-narrow": ("caps", "DRY FOOD & ICE CREAM", 8, 0.8, 0.8, 1.4),
    "household": ("caps", "HOUSE HOLD", 14, 0.8, 1, 1.4),
    "personal": ("caps", "PERSONAL CARE", 14, 0.8, 1, 1.4),
    "nonfood": ("caps", "NON-FOOD", 14, 0.8, 1, 1.4),
    "specializing": ("caps", "SPECIALIZING IN", 30, 0.6, 1, 2.4),
    "call": ("caps", "Call for FREE delivery", 12, 0.7, 1, 1.6),
    "number": ("caps", "646-7072", 26, 0.8, 1, 1.2),
    "wholesaler": ("roman", "WHOLESALER & DISTRIBUTOR", 26, 0.6, 1, 3),
    "name": ("script", "Luen Fung Enterprises", 26, 0.6, 1, 1.8),
    "free": ("caps", "FREE", 16, 1, 1, 1),
    "delivery": ("caps", "delivery", 12, 1, 1, 1),
    "since": ("caps", "Since 1972", 14, 0.9, 1, 1.2),
}

def flatten(glyphset, name, step):
    pen = DecomposingRecordingPen(glyphset)
    glyphset[name].draw(pen)
    contours, cur, at = [], [], (0, 0)
    def line(a, b):
        n = max(1, int(math.dist(a, b) / step))
        for i in range(1, n + 1):
            t = i / n
            cur.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    for op, args in pen.value:
        if op == "moveTo":
            at = args[0]; cur = [at]
        elif op == "lineTo":
            line(at, args[0]); at = args[0]
        elif op == "qCurveTo":
            pts = list(args)
            if pts[-1] is None:
                raise ValueError("implied start")
            on = []
            for i in range(len(pts) - 1):
                c = pts[i]
                e = pts[i + 1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2)
                on.append((c, e))
            for c, e in on:
                n = max(2, int((math.dist(at, c) + math.dist(c, e)) / step))
                for i in range(1, n + 1):
                    t = i / n
                    cur.append(tuple((1 - t) ** 2 * at[k] + 2 * t * (1 - t) * c[k] + t * t * e[k] for k in (0, 1)))
                at = e
        elif op == "curveTo":
            a, b, e = args
            n = max(3, int((math.dist(at, a) + math.dist(a, b) + math.dist(b, e)) / step))
            for i in range(1, n + 1):
                t = i / n
                cur.append(tuple((1 - t) ** 3 * at[k] + 3 * t * (1 - t) ** 2 * a[k] + 3 * t * t * (1 - t) * b[k] + t ** 3 * e[k] for k in (0, 1)))
            at = e
        elif op in ("closePath", "endPath"):
            if math.dist(cur[0], at) > step: line(at, cur[0])
            if math.dist(cur[0], cur[-1]) < 1: cur.pop()
            contours.append(cur)
    return contours

def hand(rng, scale):
    """A slow drift nobody could rule with a straightedge: a few long waves, different every time a letter is painted."""
    waves = [(rng.uniform(0.006, 0.011) / scale, rng.uniform(0, math.tau), rng.uniform(0, math.tau), rng.uniform(2.2, 4.2)) for _ in range(3)]
    waves += [(rng.uniform(0.024, 0.036) / scale, rng.uniform(0, math.tau), rng.uniform(0, math.tau), rng.uniform(0.7, 1.3)) for _ in range(2)]
    def at(x, y):
        dx = sum(a * math.sin((x * math.cos(d) + y * math.sin(d)) * f * 1.0 + p) for f, p, d, a in waves)
        dy = sum(a * math.cos((x * math.sin(d) - y * math.cos(d)) * f * 1.0 + p * 1.7) for f, p, d, a in waves)
        return dx, dy
    return at

def mood(rng, wob, k):
    drift = hand(rng, k)
    turn = math.radians(rng.uniform(-0.75, 0.75) * wob)
    sx, sy = 1 + rng.uniform(-0.018, 0.018) * wob, 1 + rng.uniform(-0.016, 0.016) * wob
    lift = rng.uniform(-7, 7) * wob * k
    return drift, turn, sx, sy, lift

def rdp(pts, eps):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]
    L = math.dist(a, b) or 1e-9
    far, at = 0, 0
    for i in range(1, len(pts) - 1):
        d = abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / L
        if d > far: far, at = d, i
    if far <= eps: return [a, b]
    return rdp(pts[: at + 1], eps)[:-1] + rdp(pts[at:], eps)

def letter(contours, rng, cap, wob, k, flare, detail):
    drift, turn, sx, sy, lift = mood(rng, wob, k)
    xs = [p[0] for c in contours for p in c]
    if not xs: return []
    cx = (min(xs) + max(xs)) / 2
    done = []
    for c in contours:
        n = len(c)
        out = []
        for i, (x, y) in enumerate(c):
            px, py = c[i - 1]; qx, qy = c[(i + 1) % n]
            tx, ty = qx - px, qy - py
            L = math.hypot(tx, ty) or 1
            # Outer contours run clockwise, so the left normal points out of the paint.
            nx, ny = -ty / L, tx / L
            end = max(0, 1 - y / (0.2 * cap), 1 - (cap - y) / (0.2 * cap)) if -5 <= y <= cap + 5 else 0
            push = flare * min(1, end) ** 1.6 * nx ** 4 * (1 if nx else 0)
            x2, y2 = x + nx * push, y + ny * push
            dx, dy = drift(x2, y2)
            x2, y2 = x2 + dx * wob * k, y2 + dy * wob * k
            u, v = (x2 - cx) * sx, (y2 - cap / 2) * sy
            out.append((cx + u * math.cos(turn) - v * math.sin(turn), cap / 2 + u * math.sin(turn) + v * math.cos(turn) + lift))
        for _ in range(2):  # a loaded brush never leaves a sharp corner
            out = [((out[i - 1][0] + 2 * out[i][0] + out[(i + 1) % n][0]) / 4, (out[i - 1][1] + 2 * out[i][1] + out[(i + 1) % n][1]) / 4) for i in range(n)]
        half = n // 2
        done.append(rdp(out[: half + 1], detail * k)[:-1] + rdp(out[half:] + out[:1], detail * k)[:-1])
    return done

result = {}
for key, (face, text, track, wob, squeeze, detail) in SIGN.items():
    f = TTFont(FACE[face]); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f["head"].unitsPerEm
    cap = getattr(f["OS/2"], "sCapHeight", 0) or 0.7 * upm
    s = 700 / cap  # every word comes out with 700-unit capitals
    x, paths = 0, []
    for i, ch in enumerate(text):
        g = cmap[ord(ch)]
        rng = random.Random(f"{key}/{i}/{ch}/3")
        flare = 0 if face != "caps" else 0.016 * cap
        for c in letter([[(px * squeeze, py) for px, py in c] for c in flatten(gs, g, 9 * upm / 1000)], rng, cap, wob, upm / 1000, flare, detail):
            paths.append([(p[0] * s + x, (cap - p[1]) * s) for p in c])
        x += gs[g].width * squeeze * s + track + rng.uniform(-5, 5) * wob - (0.16 * 700 * squeeze * (ch == " "))
    x0 = min(p[0] for c in paths for p in c); x1 = max(p[0] for c in paths for p in c)
    y0 = min(p[1] for c in paths for p in c); y1 = max(p[1] for c in paths for p in c)
    d = ""
    for c in paths:
        ax, ay = round(c[0][0] - x0), round(c[0][1])
        d += f"M{ax} {ay}l"
        parts = []
        for p in c[1:]:
            bx, by = round(p[0] - x0), round(p[1])
            if (bx, by) == (ax, ay): continue
            parts.append(f"{bx - ax} {by - ay}"); ax, ay = bx, by
        d += " ".join(parts).replace(" -", "-") + "z"
    result[key] = {"text": text, "w": round(x1 - x0), "top": round(y0), "bottom": round(y1), "d": d}
json.dump(result, open(OUT, "w"), indent=0, ensure_ascii=False)
print({k: (v["w"], v["top"], v["bottom"], len(v["d"])) for k, v in result.items()}, sum(len(v["d"]) for v in result.values()))
