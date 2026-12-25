// Shapes for the goods and the shelf. Centimeters; x right, y up, z toward the shopper. Every item stands on y = 0, front facing +z.
import Foundation
import simd

typealias V2 = SIMD2<Float>
typealias V3 = SIMD3<Float>
typealias V4 = SIMD4<Float>

struct Random {
  var s: UInt64
  init(_ seed: Int) { s = UInt64(bitPattern: Int64(seed &+ 77)) &* 0x9E3779B97F4A7C15 | 1; for _ in 0..<6 { _ = next() } }
  mutating func next() -> Float { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return Float(s >> 40) / Float(1 << 24) }
  mutating func range(_ a: Float, _ b: Float) -> Float { a + (b - a) * next() }
}

struct Mat { var color = V4(1, 1, 1, 1); var rough: Float = 0.4, spec: Float = 0.04, bump: Float = 0, scale: Float = 1; var tex: Int32 = -1, kind: Int32 = 0, planar: Int32 = 0; var glow: Float = 0; var box = V4() }
struct Mesh { var p: [V3] = [], n: [V3] = [], uv: [V2] = [], i: [UInt32] = [] }
struct Part { var mesh: Int; var mat: Int }
struct Item { var parts: [Part]; var w: Float; var h: Float; var d: Float }

var meshes: [Mesh] = []
var mats: [Mat] = []
let labelNames = try! JSONDecoder().decode([String].self, from: try! Data(contentsOf: labelDir.appendingPathComponent("labels.json")))
func tile(_ n: String) -> Int32 { guard let i = labelNames.firstIndex(of: n) else { fatalError("no wrapper \(n)") }; return Int32(i) }
func add(_ m: Mesh) -> Int { meshes.append(m); return meshes.count - 1 }
func mat(_ m: Mat) -> Int { mats.append(m); return mats.count - 1 }
/// Color strength for everything mixed after it is set. Stock steps back a little; featured items and the case keep full color.
var strength: Float = 1
func hex(_ v: UInt32) -> V4 { let c = pure(v); let g = 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z; return V4(g + (c.x - g) * strength, g + (c.y - g) * strength, g + (c.z - g) * strength, 1) }
func pure(_ v: UInt32) -> V4 { func l(_ c: UInt32) -> Float { let s = Float(c & 255) / 255; return s <= 0.04045 ? s / 12.92 : pow((s + 0.055) / 1.055, 2.4) }; return V4(l(v >> 16), l(v >> 8), l(v), 1) }

let steel = mat(Mat(color: V4(0.80, 0.80, 0.81, 1), rough: 0.27, kind: 1))
let brass = mat(Mat(color: V4(0.90, 0.74, 0.42, 1), rough: 0.28, kind: 1))
func paint(_ c: UInt32, _ rough: Float = 0.34, spec: Float = 0.045, bump: Float = 0, scale: Float = 1) -> Int { mat(Mat(color: hex(c), rough: rough, spec: spec, bump: bump, scale: scale)) }
func wrap(_ t: String, _ rough: Float = 0.42, bump: Float = 0.02, scale: Float = 0.7) -> Int { mat(Mat(color: V4(0.8, 0.8, 0.8, 1), rough: rough, spec: 0.045, bump: bump, scale: scale, tex: tile(t))) }
func liquid(_ c: UInt32, _ depth: Float) -> Int { mat(Mat(color: hex(c), scale: depth, kind: 2)) }

/// A point on a rounded rectangle of half size a by b, corner c, at fraction t of the way round, starting at the back.
func outline(_ t: Float, _ a: Float, _ b: Float, _ c: Float) -> (V2, V2) {
  let c = min(c, min(a, b)), A = a - c, B = b - c, q = Float.pi / 2 * c; let total = 4 * (A + B) + 4 * q; var s = (t - floor(t)) * total
  // back middle, to the left side, front, right side, back again (seen from the front, u runs left to right across the face)
  let legs: [(Float, (Float) -> (V2, V2))] = [
    (A, { k in (V2(-A * k, -b), V2(0, -1)) }), (q, { k in let g = Float.pi / 2 * k; return (V2(-A - c * sin(g), -B - c * cos(g)), V2(-sin(g), -cos(g))) }),
    (2 * B, { k in (V2(-a, -B + 2 * B * k), V2(-1, 0)) }), (q, { k in let g = Float.pi / 2 * k; return (V2(-A - c * cos(g), B + c * sin(g)), V2(-cos(g), sin(g))) }),
    (2 * A, { k in (V2(-A + 2 * A * k, b), V2(0, 1)) }), (q, { k in let g = Float.pi / 2 * k; return (V2(A + c * sin(g), B + c * cos(g)), V2(sin(g), cos(g))) }),
    (2 * B, { k in (V2(a, B - 2 * B * k), V2(1, 0)) }), (q, { k in let g = Float.pi / 2 * k; return (V2(A + c * cos(g), -B - c * sin(g)), V2(cos(g), -sin(g))) }),
    (A, { k in (V2(A - A * k, -b), V2(0, -1)) })]
  for (len, f) in legs { if s <= len || len == A && s < len + 1e-4 { return f(len < 1e-6 ? 0 : max(0, min(1, s / len))) }; s -= len }
  return (V2(0, -b), V2(0, -1))
}
/// Carries an outline up a profile of (inset, height). Sharp turns in the profile stay sharp.
func loft(_ a: Float, _ b: Float, _ c: Float, _ prof: [V2], segs: Int = 72, v0: Float? = nil, v1: Float? = nil) -> Mesh {
  var m = Mesh(); let lo = v0 ?? prof.map(\.y).min()!, hi = v1 ?? prof.map(\.y).max()!
  // spread segments so corners and the straight sides both stay smooth
  let us = (0...segs).map { Float($0) / Float(segs) }
  func normal(_ k: Int) -> V2 { let d = prof[k + 1] - prof[k]; let l = length(d); return l < 1e-7 ? V2(1, 0) : V2(d.y, d.x) / l } // outward, up
  for k in 0..<prof.count - 1 {
    let n = normal(k); var n0 = n, n1 = n
    if k > 0, dot(normal(k - 1), n) > 0.72 { n0 = normalize(normal(k - 1) + n) }
    if k < prof.count - 2, dot(normal(k + 1), n) > 0.72 { n1 = normalize(normal(k + 1) + n) }
    let base = UInt32(m.p.count)
    for (pr, nn) in [(prof[k], n0), (prof[k + 1], n1)] { for u in us { let ins = pr.x; let (q, d) = outline(u, max(0.001, a - ins), max(0.001, b - ins), max(0.001, c - ins * (c >= min(a, b) - 1e-4 ? 1 : 0.6))); m.p.append(V3(q.x, pr.y, q.y)); m.n.append(normalize(V3(d.x * nn.x, nn.y, d.y * nn.x))); m.uv.append(V2(u, 1 - (pr.y - lo) / (hi - lo))) } }
    let w = UInt32(us.count); for i in 0..<UInt32(segs) { m.i += [base + i, base + i + 1, base + w + i + 1, base + i, base + w + i + 1, base + w + i] }
  }
  return m
}
func joined(_ list: [(Mesh, V3)]) -> Mesh { var o = Mesh(); for (m, t) in list { let b = UInt32(o.p.count); o.p += m.p.map { $0 + t }; o.n += m.n; o.uv += m.uv; o.i += m.i.map { $0 + b } }; return o }

// ---------- tins ----------
/// A tin of any outline: printed body, seamed rims, sunken ribbed lid.
func tin(_ a: Float, _ b: Float, _ c: Float, _ h: Float, _ label: String, taper: Float = 0, lid: Int? = nil, pull: Bool = false, ribs: Float = 0, bare: Float = 0) -> Item {
  let e: Float = 0.24
  // ribs: how deep the rings pressed into the wall are; bare: steel left showing above and below the paper
  let lo = 0.42 + bare, hi = h - 0.42 - bare
  func wall(_ y0: Float, _ y1: Float, _ out: Float) -> [V2] { let n = max(8, Int((y1 - y0) / 0.09)); return (0...n).map { k in let y = y0 + (y1 - y0) * Float(k) / Float(n); let edge = min(1, min(y - 0.42, h - 0.42 - y) / 1.1); return V2(ribs * max(0, edge) * (0.5 - 0.5 * cos(y * 2 * .pi / 0.92)) - out, y) } }
  let body = loft(a - 0.06, b - 0.06, c, ribs > 0 ? wall(lo, hi, 0) : [V2(taper, 0.42), V2(taper * 0.5, h * 0.5), V2(0, h - 0.42)], segs: 96, v0: lo, v1: hi)
  let m = min(a, b)
  let foot = loft(a, b, c, [V2(taper + 0.5, 0.16), V2(taper + 0.2, 0.02), V2(taper + 0.02, 0.05), V2(taper - 0.02, 0.22), V2(taper + 0.04, 0.38), V2(taper + 0.1, 0.46)], segs: 96)
  var top: [V2] = [V2(0.1, h - 0.46), V2(0.04, h - 0.38), V2(-0.03, h - 0.2), V2(0, h - 0.05), V2(0.08, h), V2(0.18, h - 0.02), V2(0.22, h - 0.14), V2(e, h - 0.42), V2(e + 0.16, h - 0.5)]
  for k in 1...5 { let t = 0.45 + (m - 0.9) * Float(k) / 6; top += [V2(t, h - 0.46), V2(t + 0.12, h - 0.38), V2(t + 0.24, h - 0.46)] }
  top.append(V2(m - 0.02, h - 0.46))
  let l = lid ?? steel; var parts = [Part(mesh: add(body), mat: wrap(label, 0.3, bump: 0.012, scale: 0.5)), Part(mesh: add(foot), mat: l), Part(mesh: add(loft(a, b, c, top, segs: 96)), mat: l)]
  if bare > 0 { parts.append(Part(mesh: add(loft(a - 0.08, b - 0.08, c, wall(0.42, lo + 0.1, 0), segs: 96)), mat: l)); parts.append(Part(mesh: add(loft(a - 0.08, b - 0.08, c, wall(hi - 0.1, h - 0.42, 0), segs: 96)), mat: l)) }
  if pull { let ring = loft(0.8, 1.25, 0.8, [V2(0.05, h - 0.3), V2(0, h - 0.24), V2(0.1, h - 0.18), V2(0.34, h - 0.2), V2(0.4, h - 0.3)], segs: 32); parts.append(Part(mesh: add(ring), mat: l)) }
  return Item(parts: parts, w: 2 * a, h: h, d: 2 * b)
}
func can(_ r: Float, _ h: Float, _ label: String, lid: Int? = nil, pull: Bool = false, ribs: Float = 0, bare: Float = 0) -> Item { tin(r, r, r, h, label, lid: lid, pull: pull, ribs: ribs, bare: bare) }

// ---------- boxes, tubs and cups ----------
func carton(_ w: Float, _ h: Float, _ d: Float, _ label: String, top: UInt32, rough: Float = 0.36) -> Item {
  let e: Float = 0.12
  let side = loft(w / 2, d / 2, 0.14, [V2(0.05, 0), V2(0, e), V2(-0.06, h * 0.5), V2(0, h - e), V2(0.05, h - 0.02)], segs: 200, v0: 0, v1: h)
  let cap = loft(w / 2, d / 2, 0.14, [V2(0.02, h - 0.05), V2(0.1, h), V2(min(w, d) / 2 - 0.01, h + 0.02)], segs: 60)
  return Item(parts: [Part(mesh: add(side), mat: wrap(label, rough, bump: 0.03, scale: 0.22)), Part(mesh: add(cap), mat: paint(top, 0.45))], w: w, h: h, d: d)
}
func kraft(_ w: Float, _ h: Float, _ d: Float) -> Item {
  let side = loft(w / 2, d / 2, 0.3, [V2(0.1, 0), V2(0, 0.25), V2(-0.05, h * 0.5), V2(0, h - 0.25), V2(0.1, h)], segs: 200)
  let cap = loft(w / 2, d / 2, 0.3, [V2(0.05, h - 0.1), V2(0.2, h), V2(min(w, d) / 2 - 0.01, h)], segs: 60)
  let k = mat(Mat(color: hex(0xc99a62), rough: 0.85, spec: 0.03, bump: 0.05, scale: 0.35, kind: 5)); let tw = min(2.6, w * 0.22)
  let tape = loft(tw / 2, d / 2 + 0.05, 0.3, [V2(0, h - min(5.5, h * 0.22)), V2(0, h - 0.2), V2(0.1, h + 0.04), V2(tw / 2 - 0.01, h + 0.05)], segs: 40)
  return Item(parts: [Part(mesh: add(side), mat: k), Part(mesh: add(cap), mat: k), Part(mesh: add(tape), mat: paint(0xe3c189, 0.18, spec: 0.06))], w: w, h: h, d: d)
}
func cup(_ r: Float, _ h: Float, _ label: String, lid: UInt32) -> Item {
  let t: Float = r * 0.2
  let body = loft(r, r, r, [V2(t + 0.2, 0.05), V2(t, 0.3), V2(0.1, h - 0.7), V2(0.05, h - 0.5)], v0: 0.2, v1: h - 0.5)
  let top = loft(r, r, r, [V2(0.1, h - 0.6), V2(-0.12, h - 0.45), V2(-0.16, h - 0.25), V2(-0.05, h - 0.1), V2(0.2, h - 0.08), V2(0.4, h - 0.16), V2(r - 0.01, h - 0.12)])
  return Item(parts: [Part(mesh: add(body), mat: wrap(label, 0.4)), Part(mesh: add(top), mat: paint(lid, 0.3, bump: 0.03, scale: 1.2))], w: 2 * r + 0.3, h: h, d: 2 * r + 0.3)
}
func canister(_ r: Float, _ h: Float, _ label: String, lid: UInt32) -> Item {
  let body = loft(r, r, r, [V2(0.12, 0.05), V2(0, 0.25), V2(0, h - 1.7)], v0: 0, v1: h - 1.7)
  var pr: [V2] = [V2(0, h - 1.8), V2(-0.14, h - 1.7), V2(-0.16, h - 0.3), V2(-0.05, h - 0.06), V2(0.12, h), V2(0.5, h), V2(0.7, h - 0.2)]; pr.append(V2(r - 0.01, h - 0.2))
  return Item(parts: [Part(mesh: add(body), mat: wrap(label, 0.3)), Part(mesh: add(loft(r, r, r, pr)), mat: paint(lid, 0.3))], w: 2 * r + 0.3, h: h, d: 2 * r + 0.3)
}
func tub(_ a: Float, _ b: Float, _ h: Float, _ label: String, lid: UInt32) -> Item {
  let body = loft(a, b, 1.6, [V2(0.75, 0), V2(0.55, 0.3), V2(0.12, h - 1.6)], segs: 120, v0: 0, v1: h - 1.6)
  let top = loft(a, b, 1.7, [V2(0.05, h - 1.7), V2(-0.12, h - 1.6), V2(-0.14, h - 0.35), V2(0.02, h - 0.04), V2(0.3, h), V2(0.7, h - 0.02), V2(0.9, h - 0.25), V2(min(a, b) - 0.01, h - 0.25)], segs: 120)
  return Item(parts: [Part(mesh: add(body), mat: wrap(label, 0.26)), Part(mesh: add(top), mat: paint(lid, 0.3))], w: 2 * a + 0.3, h: h, d: 2 * b + 0.3)
}

// ---------- bottles and jars ----------
func curve(_ pts: [V2], _ n: Int = 8) -> [V2] { // a smooth line through the points
  var o: [V2] = []; for k in 0..<pts.count - 1 { let a = pts[max(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[min(pts.count - 1, k + 2)]
    for j in 0..<n { let t = Float(j) / Float(n), t2 = t * t, t3 = t2 * t; let ka: Float = -t3 + 2 * t2 - t, kb: Float = 3 * t3 - 5 * t2 + 2, kc: Float = -3 * t3 + 4 * t2 + t, kd: Float = t3 - t2; var q: V2 = a * ka; q += b * kb; q += c * kc; q += d * kd; o.append(q * 0.5) } }
  o.append(pts.last!); return o
}
func cap(_ r: Float, _ y: Float, _ h: Float, _ c: UInt32, ribs: Bool = true) -> Part {
  var m = loft(r, r, r, [V2(0.06, y), V2(0, y + 0.1), V2(0, y + h - 0.18), V2(0.12, y + h), V2(r - 0.01, y + h)], segs: 96)
  if ribs { for k in m.p.indices { let q = V2(m.p[k].x, m.p[k].z); let l = length(q); if l > r * 0.93 { let g = 1 + 0.03 * sin(atan2(q.y, q.x) * 26); m.p[k].x *= g; m.p[k].z *= g } } }
  return Part(mesh: add(m), mat: paint(c, 0.32))
}
/// body: (radius, height) from the base up. label: from, to.
func bottle(_ body: [V2], a: Float, b: Float? = nil, corner: Float? = nil, fill: Int, label: String, _ y0: Float, _ y1: Float, capR: Float, capH: Float, capC: UInt32, rings: Bool = false) -> Item {
  let b = b ?? a, corner = corner ?? a; let top = body.last!.y; let m = min(a, b)
  var pr = [V2(m - 0.01, 0.25), V2(m * 0.55, 0.12), V2(0.55, 0), V2(0.2, 0.08)] + curve(body.map { V2(a - $0.x, $0.y) }) + [V2(m - 0.02, top + 0.02)]
  if rings { pr = pr.map { q in q.y > y1 + 0.4 && q.y < top * 0.72 || q.y < y0 - 0.4 && q.y > 1 ? V2(q.x + 0.10 * (1 - cos(q.y * 4.2)), q.y) : q } }
  func inset(_ y: Float) -> Float { let c = curve(body.map { V2(a - $0.x, $0.y) }, 16); for k in 0..<c.count - 1 where c[k].y <= y && c[k + 1].y >= y { let t = (y - c[k].y) / max(1e-5, c[k + 1].y - c[k].y); return c[k].x + (c[k + 1].x - c[k].x) * t }; return 0 }
  let lb = (0...10).map { k -> V2 in let y = y0 + (y1 - y0) * Float(k) / 10; return V2(inset(y) - 0.05, y) }
  return Item(parts: [Part(mesh: add(loft(a, b, corner, pr)), mat: fill), Part(mesh: add(loft(a, b, corner, lb, v0: y0, v1: y1)), mat: wrap(label, 0.34, bump: 0.01)), cap(capR, top - 0.4, capH, capC)], w: 2 * a, h: top + capH - 0.4, d: 2 * b)
}
func jar(_ r: Float, _ h: Float, _ label: String, fill: Int, lid: UInt32) -> Item {
  bottle([V2(r - 0.05, 0.5), V2(r, 1.2), V2(r, h * 0.5), V2(r, h - 3.4), V2(r - 0.25, h - 2.6), V2(r - 0.75, h - 2.1), V2(r - 0.75, h - 1.6)], a: r, fill: fill, label: label, 1.8, h - 3.6, capR: r - 0.35, capH: 2.0, capC: lid)
}
func soyBottle() -> Item { bottle([V2(3.3, 0.5), V2(3.45, 1.4), V2(3.45, 8), V2(3.4, 14), V2(3.1, 17.4), V2(1.9, 21), V2(1.35, 23.5), V2(1.3, 25.4)], a: 3.45, fill: liquid(0x9a4a18, 0.17), label: "soy", 4.2, 12.6, capR: 1.6, capH: 2.6, capC: 0xc8201c) }
func oilBottle() -> Item { bottle([V2(4.2, 0.5), V2(4.4, 1.5), V2(4.4, 9), V2(4.2, 13), V2(4.4, 17), V2(4.1, 21), V2(2.4, 25), V2(1.6, 27), V2(1.55, 28.4)], a: 4.4, b: 3.7, corner: 3.0, fill: liquid(0xf6bf35, 0.06), label: "oil", 3.6, 14.6, capR: 1.9, capH: 2.2, capC: 0xffce1c, rings: true) }
func juiceBottle(_ c: UInt32, _ depth: Float, _ label: String, _ cp: UInt32, cloudy: UInt32? = nil) -> Item { bottle([V2(3.35, 0.5), V2(3.6, 1.6), V2(3.6, 5), V2(3.45, 9), V2(3.6, 13), V2(3.45, 15.5), V2(2.5, 18.4), V2(1.8, 20), V2(1.75, 20.9)], a: 3.6, fill: cloudy.map { paint($0, 0.14, spec: 0.055) } ?? liquid(c, depth), label: label, 5.0, 13.0, capR: 2.05, capH: 1.9, capC: cp) }
func hotBottle() -> Item { bottle([V2(2.2, 0.4), V2(2.35, 1.2), V2(2.35, 9.6), V2(2.1, 11.2), V2(1.15, 13), V2(1.0, 15.2)], a: 2.35, fill: liquid(0xc21d10, 0.8), label: "hot", 2.2, 8.8, capR: 1.25, capH: 2.6, capC: 0xf07a18) }
func vinegarJug() -> Item { bottle([V2(6.6, 0.6), V2(7.1, 1.8), V2(7.1, 9), V2(6.9, 13), V2(7.1, 17), V2(6.2, 21.5), V2(3.0, 25.4), V2(1.9, 27), V2(1.9, 28)], a: 7.1, b: 5.6, corner: 4.6, fill: liquid(0xf7c23a, 0.05), label: "vinegar", 5.4, 14.4, capR: 2.3, capH: 2.1, capC: 0xf0a410, rings: true) }
func squeeze() -> Item {
  let pr = curve([V2(0.5, 0), V2(0.05, 0.7), V2(0, 5), V2(0.35, 10), V2(0.1, 14.6), V2(0.9, 17.8), V2(2.3, 19)]) + [V2(2.4, 19.1)]
  let body = loft(4.1, 2.7, 2.4, pr, segs: 96, v0: 3.4, v1: 13.4); var m = Mat(color: hex(0xc3160f), rough: 0.24, spec: 0.05); m.tex = tile("ketchup"); m.planar = 1; m.box = V4(0, 9, 13.8, 11)
  return Item(parts: [Part(mesh: add(body), mat: mat(m)), Part(mesh: add(loft(2.2, 2.2, 2.2, [V2(0.05, 18.7), V2(0, 18.9), V2(0.1, 21.5), V2(0.5, 21.9), V2(2.19, 21.9)])), mat: paint(0xf6f6f2, 0.3))], w: 8.2, h: 21.9, d: 5.4)
}

/// Surface nets: turns a distance function into a mesh. Only the jugs with handles need it.
func meshed(_ lo: V3, _ hi: V3, _ st: Float, _ f: (V3) -> Float) -> Mesh {
  let s = hi - lo; let nx = Int(s.x / st) + 2, ny = Int(s.y / st) + 2, nz = Int(s.z / st) + 2; var v = [Float](repeating: 0, count: nx * ny * nz)
  for z in 0..<nz { for y in 0..<ny { for x in 0..<nx { v[x + nx * (y + ny * z)] = f(lo + V3(Float(x), Float(y), Float(z)) * st) } } }
  var o = Mesh(); var id = [Int32](repeating: -1, count: v.count); let edges = [(0,1),(2,3),(4,5),(6,7),(0,2),(1,3),(4,6),(5,7),(0,4),(1,5),(2,6),(3,7)]
  for z in 0..<nz - 1 { for y in 0..<ny - 1 { for x in 0..<nx - 1 {
    func g(_ k: Int) -> Float { v[x + (k & 1) + nx * (y + (k >> 1 & 1) + ny * (z + (k >> 2)))] }; var c = V3(), n: Float = 0
    for (a, b) in edges { let fa = g(a), fb = g(b); if (fa < 0) != (fb < 0) { let t = fa / (fa - fb); func q(_ k: Int) -> V3 { V3(Float(k & 1), Float(k >> 1 & 1), Float(k >> 2)) }; c += q(a) * (1 - t) + q(b) * t; n += 1 } }
    if n > 0 { id[x + nx * (y + ny * z)] = Int32(o.p.count); o.p.append(lo + (V3(Float(x), Float(y), Float(z)) + c / n) * st) }
  } } }
  func quad(_ q: [Int]) { let u = q.map { id[$0] }; if u.contains(-1) { return }; let w = u.map { UInt32($0) }; o.i += [w[0], w[1], w[2], w[0], w[2], w[3]] }
  let X = 1, Y = nx, Z = nx * ny
  for z in 1..<nz - 1 { for y in 1..<ny - 1 { for x in 1..<nx - 1 { let k = x + nx * (y + ny * z), a = v[k] < 0
    if a != (v[k + X] < 0) { quad([k - Y - Z, k - Z, k, k - Y]) }; if a != (v[k + Y] < 0) { quad([k - X - Z, k - X, k, k - Z]) }; if a != (v[k + Z] < 0) { quad([k - X - Y, k - Y, k, k - X]) } } } }
  let e = st * 0.5; o.n = o.p.map { p in normalize(V3(f(p + V3(e,0,0)) - f(p - V3(e,0,0)), f(p + V3(0,e,0)) - f(p - V3(0,e,0)), f(p + V3(0,0,e)) - f(p - V3(0,0,e)))) }; o.uv = o.p.map { _ in V2() }; return o
}
func smin(_ a: Float, _ b: Float, _ k: Float) -> Float { let h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25 }
func sdBox(_ p: V3, _ b: V3, _ r: Float) -> Float { let q = abs(p) - b + r; return length(max(q, V3())) + min(max(q.x, max(q.y, q.z)), 0) - r }
func capsule(_ p: V3, _ a: V3, _ b: V3, _ r: Float) -> Float { let u = p - a, w = b - a; return length(u - w * max(0, min(1, dot(u, w) / dot(w, w)))) - r }
func handleJug(_ c: UInt32, _ label: String, _ cp: UInt32) -> Item {
  let m = meshed(V3(-9, -0.4, -6), V3(9, 27, 6), 0.32) { p in
    var d = sdBox(p - V3(0, 8.6, 0), V3(7.6, 8.6, 5), 2.2); d += 0.06 * sin(p.y * 2.1) * (p.y > 14 || p.y < 2.5 ? 1 : 0)
    d = smin(d, sdBox(p - V3(-1.6, 18.6, 0), V3(4.4, 3.2, 3.2), 2.4), 4.5); d = smin(d, capsule(p, V3(-2.2, 20, 0), V3(-2.2, 23.6, 0), 1.7), 2)
    d = smin(d, capsule(p, V3(-1.5, 22.4, 0), V3(4.4, 21.8, 0), 1.25), 1.2); d = smin(d, capsule(p, V3(4.4, 21.8, 0), V3(6.0, 15.6, 0), 1.35), 1.2); return d }
  var k = Mat(color: hex(c), rough: 0.36, spec: 0.045); k.tex = tile(label); k.planar = 1; k.box = V4(-0.3, 8.4, 11.6, 11.4)
  let cc = cap(2.05, 23.2, 2.1, cp); meshes[cc.mesh].p = meshes[cc.mesh].p.map { $0 + V3(-2.2, 0, 0) }
  return Item(parts: [Part(mesh: add(m), mat: mat(k)), cc], w: 15.4, h: 25.3, d: 10)
}
func cleaner() -> Item { // a plain bowl-cleaner bottle: flat body, neck bent to one side
  let pr = curve([V2(0.5, 0), V2(0.05, 0.8), V2(0, 6), V2(0.15, 12), V2(0.7, 16), V2(1.55, 18.6), V2(1.75, 21), V2(1.8, 22)], 10)
  func bend(_ m: Mesh) -> Mesh { // follows an arc, then runs straight
    var m = m; let R: Float = 7.5, most: Float = 0.85
    for k in m.p.indices where m.p[k].y > 16.5 { let t = m.p[k].y - 16.5, g = min(most, t / R), over = max(0, t - most * R), x = m.p[k].x
      m.p[k] = V3(-R * (1 - cos(g)) - over * sin(g) + x * cos(g), 16.5 + R * sin(g) + over * cos(g) + x * sin(g), m.p[k].z); let n = m.n[k]; m.n[k] = V3(n.x * cos(g) - n.y * sin(g), n.y * cos(g) + n.x * sin(g), n.z) }
    return m }
  var k = Mat(color: hex(0x0f6f8f), rough: 0.3, spec: 0.045); k.tex = tile("i-cleaner"); k.planar = 1; k.box = V4(0, 8.6, 16, 13)
  let nozzle = loft(1.35, 1.35, 1.35, [V2(-0.28, 21.2), V2(-0.35, 21.4), V2(-0.35, 23.4), V2(-0.1, 23.9), V2(0.5, 24.4), V2(0.7, 26.4), V2(0.85, 26.7), V2(1.34, 26.8)])
  var body = loft(4.3, 2.7, 2.6, pr, segs: 110); for q in body.p.indices { let s = body.p[q]; let y = s.y; if y > 14 { let t = min(1, (y - 14) / 6); body.p[q].x = s.x * (1 - 0.42 * t) } }
  return Item(parts: [Part(mesh: add(bend(body)), mat: mat(k)), Part(mesh: add(bend(nozzle)), mat: paint(0xf4f6f6, 0.3))], w: 9.6, h: 25, d: 5.4)
}

// ---------- bags ----------
func bag(_ w: Float, _ h: Float, _ t: Float, _ label: String, seed: Int, film: Bool = true, sag: Float = 0) -> Item {
  let nx = 90, ny = 120; var m = Mesh(); var rr = Random(seed); let ph = (0..<10).map { _ in rr.range(0, 6.28) }; let kx = (0..<5).map { _ in rr.range(0.8, 2.6) }
  func depth(_ X: Float, _ Y: Float) -> Float { // X, Y from -1 to 1
    let ex = pow(max(0, 1 - pow(abs(X), 2.6)), 0.62), yy = Y + sag * (1 - Y * Y) * 0.35; let ey = pow(max(0, 1 - pow(abs(yy), film ? 2.4 : 2.6)), film ? 0.72 : 0.6); var d = t / 2 * ex * ey
    let near = exp(-(1 - abs(Y)) * (film ? 5.5 : 7)) // gathers near the seams
    for k in 0..<5 { d += (film ? 0.62 : 0.16) * near * (1 - abs(Y)) * 5 * sin(X * w * kx[k] + ph[k]) / 2.4 * ex }
    d += (film ? 0.34 : 0.22) * ex * ey * sin(X * 3.1 + ph[5] + Y * 2.2) * sin(Y * 4.1 + ph[6]); d += 0.10 * ex * ey * sin(X * 9 + Y * 7 + ph[7]) * sin(Y * 11 + ph[8] - X * 4)
    if film && abs(Y) > 0.93 { d = 0.09 + 0.05 * sin(Y * h * 9) }
    return max(0.05, d) }
  func edge(_ Y: Float) -> Float { w / 2 * (1 - (film ? 0.05 : 0.03) * (1 - Y * Y) - 0.004 * sin(Y * 40 + ph[9])) }
  for side in [Float(1), -1] { let b = UInt32(m.p.count)
    for j in 0...ny { for i in 0...nx { let X = -1 + 2 * Float(i) / Float(nx), Y = -1 + 2 * Float(j) / Float(ny); m.p.append(V3(X * edge(Y), h / 2 + Y * h / 2, side * depth(X, Y))); m.uv.append(V2(0.5 + X * 0.5 * side, 0.5 - Y * 0.5)); m.n.append(V3()) } }
    let W = UInt32(nx + 1); for j in 0..<UInt32(ny) { for i in 0..<UInt32(nx) { let a = b + i + j * W; m.i += side > 0 ? [a, a + 1, a + W + 1, a, a + W + 1, a + W] : [a, a + W + 1, a + 1, a, a + W, a + W + 1] } } }
  for k in stride(from: 0, to: m.i.count, by: 3) { let a = Int(m.i[k]), b = Int(m.i[k + 1]), c = Int(m.i[k + 2]); let n = cross(m.p[b] - m.p[a], m.p[c] - m.p[a]); m.n[a] += n; m.n[b] += n; m.n[c] += n }
  m.n = m.n.map { normalize($0 + V3(0, 0, 1e-9)) }
  return Item(parts: [Part(mesh: add(m), mat: film ? wrap(label, 0.24, bump: 0.03, scale: 1.4) : wrap(label, 0.62, bump: 0.05, scale: 3.2))], w: w * 0.97, h: h, d: t)
}

/// Five packs of noodles in one printed film: a soft block, pinched between the packs, crimped at both ends.
func multipack(_ w: Float, _ h: Float, _ d: Float, _ label: String, seed: Int) -> Item {
  let nx = 150, ny = 130; var m = Mesh(); var rr = Random(seed); let ph = (0..<8).map { _ in rr.range(0, 6.28) }
  func depth(_ X: Float, _ Y: Float) -> Float {
    let end = pow(max(0, 1 - pow(abs(X) / 0.93, 9)), 0.5), roof = pow(max(0, 1 - pow(abs(Y), 9)), 0.42)
    if abs(X) > 0.925 { return 0.10 + 0.05 * sin(X * w * 7) }
    let lobe = pow(abs(sin((Y + 1) * 2.5 * .pi)), 0.55), pinch = 0.95 * (1 - lobe) * (0.55 + 0.45 * abs(X))
    let near = exp(-(0.93 - abs(X)) * 9); var q = d / 2 * end * roof - pinch * end * roof
    q += near * 0.42 * end * (sin(Y * h * 2.3 + ph[0]) + 0.6 * sin(Y * h * 4.1 + ph[1]))
    q += 0.10 * end * roof * sin(X * 7 + ph[2] + Y * 5) * sin(Y * 9 + ph[3]) + 0.05 * end * sin(X * 23 + Y * 11 + ph[4])
    return max(0.08, q) }
  for side in [Float(1), -1] { let b = UInt32(m.p.count)
    for j in 0...ny { for i in 0...nx { let X = -1 + 2 * Float(i) / Float(nx), Y = -1 + 2 * Float(j) / Float(ny); let tuck: Float = abs(X) > 0.9 ? 1 - 0.32 * min(1, (abs(X) - 0.9) / 0.06) : 1
      m.p.append(V3(X * w / 2, h / 2 + Y * tuck * h / 2, side * depth(X, Y))); m.uv.append(V2(0.5 + X * 0.5 * side, 0.5 - Y * 0.5)); m.n.append(V3()) } }
    let W = UInt32(nx + 1); for j in 0..<UInt32(ny) { for i in 0..<UInt32(nx) { let a = b + i + j * W; m.i += side > 0 ? [a, a + 1, a + W + 1, a, a + W + 1, a + W] : [a, a + W + 1, a + 1, a, a + W, a + W + 1] } } }
  for k in stride(from: 0, to: m.i.count, by: 3) { let a = Int(m.i[k]), b = Int(m.i[k + 1]), c = Int(m.i[k + 2]); let n = cross(m.p[b] - m.p[a], m.p[c] - m.p[a]); m.n[a] += n; m.n[b] += n; m.n[c] += n }
  m.n = m.n.map { normalize($0 + V3(0, 0, 1e-9)) }
  return Item(parts: [Part(mesh: add(m), mat: wrap(label, 0.2, bump: 0.03, scale: 1.4))], w: w, h: h, d: d)
}

// ---------- the case ----------
func slab(_ x0: Float, _ x1: Float, _ y0: Float, _ y1: Float, _ z0: Float, _ z1: Float) -> Mesh {
  let d = V3(x1 - x0, y1 - y0, z1 - z0), X = V3(d.x, 0, 0), Y = V3(0, d.y, 0), Z = V3(0, 0, d.z)
  return joined([(panel(V3(x0, y0, z1), X, Y), V3()), (panel(V3(x1, y0, z0), -X, Y), V3()), (panel(V3(x0, y1, z1), X, -Z), V3()), (panel(V3(x0, y0, z0), X, Z), V3()), (panel(V3(x0, y0, z0), Z, Y), V3()), (panel(V3(x1, y0, z1), -Z, Y), V3())])
}
func panel(_ a: V3, _ u: V3, _ v: V3) -> Mesh { let n = normalize(cross(u, v)); return Mesh(p: [a, a + u, a + u + v, a + v], n: [n, n, n, n], uv: [V2(0, 1), V2(1, 1), V2(1, 0), V2(0, 0)], i: [0, 1, 2, 0, 2, 3]) }
