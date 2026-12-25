// Each food: a few meshes, then bodies dropped into its well. Every one is a line the business can be asked for.
import Foundation
import simd

struct Food { var well: String; var mat: UInt32; var build: (Tray, String, inout Random) -> ([Mesh], [Body]) }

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
func slab(_ b: V3, _ r: Float) -> [(V3, Float)] {
  let nx = max(1, Int(ceil((b.x - r) / (r * 0.95)))), ny = max(0, Int(ceil((b.y - r) / (r * 0.95)))); var o: [(V3, Float)] = []
  for i in -nx...nx { for j in -ny...ny { o.append((V3(Float(i) / Float(nx) * (b.x - r), ny == 0 ? 0 : Float(j) / Float(ny) * (b.y - r), 0), r)) } }; return o
}
func flat(_ r: inout Random, _ tilt: Float) -> simd_quatf { simd_quatf(angle: r.range(-tilt, tilt), axis: normalize(V3(r.range(-1, 1), r.range(-1, 1), 0.001))) * simd_quatf(angle: r.range(0, 2 * .pi), axis: V3(0, 0, 1)) }

func big(_ tray: Tray) -> Bool { tray.layout.width > 700 }

// ---------- meshes ----------
func pea(_ k: Int) -> Mesh { meshed(V3(repeating: -0.55), V3(repeating: 0.55), 0.045) { p in
  var d = length(p * V3(1, 1.03, 0.97)) - 0.42; let f = Float(k); d += 0.035 * smooth(0.45, 0.62, fbm(p * 3.2 + f * 7)) * (k % 3 == 0 ? 1 : 0.35); let q = p - V3(0, 0, 0.44); d += 0.05 * exp(-dot(q, q) / 0.012); return d } }
func kernelCorn(_ k: Int) -> Mesh { meshed(V3(-0.6, -0.65, -0.45), V3(0.6, 0.65, 0.45), 0.04) { p in
  let t = smooth(-0.55, 0.45, p.y); let hw = mixf(0.20, 0.43 + 0.02 * Float(k), t), hz = mixf(0.16, 0.27, t)
  var d = sdBox(V3(p.x / hw * 0.4, p.y, p.z / hz * 0.27), V3(0.4, 0.5, 0.27), 0.21) * 0.8; let q = p - V3(0, 0.42, 0.26); d += 0.05 * exp(-(q.x * q.x * 6 + q.y * q.y * 9 + q.z * q.z * 9)); return d + 0.02 * (noise(p * 4 + Float(k) * 5) - 0.5) } }
func carrotCoin(_ R: Float) -> Mesh { meshed(V3(-R - 0.2, -R - 0.2, -0.5), V3(R + 0.2, R + 0.2, 0.5), 0.05) { p in
  let wave = 0.055 * sin(p.x * 11); let a = atan2(p.y, p.x); return sdDisc(V3(p.x, p.y, p.z - wave), R + 0.05 * noise(V3(cos(a) * 2, sin(a) * 2, R * 9)) - 0.02 * sin(p.x * 11), 0.27, 0.09) * 0.8 } }
func cubeMesh(_ b: Float, _ k: Int) -> Mesh { meshed(V3(repeating: -b - 0.12), V3(repeating: b + 0.12), 0.05) { p in sdBox(p, V3(b, b * 0.94, b * 0.9), 0.09) + 0.04 * (noise(p * 2.4 + Float(k) * 3) - 0.5) } }
func beanMesh(_ len: Float, _ k: Int) -> Mesh { meshed(V3(-len / 2 - 0.15, -0.6, -0.5), V3(len / 2 + 0.15, 0.6, 0.5), 0.045) { p in
  var q = p; q.y -= 0.10 * cos(p.x * 1.6 + Float(k)) - 0.06; let r: Float = 0.31 + 0.03 * sin(p.x * 5.2 + Float(k) * 2); return max(length(V2(q.y, q.z * 1.12)) - r, abs(p.x) - len / 2) } }
func floret(_ k: Int) -> Mesh {
  var r = Random(900 + k * 17); var buds: [(V3, Float)] = [], stems: [(V3, V3, Float)] = []
  stems.append((V3(0, 0, -2.0), V3(0, 0, -0.6), 0.44)); let R: Float = 1.42 + 0.10 * Float(k % 3)
  for i in 0..<30 { // tight clusters over a dome
    let t = (Float(i) + 0.5) / 30; let el = acos(1 - t * 0.95), az = Float(i) * 2.39996 + r.range(-0.15, 0.15); let d = V3(sin(el) * cos(az), sin(el) * sin(az), cos(el) * 0.72)
    let c = d * (R * r.range(0.86, 1.05)) + V3(0, 0, -0.35); if i % 3 == 0 { stems.append((V3(0, 0, -0.9), c * 0.7, 0.16)) }; buds.append((c, r.range(0.33, 0.47)))
    for _ in 0..<3 { buds.append((c + r.dir() * r.range(0.22, 0.34) + V3(0, 0, 0.05), r.range(0.16, 0.24))) }
  }
  return meshed(V3(-2.3, -2.3, -2.2), V3(2.3, 2.3, 1.6), 0.036) { p in
    var b: Float = 9; for (c, q) in buds { let d = length(p - c) - q; b = smin(b, d, 0.06) }
    if b < 0.25 { b -= 0.07 * (noise(p * 6.5 + Float(k)) - 0.4) + 0.06 * (noise(p * 14) - 0.4) }
    var s: Float = 9; for (a, z, q) in stems { s = smin(s, sdCapsule(p, a, z, q), 0.16) }
    return smin(b, s, 0.05) * 0.8 }
}
func floretStem(_ k: Int) -> Mesh { meshed(V3(-0.7, -0.7, -2.2), V3(0.7, 0.7, -0.6), 0.05) { p in let q = V3(p.x, p.y, p.z); return max(length(V2(q.x, q.y)) - (0.48 + 0.10 * smooth(-1.2, -0.6, p.z) + 0.05 * noise(p * 2 + Float(k))), abs(p.z + 1.4) - 0.7) } }
func grape(_ k: Int) -> Mesh { let l = 1.14 + 0.05 * Float(k); return meshed(V3(-1.4, -1.2, -1.2), V3(1.4, 1.2, 1.2), 0.07) { p in var d = sdEllipsoid(p, V3(l, 0.93, 0.93)); let q = p - V3(l, 0, 0); d += 0.09 * exp(-dot(q, q) / 0.03); return d + 0.02 * (noise(p * 1.4 + Float(k) * 9) - 0.5) } }
func grapeStem() -> Mesh { meshed(V3(-0.2, -0.4, -0.4), V3(0.7, 0.4, 0.4), 0.035) { p in min(sdCapsule(p, V3(0, 0, 0), V3(0.5, 0.06, 0), 0.055), length(p - V3(0, 0, 0)) - 0.1) } }
func melonWedge(_ k: Int, _ s: Float) -> Mesh { // y runs from the rind to the tip
  let R: Float = 7.2 * s, a: Float = 0.50, th: Float = 0.78
  return meshed(V3(-4.2 * s, -0.3, -1.1), V3(4.2 * s, R + 0.3, 1.1), 0.065) { p in
    let q = V2(p.x, R - p.y); let r = length(q); let side = max(q.x * cos(a) - q.y * sin(a), -q.x * cos(a) - q.y * sin(a))
    let d2 = smax(r - R, side, 0.16); let w = V2(d2 + 0.12, abs(p.z) - th + 0.12); return (min(max(w.x, w.y), 0) + length(max(w, V2())) - 0.12 + 0.05 * (noise(p * 1.4 + Float(k) * 7) - 0.5)) * 0.9 } }
func seedMesh() -> Mesh { meshed(V3(-0.2, -0.3, -0.15), V3(0.2, 0.3, 0.15), 0.025) { p in sdEllipsoid(p, V3(0.115 * (1 - p.y * 1.1), 0.2, 0.075)) } }
func pineRing(_ k: Int) -> Mesh { let R: Float = 3.35, H: Float = 0.98; return meshed(V3(-3.7, -3.7, -0.8), V3(3.7, 3.7, 0.8), 0.06) { p in
  let a = atan2(p.y, p.x), l = length(V2(p.x, p.y)); let scallop = 0.10 * abs(sin(a * 9 + Float(k))) + 0.10 * noise(V3(cos(a) * 3, sin(a) * 3, Float(k)))
  let fib = 0.045 * noise(V3(a * 9, l * 0.8, Float(k) * 3)) * smooth(0.2, 0.5, abs(p.z)); let d = V2(max(l - R + scallop, H + 0.05 * noise(V3(a * 3, Float(k), 0)) - l) + 0.13, abs(p.z) - 0.52 + fib + 0.13)
  return (min(max(d.x, d.y), 0) + length(max(d, V2())) - 0.13) * 0.85 } }
func roundSlice(_ R: Float, _ h: Float, _ k: Int) -> Mesh { meshed(V3(-R - 0.3, -R - 0.3, -h - 0.2), V3(R + 0.3, R + 0.3, h + 0.2), 0.05) { p in let a = atan2(p.y, p.x); return sdDisc(p, R + 0.10 * (noise(V3(cos(a) * 1.5, sin(a) * 1.5, Float(k) * 5)) - 0.5), h, 0.07) } }
func grain(_ k: Int) -> Mesh { meshed(V3(-0.62, -0.25, -0.25), V3(0.62, 0.25, 0.25), 0.03) { p in var q = p; q.y -= 0.03 * p.x * p.x * Float(k % 3); return sdEllipsoid(q, V3(0.46 + 0.02 * Float(k), 0.155, 0.135)) + 0.02 * (noise(p * V3(3, 9, 9) + Float(k) * 7) - 0.5) } }
func rigatone(_ k: Int) -> Mesh { let L: Float = 1.95, R: Float = 0.88; return meshed(V3(-L - 0.2, -1.2, -1.2), V3(L + 0.2, 1.2, 1.2), 0.036) { p in
  var q = p; q.y -= 0.045 * p.x * p.x * (Float(k % 3) - 1); q.z *= 1 + 0.10 * Float(k % 2); let l = length(V2(q.y, q.z)), a = atan2(q.z, q.y); let rid = 0.05 * sin(a * 18 + p.x * 0.35)
  let d = V2(abs(l - R + 0.10) - 0.105 - (l > R - 0.1 ? rid : 0), abs(p.x) - L); return (min(max(d.x, d.y), 0) + length(max(d, V2())) - 0.015) * 0.75 } }
func elbow(_ k: Int) -> Mesh { let B: Float = 0.92, R: Float = 0.40; let span: Float = 1.45; return meshed(V3(-1.6, -0.75, -0.6), V3(1.6, 1.6, 0.6), 0.034) { p in
  let l = length(V2(p.x, p.y)); let a = atan2(p.x, p.y); let q = V2(l - B, p.z); let r = length(q); let d = V2(abs(r - R + 0.07) - 0.075, (abs(a) - span) * max(l, 0.3)); return (min(max(d.x, d.y), 0) + length(max(d, V2())) - 0.01) * 0.85 } }
func raisin(_ k: Int) -> Mesh { meshed(V3(-0.85, -0.6, -0.55), V3(0.85, 0.6, 0.55), 0.035) { p in sdEllipsoid(p, V3(0.66, 0.42, 0.36)) + 0.26 * abs(noise(p * V3(2.4, 4.6, 4.6) + Float(k) * 9) - 0.5) + 0.05 * abs(noise(p * 9 + Float(k)) - 0.5) } }
func potato(_ k: Int) -> Mesh { meshed(V3(-2.3, -1.9, -2.0), V3(2.3, 1.9, 0.6), 0.055) { p in
  let e = sdEllipsoid(p, V3(1.95, 1.45, 1.5)); let f = Float(k); let cutTop = p.z - 0.05; let cutSide = dot(p, normalize(V3(0.35 * sin(f * 2), 0.9, 0.15))) - 0.75 - 0.2 * Float(k % 2)
  return smax(smax(e, cutTop, 0.32), cutSide, 0.32) + 0.12 * (fbm(p * 1.5 + f * 5) - 0.45) } }
func patty(_ k: Int, _ R: Float) -> Mesh { meshed(V3(-R - 0.4, -R - 0.4, -1.0), V3(R + 0.4, R + 0.4, 1.0), 0.07) { p in let a = atan2(p.y, p.x); let e = 0.34 * (noise(V3(cos(a) * 2.3, sin(a) * 2.3, Float(k) * 4)) - 0.5) + 0.14 * (noise(V3(cos(a) * 7, sin(a) * 7, Float(k) * 4)) - 0.5)
  let dome = 0.10 * (1 - dot(V2(p.x, p.y), V2(p.x, p.y)) / (R * R)); return sdDisc(p, R + e, 0.62 + dome, 0.42) + 0.17 * (fbm(p * 1.5 + Float(k) * 6) - 0.45) } }
func frank(_ L: Float, _ k: Int) -> Mesh { meshed(V3(-L / 2 - 0.5, -2.0, -1.4), V3(L / 2 + 0.5, 2.0, 1.4), 0.07) { p in var q = p; let bend: Float = [0.010, -0.008, 0.013, -0.011][k % 4]; q.y -= bend * p.x * p.x - 0.2 * (bend > 0 ? 1 : -1); let r: Float = 1.12 + 0.03 * sin(p.x * 0.9 + Float(k)); var d = sdCapsule(q, V3(-L / 2 + r, 0, 0), V3(L / 2 - r, 0, 0), r); let e = abs(p.x) - L / 2; d += 0.10 * exp(-(e * e * 20 + (q.y * q.y + q.z * q.z) * 6)); return d } }
func fishStick(_ L: Float, _ k: Int) -> Mesh { meshed(V3(-L / 2 - 0.4, -1.5, -1.1), V3(L / 2 + 0.4, 1.5, 1.1), 0.06) { p in sdBox(p, V3(L / 2, 1.18, 0.74), 0.34) + 0.16 * (fbm(p * 1.8 + Float(k) * 8) - 0.45) - 0.05 * noise(p * 8 + Float(k)) } }
func hamSlice(_ k: Int, _ S: Float) -> Mesh { meshed(V3(-S - 0.4, -S - 0.4, -0.75), V3(S + 0.4, S + 0.4, 0.75), 0.065) { p in
  let sag = 0.24 * sin(p.x * 0.55 + Float(k) * 1.9) * cos(p.y * 0.42 + Float(k)) ; let b = V2(S * 0.96, S * 0.92); let e = sdRect(V2(p.x, p.y), b, 1.5) + 0.12 * (noise(V3(p.x, p.y, Float(k) * 4) * 0.9) - 0.5)
  let d = V2(e + 0.09, abs(p.z - sag) - 0.17 + 0.09); return (min(max(d.x, d.y), 0) + length(max(d, V2())) - 0.09) * 0.9 } }
/// A whole chicken wing seen from above: drumette, two-boned flat, tip.
let wingLine: [V3] = [V3(-2.9, -1.9, 0), V3(-0.35, 2.0, 0), V3(2.7, -1.05, 0), V3(4.45, 0.75, -0.1)]
func wing(_ k: Int, _ s: Float) -> Mesh {
  let f = Float(k) * 13.7; let flip: Float = k % 2 == 1 ? -1 : 1
  func limb(_ p: V3, _ a: V3, _ b: V3, _ r: (Float) -> Float) -> Float { let ba = b - a; let h = max(0, min(1, dot(p - a, ba) / dot(ba, ba))); return length(p - a - ba * h) - r(h) }
  return meshed(V3(-5.6, -3.6, -1.9) * s, V3(5.6, 3.6, 1.9) * s, 0.06) { P in
    var p = P / s; p.x *= flip; let L = wingLine
    var d = limb(p, L[0], L[1]) { 0.74 + 0.80 * exp(-pow(($0 - 0.16) / 0.36, 2)) - 0.06 * $0 }
    let across = normalize(V3(L[2].y - L[1].y, L[1].x - L[2].x, 0)) * 0.46
    let lean: (Float) -> Float = { 0.50 + 0.24 * exp(-pow(($0 - 0.45) / 0.36, 2)) }
    let flat = smin(limb(p, L[1] + across, L[2] + across * 0.7, lean), limb(p, L[1] - across, L[2] - across * 0.7, lean), 0.18)
    d = smin(d, flat, 0.55); d = smin(d, limb(p, L[2], L[3]) { 0.56 - 0.26 * $0 }, 0.45)
    // the web of skin in the crook of the elbow
    d = smin(d, sdEllipsoid(p - V3(-0.35, 0.45, -0.05), V3(1.7, 1.25, 0.45)), 0.6)
    let top = smooth(-0.6, 0.5, p.z); let wr = noise(V3(p.x * 3.0 + p.y * 1.2, p.y * 1.3, p.z * 1.5) + f)
    d += 0.13 * (wr - 0.5) * top + 0.13 * abs(noise(p * 2.6 + f) - 0.5) * 2 * top + 0.16 * (fbm(p * 1.1 + f, 3) - 0.45); return d * s * 0.8 } }
func orangeWedge() -> Mesh { let R: Float = 3.4; return roundSlice(R, 0.5, 3) }
func leaf(_ k: Int) -> Mesh { meshed(V3(-0.35, -0.2, -0.12), V3(0.35, 0.2, 0.12), 0.03) { p in let z = p.z - 0.25 * p.x * p.x; return max(sdEllipsoid(V3(p.x, p.y, z), V3(0.28, 0.13, 0.05)), -1) } }

func pile(_ meshes: [Mesh], _ mat: UInt32, _ ball: [(V3, Float)], _ at: [V3], _ r: inout Random, first: Int = 0, spin: Bool = true) -> [Body] {
  at.enumerated().map { i, p in Body(mesh: first + i % meshes.count, mat: mat, ball: ball, pos: p, rot: spin ? r.quat() : flat(&r, 0.25), seed: r.next()) } }

/// Chopped herb flecks laid on whatever is already there.
func flecks(_ bodies: [Body], _ mesh: Int, _ n: Int, _ r: inout Random, _ tray: Tray, _ name: String) -> [Body] {
  let tops = bodies.flatMap { b in b.ball.map { (b.pos + b.rot.act($0.0), $0.1) } }; let w = tray.well(name); var out: [Body] = []
  for _ in 0..<n { let q = w.c + V2(r.range(-1, 1), r.range(-1, 1)) * (w.b - 1.6); var z: Float = -1; for (c, rad) in tops { let d = length(V2(c.x, c.y) - q); if d < rad { z = max(z, c.z + sqrt(rad * rad - d * d)) } }
    if z > 0.5 { out.append(Body(mesh: mesh, mat: 31, ball: [], pos: V3(q.x, q.y, z + 0.03), rot: flat(&r, 0.5), seed: r.next())) } }
  return out
}

let foods: [String: Food] = [
  "peas": Food(well: "vegetable", mat: 17) { t, w, r in let m = (0..<4).map(pea); let n = big(t) ? 520 : 470; var b = pile(m, 17, [(V3(), 0.42)], scatter(t, w, n, &r, spacing: 0.86), &r); settle(&b, t, w, slope: 0.95); return (m, b) },
  "corn": Food(well: "vegetable", mat: 18) { t, w, r in let m = (0..<4).map(kernelCorn); var b = pile(m, 18, [(V3(0, -0.22, 0), 0.24), (V3(0.13, 0.2, 0), 0.29), (V3(-0.13, 0.2, 0), 0.29)], scatter(t, w, 560, &r, spacing: 0.86), &r); settle(&b, t, w, slope: 0.95); return (m, b) },
  "carrots": Food(well: "vegetable", mat: 19) { t, w, r in let m = [carrotCoin(1.25), carrotCoin(1.1), carrotCoin(1.36), carrotCoin(1.0)]; var b: [Body] = []; for (i, p) in scatter(t, w, big(t) ? 98 : 92, &r, spacing: 1.6).enumerated() { let R: Float = [1.25, 1.1, 1.36, 1.0][i % 4]; b.append(Body(mesh: i % 4, mat: 19, ball: disc(R, 0.31), pos: p, rot: flat(&r, 0.9), seed: r.next())) }; settle(&b, t, w, slope: 0.8); return (m, b) },
  "mixed": Food(well: "vegetable", mat: 17) { t, w, r in
    let m = [pea(0), pea(1), kernelCorn(0), kernelCorn(1), cubeMesh(0.44, 0), cubeMesh(0.42, 1), beanMesh(1.9, 0), beanMesh(1.6, 1)]; var b: [Body] = []
    for p in scatter(t, w, 460, &r, spacing: 0.92) { let k = r.next()
      if k < 0.28 { b.append(Body(mesh: Int(r.range(0, 2)), mat: 17, ball: [(V3(), 0.42)], pos: p, rot: r.quat(), seed: r.next(), heavy: 5)) }
      else if k < 0.56 { b.append(Body(mesh: 2 + Int(r.range(0, 2)), mat: 18, ball: [(V3(0, -0.22, 0), 0.24), (V3(0.13, 0.2, 0), 0.29), (V3(-0.13, 0.2, 0), 0.29)], pos: p, rot: r.quat(), seed: r.next())) }
      else if k < 0.84 { var c: [(V3, Float)] = []; for a in 0..<8 { c.append((V3(a & 1 == 0 ? -0.2 : 0.2, a & 2 == 0 ? -0.2 : 0.2, a & 4 == 0 ? -0.18 : 0.18), 0.25)) }; b.append(Body(mesh: 4 + Int(r.range(0, 2)), mat: 45, ball: c, pos: p, rot: r.quat(), seed: r.next(), tint: SIMD4(0.96, 0.36, 0.03, 1))) }
      else { b.append(Body(mesh: 6 + Int(r.range(0, 2)), mat: 20, ball: rod(1.8, 0.31, 5), pos: p, rot: r.quat(), seed: r.next())) } }
    settle(&b, t, w, slope: 0.95); return (m, b) },
  "broccoli": Food(well: "vegetable", mat: 16) { t, w, r in
    let m = (0..<4).map(floret) + (0..<4).map(floretStem); let c = t.well(w); let wide = big(t); var b: [Body] = []
    let ball: [(V3, Float)] = [(V3(0, 0, -0.1), 1.25), (V3(0.9, 0, -0.35), 0.8), (V3(-0.9, 0, -0.35), 0.8), (V3(0, 0.9, -0.35), 0.8), (V3(0, -0.9, -0.35), 0.8), (V3(0, 0, -1.6), 0.42)]
    let rows = 5 // staggered, so it reads as a scoop and not a grid
    for j in 0..<rows { let cols = wide ? (j % 2 == 0 ? 3 : 4) : (j % 2 == 0 ? 3 : 2); for i in 0..<cols { let x = (Float(i) / Float(cols - 1) - 0.5) * 2 * (c.b.x - (cols == 4 ? 1.7 : cols == 2 ? 2.7 : 2.0)) + r.range(-0.3, 0.3), y = (Float(j) / Float(rows - 1) - 0.5) * 2 * (c.b.y - 1.95) + r.range(-0.3, 0.3)
      let loose = (i * 7 + j * 5) % 4 == 1; let az = r.range(0, 6.28); let tilt = simd_quatf(angle: loose ? r.range(1.25, 1.6) : r.range(0.05, 0.6), axis: V3(cos(az), sin(az), 0)) * simd_quatf(angle: r.range(0, 6), axis: V3(0, 0, 1))
      b.append(Body(mesh: (i + j * 3) % 4, mat: 16, ball: ball, pos: V3(c.c.x + x, c.c.y + y, 2.4 + Float((i + j) % 2) * 1.6), rot: tilt, seed: r.next())) } }
    settle(&b, t, w, steps: 360, slope: 0.1, pinned: true); let s = b.map { Body(mesh: $0.mesh + 4, mat: 32, ball: [], pos: $0.pos, rot: $0.rot, seed: $0.seed) }; return (m, b + s) },
  "grapes": Food(well: "fruit", mat: 23) { t, w, r in let m = (0..<3).map(grape) + [grapeStem()]; var b = pile(Array(m[0..<3]), 23, [(V3(-0.22, 0, 0), 0.94), (V3(0.22, 0, 0), 0.94)], scatter(t, w, big(t) ? 60 : 50, &r, spacing: 2.0, per: 0.7), &r); settle(&b, t, w, slope: 0.6)
    let s = b.enumerated().filter { $0.offset % 4 == 1 }.map { Body(mesh: 3, mat: 32, ball: [], pos: $0.element.pos + $0.element.rot.act(V3(1.05, 0, 0)), rot: $0.element.rot, seed: 0.3) }; return (m, b + s) },
  "watermelon": Food(well: "fruit", mat: 21) { t, w, r in let c = t.well(w); let k: Float = big(t) ? 0.96 : 0.92; let m = (0..<3).map { melonWedge($0, k) } + [seedMesh()]; var b: [Body] = []; let n = 5
    var ball: [(V3, Float)] = []; for j in 0..<6 { let y = 0.85 + Float(j) * 1.05 * k; let half: Float = max(0, (7.2 * k - y) * 0.52 - 0.8); let q = max(1, Int(half / 0.8)); for i in -q...q { ball.append((V3(Float(i) / Float(q) * half, y, 0), 0.76)) } }
    for i in 0..<n { let x = (Float(i) / Float(n - 1) - 0.5) * 2 * (c.b.x - 3.4); let up = i % 2 == 0; let turn = simd_quatf(angle: (up ? 0 : Float.pi) + r.range(-0.16, 0.16), axis: V3(0, 0, 1)); let lean = simd_quatf(angle: r.range(0.18, 0.34) * (up ? 1 : -1), axis: V3(0, 1, 0))
      b.append(Body(mesh: i % 3, mat: 21, ball: ball, pos: V3(c.c.x + x, c.c.y + (up ? -1 : 1) * 3.5 * k, 2.2 + Float(i) * 1.3), rot: lean * turn, seed: r.next())) }
    settle(&b, t, w, steps: 520, slope: 0.05, inset: 0.0, damping: 0.97); var s: [Body] = []
    for v in b { for _ in 0..<13 { let y = r.range(2.2, 5.6) * k, x = r.range(-1, 1) * ((7.2 * k - y) * 0.52 - 0.35); for side: Float in [1, -1] { let p = V3(x, y, side * 0.76); let q = v.rot * simd_quatf(angle: r.range(-0.5, 0.5) + atan2(x, 7.2 * k - y), axis: V3(0, 0, 1)); s.append(Body(mesh: 3, mat: 22, ball: [], pos: v.pos + v.rot.act(p), rot: q, seed: r.next())) } } }
    return (m, b + s) },
  "kiwi": Food(well: "fruit", mat: 25) { t, w, r in let c = t.well(w); let m = (0..<4).map { roundSlice(2.35, 0.40, $0) }; var b: [Body] = []; let rows = big(t) ? 3 : 3, cols = big(t) ? 6 : 5
    for j in 0..<rows { for i in 0..<cols { let x = (Float(i) / Float(cols - 1) - 0.5) * 2 * (c.b.x - 2.9) + (j == 1 ? 0.6 : -0.1), y = (Float(j) / Float(rows - 1) - 0.5) * 2 * (c.b.y - 2.9); b.append(Body(mesh: (i + j) % 4, mat: 25, ball: disc(2.35, 0.41, rings: 2), pos: V3(c.c.x + x, c.c.y + y, 1.0 + Float(i) * 0.9 + Float(j == 1 ? 6 : 0) + r.range(0, 0.3)), rot: simd_quatf(angle: -0.32, axis: V3(0, 1, 0)) * flat(&r, 0.1), seed: r.next())) } }
    settle(&b, t, w, steps: 520, slope: 0.05, damping: 0.96); return (m, b) },
  "oranges": Food(well: "fruit", mat: 26) { t, w, r in let c = t.well(w); let R: Float = 3.4; let m = (0..<3).map { roundSlice(R, 0.42, $0 + 4) }; var b: [Body] = []; let cols = big(t) ? 5 : 3
    for j in 0..<2 { for i in 0..<cols { let x = (Float(i) / Float(cols - 1) - 0.5) * 2 * (c.b.x - 3.9), y = (Float(j) - 0.5) * 2 * (c.b.y - 3.9); b.append(Body(mesh: (i + j) % 3, mat: 26, ball: disc(R, 0.43, rings: 3), pos: V3(c.c.x + x, c.c.y + y, 1.0 + Float(i) * 0.9 + Float(j) * 4), rot: simd_quatf(angle: -0.3, axis: V3(0, 1, 0)) * flat(&r, 0.08), seed: r.next())) } }
    settle(&b, t, w, steps: 520, slope: 0.05, damping: 0.96); return (m, b) },
  "pineapple": Food(well: "fruit", mat: 24) { t, w, r in let c = t.well(w); let m = (0..<3).map(pineRing); var b: [Body] = []; let cols = big(t) ? 4 : 3
    var ball: [(V3, Float)] = []; for rad: Float in [1.5, 2.2, 2.8] { let n = Int(rad * 8); for i in 0..<n { let a = Float(i) / Float(n) * 2 * .pi; ball.append((V3(cos(a) * rad, sin(a) * rad, 0), 0.52)) } }
    for j in 0..<2 { for i in 0..<cols { let x = (Float(i) / Float(cols - 1) - 0.5) * 2 * (c.b.x - 3.9), y = (Float(j) - 0.5) * 2 * (c.b.y - 3.9); b.append(Body(mesh: (i + j) % 3, mat: 24, ball: ball, pos: V3(c.c.x + x, c.c.y + y, 1.0 + Float(i) * 1.1 + Float(j) * 4.5), rot: simd_quatf(angle: -0.3, axis: V3(0, 1, 0)) * flat(&r, 0.08), seed: r.next())) } }
    settle(&b, t, w, steps: 520, slope: 0.05, damping: 0.96); return (m, b) },
  "rice": Food(well: "starch", mat: 28) { t, w, r in let m = (0..<6).map(grain); let n = big(t) ? 3900 : 3300; var b = pile(m, 28, [(V3(-0.28, 0, 0), 0.115), (V3(-0.1, 0, 0), 0.145), (V3(0.1, 0, 0), 0.145), (V3(0.28, 0, 0), 0.115)], scatter(t, w, n, &r, spacing: 0.52, per: 0.6), &r); settle(&b, t, w, steps: 330, slope: 1.0); return (m, b) },
  "rigatoni": Food(well: "starch", mat: 29) { t, w, r in let m = (0..<4).map(rigatone) + [leaf(0)]; var b = pile(Array(m[0..<4]), 29, rod(3.9, 0.90, 5), scatter(t, w, big(t) ? 42 : 32, &r, spacing: 2.4, per: 0.8), &r); settle(&b, t, w, slope: 0.25); return (m, b + flecks(b, 4, 60, &r, t, w)) },
  "potatoes": Food(well: "starch", mat: 30) { t, w, r in let m = (0..<4).map(potato) + [leaf(0)]; var b = pile(Array(m[0..<4]), 30, [(V3(0.75, 0, -0.45), 0.75), (V3(-0.75, 0, -0.45), 0.75), (V3(0, 0.5, -0.5), 0.75), (V3(0, -0.5, -0.5), 0.75), (V3(0, 0, -0.75), 0.75)], scatter(t, w, big(t) ? 44 : 34, &r, spacing: 2.6, per: 0.8), &r); settle(&b, t, w, slope: 0.3); return (m, b + flecks(b, 4, 90, &r, t, w)) },
  "macaroni": Food(well: "starch", mat: 29) { t, w, r in let m = [elbow(0), leaf(0)]; let ball: [(V3, Float)] = (-3...3).map { let a = Float($0) * 0.44; return (V3(sin(a) * 0.92, cos(a) * 0.92, 0), 0.40) }; var b = pile([m[0]], 29, ball, scatter(t, w, big(t) ? 200 : 165, &r, spacing: 1.35, per: 0.7), &r); settle(&b, t, w, slope: 0.7); return (m, b + flecks(b, 1, 60, &r, t, w)) },
  "patties": Food(well: "protein", mat: 10) { t, w, r in let c = t.well(w); let wide = big(t); let R: Float = wide ? 4.35 : 4.0; let m = (0..<3).map { patty($0, R) } + [leaf(0)]; var b: [Body] = []
    let at: [V2] = wide ? [V2(-3.3, 1.35), V2(0.1, -0.35), V2(3.4, -1.3)] : [V2(-2.7, 2.75), V2(0.35, 0.1), V2(2.5, -2.8)]
    for (i, q) in at.enumerated() { b.append(Body(mesh: i, mat: 10, ball: disc(R, 0.66, rings: 3), pos: V3(c.c.x + q.x, c.c.y + q.y, 1.5 + Float(i) * 1.8), rot: flat(&r, 0.05) , seed: r.next())) }
    settle(&b, t, w, steps: 420, slope: 0.0, damping: 0.95, pinned: true); return (m, b + flecks(b, 3, 34, &r, t, w)) },
  "franks": Food(well: "protein", mat: 11) { t, w, r in let c = t.well(w); let wide = big(t); let L: Float = wide ? 13.2 : 11.8; let m = (0..<4).map { frank(L, $0) }; var b: [Body] = []; let n = 5
    for i in 0..<n + 2 { let up = i >= n; let y = up ? (Float(i - n) - 0.5) * 3.6 : (Float(i) / Float(n - 1) - 0.5) * 2 * (c.b.y - 1.9); b.append(Body(mesh: i % 4, mat: 11, ball: rod(L, 1.12, 9), pos: V3(c.c.x + r.range(-0.3, 0.3), c.c.y + y, up ? 4.6 : 1.6), rot: simd_quatf(angle: (up ? (i % 2 == 0 ? 0.42 : 0.30) : r.range(-0.05, 0.05)), axis: V3(0, 0, 1)) * simd_quatf(angle: r.range(0, 6), axis: V3(1, 0, 0)), seed: r.next())) }
    settle(&b, t, w, steps: 520, slope: 0.0, damping: 0.95); return (m, b) },
  "fish": Food(well: "protein", mat: 12) { t, w, r in let c = t.well(w); let wide = big(t); let L: Float = wide ? 9.6 : 10.4; let m = (0..<4).map { fishStick(L, $0) }; var b: [Body] = []; let n = wide ? 6 : 5
    for i in 0..<n { let x = (Float(i) / Float(n - 1) - 0.5) * 2 * (c.b.x - 1.95); b.append(Body(mesh: i % 4, mat: 12, ball: slab(V3(L / 2, 1.18, 0.74), 0.74), pos: V3(c.c.x + x, c.c.y + [0.7, -0.5, 0.45, -0.8, 0.5, -0.3][i], 1.2), rot: simd_quatf(angle: .pi / 2 + [0.05, -0.04, 0.03, -0.06, 0.04, 0.02][i], axis: V3(0, 0, 1)), seed: r.next())) }
    let over: [V3] = wide ? [V3(-3.0, 0.4, 1.02), V3(0.4, -0.3, 0.92), V3(3.6, 0.3, 1.10)] : [V3(-1.7, 0.6, 0.94), V3(1.9, -0.5, 1.06)] // z is the turn
    for (i, q) in over.enumerated() { b.append(Body(mesh: (i + 1) % 4, mat: 12, ball: slab(V3(L / 2, 1.18, 0.74), 0.74), pos: V3(c.c.x + q.x, c.c.y + q.y, 3.2), rot: simd_quatf(angle: q.z, axis: V3(0, 0, 1)), seed: r.next())) }
    settle(&b, t, w, steps: 420, slope: 0.0, damping: 0.95, pinned: true); return (m, b) },
  "raisins": Food(well: "starch", mat: 33) { t, w, r in let m = (0..<4).map(raisin); var b = pile(m, 33, [(V3(-0.22, 0, 0), 0.42), (V3(0.22, 0, 0), 0.42)], scatter(t, w, big(t) ? 330 : 280, &r, spacing: 0.95), &r); settle(&b, t, w, slope: 0.3); return (m, b) },
  "ham": Food(well: "protein", mat: 13) { t, w, r in let c = t.well(w); let wide = big(t); let S: Float = wide ? 4.5 : 4.1; let m = (0..<4).map { hamSlice($0, S) }; var b: [Body] = []; let n = wide ? 6 : 5
    for i in 0..<n { let u = Float(i) / Float(n - 1) - 0.5; let y = wide ? (c.b.y - S - 0.7) * 1.2 : (c.b.y - S - 0.6) * 2; b.append(Body(mesh: i % 4, mat: 13, ball: slab(V3(S * 0.94, S * 0.90, 0.2), 0.36), pos: V3(c.c.x + u * 2 * (c.b.x - S - 0.55), c.c.y - u * y, 1.2 + Float(i) * 1.0), rot: simd_quatf(angle: -0.12, axis: V3(0, 1, 0)) * simd_quatf(angle: -u * 0.34 + r.range(-0.05, 0.05), axis: V3(0, 0, 1)), seed: r.next(), tint: SIMD4(S * 0.96, 0, 0, 1))) }
    settle(&b, t, w, steps: 420, slope: 0.0, damping: 0.95, pinned: true); return (m, b + flecks(b, 0, 0, &r, t, w)) },
  "wings": Food(well: "protein", mat: 15) { t, w, r in let c = t.well(w); let wide = big(t); let s: Float = wide ? 0.98 : 0.92; let m = (0..<4).map { wing($0, s) } + [leaf(0)]; var b: [Body] = []
    let L = wingLine; let raw: [(V3, Float)] = [(L[0], 1.15), (L[0] * 0.65 + L[1] * 0.35, 1.3), (L[0] * 0.3 + L[1] * 0.7, 1.0), (L[1], 0.95), (L[1] * 0.6 + L[2] * 0.4, 1.0), (L[1] * 0.2 + L[2] * 0.8, 0.95), (L[2], 0.7), (L[3], 0.3)]
    let spots: [V3] = wide ? [V3(-3.6, 3.0, 0.15), V3(3.4, 3.2, -0.2), V3(-3.3, -2.9, 3.0), V3(3.6, -2.7, 3.3), V3(0.1, 0.2, 0.5)] : [V3(-1.6, 4.2, 0.1), V3(2.2, 1.5, -0.35), V3(-2.2, -0.9, 3.0), V3(1.6, -4.1, 3.2), V3(-1.9, -4.3, 0.3)] // z is the turn
    for (i, q) in spots.enumerated() { b.append(Body(mesh: i % 4, mat: 15, ball: raw.map { (V3($0.0.x * (i % 4 % 2 == 1 ? -s : s), $0.0.y * s, 0), $0.1 * s) }, pos: V3(c.c.x + q.x, c.c.y + q.y, 1.6 + Float(i) * 1.3), rot: simd_quatf(angle: q.z, axis: V3(0, 0, 1)), seed: r.next())) }
    settle(&b, t, w, steps: 420, slope: 0.0, damping: 0.95, pinned: true); return (m, b + flecks(b, 4, 26, &r, t, w)) },
]
