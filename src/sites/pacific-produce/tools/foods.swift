// Each food: a few meshes, then bodies laid or dropped into its well. Every one is a line the business can be asked for.
import Foundation
import simd

struct Food { var well: String; var build: (Tray, String, inout Random) -> ([Mesh], [Body]) }

// ---------- helpers ----------
func scatter(_ tray: Tray, _ name: String, _ count: Int, _ r: inout Random, spacing: Float, from z0: Float = 1.2, per layerFill: Float = 0.55) -> [V3] {
  let w = tray.well(name); let area = (w.b.x * 2 - 1.6) * (w.b.y * 2 - 1.6); let per = max(1, Int(area * layerFill / (spacing * spacing)))
  return (0..<count).map { i in V3(w.c.x + r.range(-1, 1) * (w.b.x - 1.0), w.c.y + r.range(-1, 1) * (w.b.y - 1.0), z0 + Float(i / per) * spacing + r.range(0, 0.2)) }
}
func rod(_ len: Float, _ r: Float, _ n: Int) -> [(V3, Float)] { (0..<n).map { (V3((Float($0) / Float(n - 1) - 0.5) * (len - 2 * r), 0, 0), r) } }
func disc(_ R: Float, _ h: Float, rings: Int = 1) -> [(V3, Float)] {
  var out: [(V3, Float)] = [(V3(), h)]
  for k in 0...rings { let rad = (R - h) * Float(k + 1) / Float(rings + 1); let n = max(6, Int(2 * Float.pi * rad / (h * 1.5))); for i in 0..<n { let a = Float(i) / Float(n) * 2 * .pi; out.append((V3(cos(a) * rad, sin(a) * rad, 0), h)) } }
  return out
}
func turn(_ a: Float, _ axis: V3 = V3(0, 0, 1)) -> simd_quatf { simd_quatf(angle: a, axis: normalize(axis)) }
func flat(_ r: inout Random, _ tilt: Float) -> simd_quatf { turn(r.range(-tilt, tilt), V3(r.range(-1, 1), r.range(-1, 1), 0.001)) * turn(r.range(0, 2 * .pi)) }
func big(_ tray: Tray) -> Bool { tray.layout.width > 700 }
func pile(_ meshes: [Mesh], _ mat: UInt32, _ ball: [(V3, Float)], _ at: [V3], _ r: inout Random, first: Int = 0, spin: Bool = true) -> [Body] {
  at.enumerated().map { i, p in Body(mesh: first + i % meshes.count, mat: mat, ball: ball, pos: p, rot: spin ? r.quat() : flat(&r, 0.25), seed: r.next()) } }

// ---------- meat ----------
func frank(_ L: Float, _ k: Int) -> Mesh { meshed(V3(-L / 2 - 0.5, -2.0, -1.4), V3(L / 2 + 0.5, 2.0, 1.4), 0.06) { p in
  var q = p; let bend: Float = [0.010, -0.008, 0.013, -0.011][k % 4]; q.y -= bend * p.x * p.x - 0.2 * (bend > 0 ? 1 : -1); let r: Float = 1.06 + 0.025 * sin(p.x * 0.9 + Float(k)) + 0.05 * (noise(V3(p.x * 0.8, Float(k) * 5, 0)) - 0.5)
  var d = sdCapsule(q, V3(-L / 2 + r, 0, 0), V3(L / 2 - r, 0, 0), r); let e = abs(p.x) - L / 2; let l2 = q.y * q.y + q.z * q.z
  let pucker = smooth(1.1, 0.1, -e) * 0.07 * sin(atan2(q.z, q.y) * 9 + Float(k)) * smooth(0.02, 0.5, l2); d += 0.16 * exp(-(e * e * 14 + l2 * 7)) + pucker; return d * 0.9 } }

/// One cooked strip: long, thin, rippled, with a ragged edge. x runs along it.
func bacon(_ L: Float, _ k: Int) -> Mesh { let f = Float(k) * 7.3; return meshed(V3(-L / 2 - 0.3, -2.1, -1.0), V3(L / 2 + 0.3, 2.1, 1.0), 0.05) { p in
  let ripple = 0.27 * sin(p.x * 1.35 + 0.35 * p.y + 0.5 * sin(f)) + 0.12 * sin(p.x * 2.6 - 0.8 * p.y + 1) * (0.4 + abs(p.y) * 0.5) + 0.08 * (noise(V3(p.x * 1.3, p.y * 1.3, f)) - 0.5)
  let half: Float = 1.42 + 0.22 * (noise(V3(p.x * 0.8, f, 1)) - 0.5) + 0.13 * (noise(V3(p.x * 2.6, f, p.y > 0 ? 4 : 9)) - 0.5); let mid = 0.22 * sin(p.x * 0.5 + f)
  let thick: Float = 0.085 + 0.05 * noise(V3(p.x * 1.5, p.y * 3.5, f)); let d = V2(max(abs(p.y - mid) - half, abs(p.x) - L / 2 - 0.12 * (noise(V3(p.y * 2, f, 3)) - 0.5)), abs(p.z - ripple) - thick)
  return (min(max(d.x, d.y), 0) + length(max(d, V2())) - 0.045) * 0.55 } }

// ---------- vegetables ----------
/// Four soft shoulders, sunk at the top round the stalk. z is up the stalk.
func pepper(_ k: Int, _ s: Float) -> Mesh { let f = Float(k) * 1.9, lobes: Float = k % 3 == 1 ? 3 : 4; return meshed(V3(-3.2, -3.2, -3.9) * s, V3(3.2, 3.2, 3.6) * s, 0.06) { P in
  let p = P / s; let a = atan2(p.y, p.x) + 0.10 * sin(p.z * 0.6 + f), l = length(V2(p.x, p.y)); let c = abs(cos(a * lobes / 2 + f))
  let crease = pow(1 - c, 3.0); let t = (p.z + 3.1) / 6.0 // 0 at the blossom end, 1 at the shoulder
  let wide: Float = 2.05 + 0.55 * smooth(0.0, 0.85, t) + 0.10 * sin(a + f * 3)
  let H: Float = 2.95 + 0.20 * sin(a * lobes + f * 2)
  var d = sdEllipsoid(V3(p.x, p.y, p.z), V3(wide, wide, H)); let box = V2(l - wide * 0.94, abs(p.z) - H * 0.86); d = mixf(d, min(max(box.x, box.y), 0) + length(max(box + 1.1, V2())) - 1.1, 0.55)
  d += crease * (0.34 + 0.30 * smooth(0.6, 1.0, t) + 0.28 * smooth(0.3, 0.0, t)) * smooth(0.2, 1.4, l)
  d = smax(d, -(length(V3(p.x, p.y, (p.z - 3.15) * 1.0)) - 1.05), 0.75); d = smax(d, -(length(V3(p.x, p.y, p.z + 3.35)) - 0.75), 0.6)
  return (d + 0.07 * (noise(p * 0.9 + f) - 0.5)) * s * 0.7 } }
func pepperStalk(_ k: Int, _ s: Float) -> Mesh { let f = Float(k) * 1.9; return meshed(V3(-1.5, -1.5, 1.0) * s, V3(1.9, 1.5, 4.9) * s, 0.04) { P in
  let p = P / s; let up = p.z - 2.0; let q = V3(p.x - 0.12 * up * up, p.y, p.z); let l = length(V2(q.x, q.y)), a = atan2(q.y, q.x); let r: Float = 0.30 + 0.05 * sin(a * 5 + f) + 0.10 * smooth(1.7, 2.3, up)
  let stick = max(l - r, abs(up - 1.0) - 1.25); let cap = V2(l - 0.98 - 0.12 * cos(a * 5 + f), abs(p.z - 2.02 + 0.10 * l * l) - 0.09); return (smin(stick, min(max(cap.x, cap.y), 0) + length(max(cap, V2())) - 0.05, 0.32)) * s * 0.7 } }

/// A whole carrot. x runs from the shoulder to the tip.
func carrot(_ L: Float, _ R: Float, _ k: Int) -> Mesh { let f = Float(k) * 3.7; return meshed(V3(-L / 2 - 0.5, -R - 0.8, -R - 0.5), V3(L / 2 + 0.6, R + 0.8, R + 0.5), 0.055) { p in
  let t = (p.x + L / 2) / L; let q = V3(p.x, p.y - 0.28 * sin(t * 3.0 + f), p.z); let l = length(V2(q.y, q.z)), a = atan2(q.z, q.y)
  let body = R * (0.34 + 0.66 * pow(max(0, 1 - t), 0.8)) * smooth(-0.045, 0.05, t) * (t > 0.9 ? 1 - 0.75 * smooth(0.9, 1.04, t) : 1)
  let ring = 0.045 * pow(noise(V3(p.x * 2.3 + 0.5 * sin(a + f), f, floor(a * 1.3) * 0.7)), 3); let r = body * (1 + 0.035 * sin(a * 2 + f)) - ring * 1.6 + 0.05 * (noise(V3(p.x * 0.9, cos(a), sin(a) + f)) - 0.5)
  let d = max(l - max(r, 0.02), max(-p.x - L / 2, p.x - L / 2 - 0.1)); return d * 0.7 } }
func carrotCrown(_ L: Float, _ R: Float, _ k: Int) -> Mesh { let f = Float(k); return meshed(V3(-L / 2 - 1.6, -0.8, -0.8), V3(-L / 2 + 0.4, 0.8, 0.8), 0.035) { p in
  var d: Float = 9; let q = V3(p.x + L / 2, p.y - 0.28 * sin(f * 3.7), p.z); for i in 0..<7 { let a = Float(i) * 0.9 + f, r: Float = i == 0 ? 0 : 0.26; d = smin(d, sdCapsule(q, V3(0.2, cos(a) * r * 0.7, sin(a) * r * 0.7), V3(-0.5 - 0.5 * hash3(i, k, 3), cos(a) * r * 1.7, sin(a) * r * 1.7), 0.10), 0.05) }; return d * 0.9 } }

func tomato(_ k: Int, _ R: Float) -> Mesh { let f = Float(k) * 2.3; return meshed(V3(repeating: -R - 0.3), V3(repeating: R + 0.3), 0.055) { p in
  let a = atan2(p.y, p.x), l = length(V2(p.x, p.y)); let ribs = 0.055 * R * cos(a * 5 + f + 0.4 * sin(a * 2)) * smooth(0.1, 0.8, l / R) * smooth(-0.6, 0.8, p.z / R)
  var d = sdEllipsoid(p, V3(R, R * (0.97 + 0.02 * sin(f)), R * 0.86)) - ribs * 0.5; let q = V3(p.x, p.y, (p.z - R * 0.94) * 1.2); d = smax(d, -(length(q) - R * 0.30), R * 0.36); return d * 0.85 } }
func calyx(_ k: Int, _ R: Float) -> Mesh { let f = Float(k) * 2.3; return meshed(V3(-R * 0.95, -R * 0.95, R * 0.3), V3(R * 0.95, R * 0.95, R * 1.35), 0.032) { p in
  var d: Float = 9; let base = R * 0.66
  for i in 0..<5 { let a = Float(i) * 1.2566 + f + 0.2 * hash3(i, k, 1); let u = V2(cos(a), sin(a)); let x = p.x * u.x + p.y * u.y, y = -p.x * u.y + p.y * u.x; let len = R * (0.62 + 0.18 * hash3(i, k, 2)); let t = max(0, min(1, x / len))
    let lift = base + R * (0.10 * sin(t * 2.6) + 0.10 * t * (hash3(i, k, 5) - 0.1) + 0.02) ; let w = R * 0.115 * (1 - t) * (0.5 + 1.6 * t) + 0.02; let e = V3(x - t * len, max(abs(y - 0.05 * sin(t * 5 + f)) - w, 0), max(abs(p.z - lift + abs(y) * 0.5) - 0.012, 0)); d = min(d, length(e) - 0.035) }
  let stalk = sdCapsule(p, V3(0, 0, base), V3(R * 0.10 * sin(f), R * 0.10, R * 1.18), 0.095); return smin(d, stalk, 0.10) * 0.8 } }

// ---------- fruit ----------
func orangeWhole(_ k: Int, _ R: Float) -> Mesh { let f = Float(k) * 4.1; return meshed(V3(repeating: -R - 0.2), V3(repeating: R + 0.2), 0.07) { p in
  var d = sdEllipsoid(p, V3(R, R * 0.99, R * 0.95)); let l = length(V2(p.x, p.y)), a = atan2(p.y, p.x); d += 0.11 * exp(-l * l * 5) * (p.z > 0 ? 1 : 0) + 0.03 * smooth(1.1, 0.2, l) * (0.5 + 0.5 * cos(a * 6 + f)) * (p.z > 0 ? 1 : 0); return d + 0.05 * (noise(p * 0.7 + f) - 0.5) } }
func orangeButton() -> Mesh { meshed(V3(-0.4, -0.4, -0.2), V3(0.4, 0.4, 0.25), 0.022) { p in let a = atan2(p.y, p.x), l = length(V2(p.x, p.y)); let d = V2(l - 0.19 - 0.04 * cos(a * 5), abs(p.z) - 0.05); return min(max(d.x, d.y), 0) + length(max(d, V2())) - 0.03 } }
let segments = 11
/// How far a point on the cut face is from the nearest membrane, 0 at the wall, in units of the segment's half width.
func membrane(_ p: V2, _ f: Float) -> Float { let a = atan2(p.y, p.x) / (2 * .pi) * Float(segments) + 0.22 * sin(atan2(p.y, p.x) * 2 + f); return 1 - abs(a - floor(a) - 0.5) * 2 }
/// Half an orange, cut face up, the flesh standing a little proud of its membranes.
func orangeHalf(_ k: Int, _ R: Float) -> Mesh { let f = Float(k) * 4.1; return meshed(V3(-R - 0.2, -R - 0.2, -R - 0.2), V3(R + 0.2, R + 0.2, 0.3), 0.05) { p in
  let l = length(V2(p.x, p.y)); let m = membrane(V2(p.x, p.y), f); let inner = smooth(R * 0.885, R * 0.80, l) * smooth(R * 0.09, R * 0.2, l); let puff = 0.11 * smooth(0.0, 0.45, m * l / R * 1.6) * inner
  let ball = sdEllipsoid(p, V3(R, R * 0.99, R * 0.96)); return smax(ball, p.z - puff - 0.02 * noise(p * 2 + f), 0.05) * 0.8 } }

// ---------- pasta ----------
func rigatone(_ k: Int) -> Mesh { let L: Float = 1.95, R: Float = 0.88; return meshed(V3(-L - 0.2, -1.2, -1.2), V3(L + 0.2, 1.2, 1.2), 0.036) { p in
  var q = p; q.y -= 0.045 * p.x * p.x * (Float(k % 3) - 1); q.z *= 1 + 0.10 * Float(k % 2); let l = length(V2(q.y, q.z)), a = atan2(q.z, q.y); let rid = 0.05 * sin(a * 18 + p.x * 0.35)
  let d = V2(abs(l - R + 0.10) - 0.105 - (l > R - 0.1 ? rid : 0), abs(p.x) - L); return (min(max(d.x, d.y), 0) + length(max(d, V2())) - 0.015) * 0.75 } }
func elbow(_ k: Int) -> Mesh { let B: Float = 0.92, R: Float = 0.40; let span: Float = 1.45; return meshed(V3(-1.6, -0.75, -0.6), V3(1.6, 1.6, 0.6), 0.034) { p in
  let l = length(V2(p.x, p.y)); let a = atan2(p.x, p.y); let q = V2(l - B, p.z); let r = length(q); let d = V2(abs(r - R + 0.07) - 0.075, (abs(a) - span) * max(l, 0.3)); return (min(max(d.x, d.y), 0) + length(max(d, V2())) - 0.01) * 0.85 } }

/// A ladle of sauce over a pile of pasta: it rounds over the tubes, fills between them and thins out at the edge.
func ladle(_ pile: [Body], _ c: V2, _ size: V2, tubes: [(V3, V3)], _ r: Float, rough: Float = 1) -> Mesh {
  let rods = pile.filter { $0.pos.z > 1.2 }.flatMap { b in tubes.map { (b.pos + b.rot.act($0.0), b.pos + b.rot.act($0.1)) } }; let top = (pile.map { $0.pos.z }.max() ?? 3) + 3.2
  return meshed(V3(c.x - size.x * 1.35, c.y - size.y * 1.35, 0.8), V3(c.x + size.x * 1.35, c.y + size.y * 1.35, top), 0.07) { p in
    var d: Float = 3; for (a, b) in rods { let e = sdCapsule(p, a, b, r); if e < 2.2 { d = smin(d, e, 1.25) } }
    let q = V2(p.x, p.y) - c, a = atan2(q.y, q.x); let edge = 1 + 0.22 * (noise(V3(cos(a) * 1.6, sin(a) * 1.6, 4 * rough)) - 0.5) * 2 + 0.10 * sin(a * 5 + rough); let l = length(q / size) - edge
    let lumps = 0.22 * (noise(p * 1.4) - 0.5) + 0.30 * pow(noise(p * 2.4 + 7), 3)
    return smax(d - 0.13 - lumps * 0.8 * rough, l * min(size.x, size.y) * 0.8, 0.55) * 0.8 } }

func pineRing(_ k: Int) -> Mesh { let R: Float = 3.35, H: Float = 0.98; return meshed(V3(-3.7, -3.7, -0.8), V3(3.7, 3.7, 0.8), 0.06) { p in
  let a = atan2(p.y, p.x), l = length(V2(p.x, p.y)); let scallop = 0.10 * abs(sin(a * 9 + Float(k))) + 0.10 * noise(V3(cos(a) * 3, sin(a) * 3, Float(k)))
  let fib = 0.045 * noise(V3(a * 9, l * 0.8, Float(k) * 3)) * smooth(0.2, 0.5, abs(p.z)); let d = V2(max(l - R + scallop, H + 0.05 * noise(V3(a * 3, Float(k), 0)) - l) + 0.13, abs(p.z) - 0.52 + fib + 0.13)
  return (min(max(d.x, d.y), 0) + length(max(d, V2())) - 0.13) * 0.85 } }
/// A dried grape: folded skin, no two folds alike.
func raisin(_ k: Int) -> Mesh { let f = Float(k) * 9.7; return meshed(V3(-0.95, -0.7, -0.6), V3(0.95, 0.7, 0.6), 0.028) { p in
  let w = p + 0.22 * V3(noise(p * 2 + f), noise(p * 2 + f + 5), noise(p * 2 + f + 9)); let fold = 1 - abs(noise(w * V3(2.2, 3.6, 3.6) + f) * 2 - 1), fine = 1 - abs(noise(w * V3(4.5, 7.5, 7.5) + f) * 2 - 1)
  return (sdEllipsoid(p, V3(0.70, 0.45 + 0.05 * sin(f), 0.36)) + 0.17 * pow(fold, 2.6) + 0.035 * fine * fine - 0.05) * 0.7 } }

let foods: [String: Food] = [
  "franks": Food(well: "protein") { t, w, r in let c = t.well(w); let wide = big(t); let L: Float = wide ? 13.0 : 11.9; let n = 5; let m = (0..<4).map { frank(L, $0) }; var b: [Body] = []
    let step = (2 * c.b.y - 2.6 - 2.12) / Float(n - 1)
    for i in 0..<n { b.append(Body(mesh: i % 4, mat: 11, ball: rod(L, 1.08, 9), pos: V3(c.c.x + [0.25, -0.3, 0.15, -0.1, 0.3][i], c.c.y + (Float(i) - 2) * step, 1.3 + Float(i % 2) * 0.5), rot: turn([0.02, -0.03, 0.015, -0.02, 0.03][i]) * turn([0.1, -0.2, 0.25, -0.1, 0.05][i], V3(1, 0, 0)), seed: r.next())) }
    settle(&b, t, w, steps: 420, slope: 0.0, damping: 0.95, pinned: true); return (m, b) },
  "bacon": Food(well: "protein") { t, w, r in let c = t.well(w); let wide = big(t); let L: Float = 2 * c.b.y - 1.5; let n = 5; let m = (0..<n).map { bacon(L, $0) }; var b: [Body] = []
    let step = (2 * c.b.x - 4.9) / Float(n - 1); _ = wide
    for i in 0..<n { b.append(Body(mesh: i, mat: 14, ball: [], pos: V3(c.c.x + (Float(i) - Float(n - 1) / 2) * step, c.c.y + [0.1, -0.15, 0.2, -0.05, 0.12, -0.1][i], 1.05), rot: turn(.pi / 2 + [0.015, -0.01, 0.02, 0.0, -0.015][i]) * turn(0.22, V3(1, 0, 0)), seed: r.next())) }
    return (m, b) },

  "peppers": Food(well: "vegetable") { t, w, r in let c = t.well(w); let wide = big(t); let s: Float = wide ? 1.0 : 0.90; let m = (0..<3).map { pepper($0, s) } + (0..<3).map { pepperStalk($0, s) }; var b: [Body] = []
    let ball: [(V3, Float)] = [(V3(0, 0, 1.0) * s, 2.35 * s), (V3(0, 0, -0.6) * s, 2.25 * s), (V3(0, 0, -1.4) * s, 1.75 * s)]
    let at: [V3] = wide ? [V3(-2.0, 3.3, 0), V3(2.1, 1.0, 0), V3(-1.9, -2.6, 0), V3(2.2, -4.0, 0)] : [V3(-1.75, 2.5, 0), V3(1.9, 0.2, 0), V3(-1.7, -2.6, 0)]
    let lean: [(Float, Float)] = [(0.45, 2.3), (1.15, 0.5), (0.75, 3.7), (0.95, 5.3)]
    for (i, q) in at.enumerated() { let (k, az) = lean[i]; b.append(Body(mesh: i % 3, mat: 16, ball: ball, pos: V3(c.c.x + q.x, c.c.y + q.y, 3.0 + Float(i) * 0.6), rot: turn(k, V3(-sin(az), cos(az), 0)) * turn(Float(i) * 1.3), seed: r.next())) }
    settle(&b, t, w, steps: 300, slope: 0.0, damping: 0.95, pinned: true); return (m, b + b.map { Body(mesh: $0.mesh + 3, mat: 32, ball: [], pos: $0.pos, rot: $0.rot, seed: $0.seed) }) },
  "carrots": Food(well: "vegetable") { t, w, r in let c = t.well(w); let wide = big(t); let L: Float = 2 * c.b.y - 3.0, n = wide ? 6 : 6; let R: Float = wide ? 1.02 : 0.94; let m = (0..<n).map { carrot(L * [1, 0.93, 0.97, 0.9, 1, 0.95][$0], R * [1, 0.9, 1.05, 0.94, 1.0, 0.88][$0], $0) } + (0..<n).map { carrotCrown(L * [1, 0.93, 0.97, 0.9, 1, 0.95][$0], R, $0) }; var b: [Body] = []
    for i in 0..<n { let up = i % 2 == 0; let l = L * [1, 0.93, 0.97, 0.9, 1, 0.95][i]; let ball: [(V3, Float)] = (0..<9).map { let u = Float($0) / 8; return (V3((u - 0.5) * (l - 1.6), 0, 0), R * (0.30 + 0.70 * pow(1 - u * 0.93, 0.62)) * 0.98) }
      let x = (Float(i % 4) / 3 - 0.5) * 2 * (c.b.x - 1.75), top = i >= 4
      b.append(Body(mesh: i, mat: 19, ball: ball, pos: V3(c.c.x + (top ? [-1.3, 1.5][i - 4] : x), c.c.y + r.range(-0.2, 0.2), top ? 3.6 : 1.3), rot: turn((up ? -1 : 1) * .pi / 2 + (top ? [0.13, -0.10][i - 4] : r.range(-0.03, 0.03))) * turn(r.range(0, 6), V3(1, 0, 0)), seed: r.next())) }
    settle(&b, t, w, steps: 380, slope: 0.0, damping: 0.95, pinned: true); return (m, b + b.map { Body(mesh: $0.mesh + n, mat: 32, ball: [], pos: $0.pos, rot: $0.rot, seed: $0.seed) }) },
  "tomatoes": Food(well: "vegetable") { t, w, r in let c = t.well(w); let wide = big(t); let Rs: [Float] = wide ? [2.35, 2.2, 2.3] : [2.12, 2.0, 2.08]; let m = (0..<3).map { tomato($0, Rs[$0]) } + (0..<3).map { calyx($0, Rs[$0]) }; var b: [Body] = []
    let at: [V2] = wide ? [V2(-2.1, 3.6), V2(2.2, 2.9), V2(-2.2, -0.9), V2(2.1, -1.7), V2(-1.9, -4.0), V2(2.3, -4.4)] : [V2(-2.0, 2.9), V2(2.1, 2.4), V2(-2.1, -0.6), V2(2.0, -1.3), V2(-0.4, -3.2)]
    let lean: [(Float, Float)] = [(0.30, 1.0), (0.95, 5.4), (0.75, 3.4), (0.22, 0.3), (1.05, 4.2), (0.5, 5.9)]
    for (i, q) in at.enumerated() { let k = i % 3; b.append(Body(mesh: k, mat: 17, ball: [(V3(), Rs[k] * 0.95)], pos: V3(c.c.x + q.x, c.c.y + q.y, 2.6 + Float(i % 2) * 0.4), rot: turn(lean[i].0, V3(-sin(lean[i].1), cos(lean[i].1), 0)) * turn(r.range(0, 6)), seed: r.next())) }
    settle(&b, t, w, steps: 360, slope: 0.0, damping: 0.95); return (m, b + b.map { Body(mesh: $0.mesh + 3, mat: 32, ball: [], pos: $0.pos, rot: $0.rot, seed: $0.seed * 0.4) }) },

  "apples": Food(well: "fruit") { t, w, r in let c = t.well(w); let wide = big(t); let s: Float = wide ? 0.56 : 0.50; let m = [scan("food_apple_01", 0, s)]; var b: [Body] = []; let R = 4.7 * s
    let at: [V2] = wide ? [V2(-2.8, 1.9), V2(2.7, 2.1), V2(-2.6, -2.4), V2(2.8, -2.2), V2(0.1, -0.1)] : [V2(-2.8, 1.7), V2(2.6, 1.8), V2(-2.4, -2.0), V2(2.7, -1.9)]
    let lean: [(Float, Float)] = [(0.35, 2.2), (0.62, 5.2), (0.75, 3.8), (0.30, 5.6), (0.5, 0.8)]
    for (i, q) in at.enumerated() { b.append(Body(mesh: 0, mat: 60, ball: [(V3(), R)], pos: V3(c.c.x + q.x, c.c.y + q.y, i == 4 ? 7 : 2.8), rot: turn(lean[i].0, V3(-sin(lean[i].1), cos(lean[i].1), 0)) * turn(Float(i) * 1.7 + 0.6), seed: r.next(), tint: SIMD4(0, 0, 0, 1))) }
    settle(&b, t, w, steps: 420, slope: 0.0, damping: 0.95); return (m, b) },
  "bananas": Food(well: "fruit") { t, w, r in let c = t.well(w); let wide = big(t); let s: Float = wide ? 0.50 : 0.47; let m = (1...4).map { scan("bananas", $0, s) }; var b: [Body] = []
    for i in 0..<4 { b.append(Body(mesh: i, mat: 60, ball: [], pos: V3(c.c.x, c.c.y + (wide ? 0 : 0.35) + (Float(i) - 1.5) * (wide ? 1.9 : 1.62), 1.1 + 0.25 * Float(i % 2)), rot: turn(.pi / 2 + 0.05 * Float(i)), seed: r.next(), tint: SIMD4(1, 0, 0, 1))) }
    return (m, b) },
  "oranges": Food(well: "fruit") { t, w, r in let c = t.well(w); let wide = big(t); let R: Float = wide ? 2.62 : 2.42; let m = [orangeWhole(0, R), orangeWhole(1, R), orangeHalf(0, R), orangeHalf(1, R), orangeButton()]; var b: [Body] = []
    let at: [V3] = wide ? [V3(-2.7, 1.95, 0), V3(2.75, -1.85, 1), V3(2.5, 2.05, 2), V3(-2.45, -2.0, 3)] : [V3(-2.7, 1.6, 0), V3(2.75, -1.55, 1), V3(2.4, 1.75, 2), V3(-2.45, -1.7, 3)] // z is the mesh
    for q in at { let half = q.z > 1.5; let k = Int(q.z); b.append(Body(mesh: k, mat: 26, ball: [(V3(), R)], pos: V3(c.c.x + q.x, c.c.y + q.y, 2.9), rot: half ? turn(0.16, V3(k == 2 ? 1 : -0.6, k == 2 ? 0.5 : -1, 0)) * turn(Float(k)) : turn(k == 0 ? 0.55 : 1.0, V3(k == 0 ? -0.6 : 0.9, k == 0 ? -0.6 : -0.3, 0)), seed: r.next(), tint: SIMD4(R, half ? 1 : 0, Float(k % 2) * 4.1, 1))) }
    settle(&b, t, w, steps: 360, slope: 0.0, damping: 0.95)
    let caps = b.filter { $0.mesh < 2 }.map { Body(mesh: 4, mat: 32, ball: [], pos: $0.pos + $0.rot.act(V3(0, 0, R * 0.95 - 0.10)), rot: $0.rot, seed: 0.05) }; return (m, b + caps) },

  "rigatoni": Food(well: "starch") { t, w, r in let m = (0..<4).map(rigatone); var b = pile(m, 29, rod(3.9, 0.90, 5), scatter(t, w, big(t) ? 42 : 34, &r, spacing: 2.4, per: 0.8), &r); settle(&b, t, w, slope: 0.25); let c = t.well(w)
    return (m + [ladle(b, c.c, V2(c.b.x * 0.68, c.b.y * 0.70), tubes: [(V3(-1.6, 0, 0), V3(1.6, 0, 0))], 0.98)], b + [Body(mesh: m.count, mat: 41, ball: [], pos: V3(), rot: turn(0), seed: 0.4, tint: SIMD4(0.50, 0.050, 0.012, 1))]) },
  "macaroni": Food(well: "starch") { t, w, r in let m = [elbow(0)]; let ball: [(V3, Float)] = (-3...3).map { let a = Float($0) * 0.44; return (V3(sin(a) * 0.92, cos(a) * 0.92, 0), 0.40) }; var b = pile(m, 29, ball, scatter(t, w, big(t) ? 200 : 125, &r, spacing: 1.35, per: 0.7), &r); settle(&b, t, w, slope: big(t) ? 0.7 : 0.45); let c = t.well(w); func bend(_ a: Float) -> V3 { V3(sin(a) * 0.92, cos(a) * 0.92, 0) }
    return (m + [ladle(b, c.c, V2(c.b.x * 0.66, c.b.y * 0.68), tubes: [(bend(-1.3), bend(-0.45)), (bend(-0.45), bend(0.45)), (bend(0.45), bend(1.3))], 0.44, rough: 1.2)], b + [Body(mesh: 1, mat: 41, ball: [], pos: V3(), rot: turn(0), seed: 0.9, tint: SIMD4(0.50, 0.050, 0.012, 1))]) },
  "raisins": Food(well: "starch") { t, w, r in let m = (0..<6).map(raisin); var b = pile(m, 33, [(V3(-0.22, 0, 0), 0.40), (V3(0.22, 0, 0), 0.40)], scatter(t, w, big(t) ? 330 : 280, &r, spacing: 0.95), &r); settle(&b, t, w, slope: 0.3); return (m, b) },
]
