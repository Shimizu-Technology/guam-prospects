// Shapes, piles and the tray itself. Units are centimetres; x right, y up the picture, z toward the eye.
import Foundation
import simd

typealias V3 = SIMD3<Float>
typealias V2 = SIMD2<Float>

struct Random {
  var s: UInt64
  init(_ seed: Int) { s = UInt64(bitPattern: Int64(seed)) &* 0x9E3779B97F4A7C15 | 1 }
  mutating func next() -> Float {
    s ^= s << 13; s ^= s >> 7; s ^= s << 17
    return Float(s >> 40) / Float(1 << 24)
  }
  mutating func range(_ a: Float, _ b: Float) -> Float { a + (b - a) * next() }
}

func hash3(_ x: Int, _ y: Int, _ z: Int) -> Float {
  var n = UInt32(truncatingIfNeeded: x &* 73856093 ^ y &* 19349663 ^ z &* 83492791)
  n ^= n >> 16; n = n &* 0x7feb352d; n ^= n >> 15; n = n &* 0x846ca68b; n ^= n >> 16
  return Float(n) / 4294967296
}
func noise(_ p: V3) -> Float {
  let f = floor(p); let i = (Int(f.x), Int(f.y), Int(f.z)); var t = p - f; t = t * t * (3 - 2 * t)
  func m(_ a: Float, _ b: Float, _ t: Float) -> Float { a + (b - a) * t }
  func h(_ a: Int, _ b: Int, _ c: Int) -> Float { hash3(i.0 + a, i.1 + b, i.2 + c) }
  return m(m(m(h(0,0,0), h(1,0,0), t.x), m(h(0,1,0), h(1,1,0), t.x), t.y), m(m(h(0,0,1), h(1,0,1), t.x), m(h(0,1,1), h(1,1,1), t.x), t.y), t.z)
}
func mixf(_ a: Float, _ b: Float, _ t: Float) -> Float { a + (b - a) * t }
func smooth(_ a: Float, _ b: Float, _ x: Float) -> Float { let t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
func sdBox(_ p: V3, _ b: V3, _ r: Float) -> Float { let q = abs(p) - b + r; return length(max(q, V3())) + min(max(q.x, max(q.y, q.z)), 0) - r }
func sdDisc(_ p: V3, _ r: Float, _ h: Float, _ e: Float) -> Float { let d = V2(length(V2(p.x, p.y)) - r + e, abs(p.z) - h + e); return min(max(d.x, d.y), 0) + length(max(d, V2())) - e }
func sdRect(_ p: V2, _ b: V2, _ r: Float) -> Float { let q = abs(p) - b + r; return length(max(q, V2())) + min(max(q.x, q.y), 0) - r }

struct Mesh { var p: [V3] = []; var n: [V3] = []; var i: [UInt32] = []; var uv: [V2] = [] }

/// Naive surface nets: turns any distance function into a smooth closed mesh.
func meshed(_ lo: V3, _ hi: V3, _ step: Float, _ f: @escaping (V3) -> Float) -> Mesh {
  let size = hi - lo; let nx = Int(ceil(size.x / step)) + 1, ny = Int(ceil(size.y / step)) + 1, nz = Int(ceil(size.z / step)) + 1
  var v = [Float](repeating: 0, count: nx * ny * nz)
  v.withUnsafeMutableBufferPointer { b in
    nonisolated(unsafe) let q = b
    DispatchQueue.concurrentPerform(iterations: nz) { z in for y in 0..<ny { for x in 0..<nx { q[x + nx * (y + ny * z)] = f(lo + V3(Float(x), Float(y), Float(z)) * step) } } }
  }
  var out = Mesh(); var id = [Int32](repeating: -1, count: nx * ny * nz)
  for z in 0..<nz - 1 { for y in 0..<ny - 1 { for x in 0..<nx - 1 {
    var c = V3(); var k: Float = 0
    func g(_ a: Int, _ b: Int, _ d: Int) -> Float { v[x + a + nx * (y + b + ny * (z + d))] }
    let corners = [(0,0,0),(1,0,0),(0,1,0),(1,1,0),(0,0,1),(1,0,1),(0,1,1),(1,1,1)]
    var neg = 0; for q in corners where g(q.0, q.1, q.2) < 0 { neg += 1 }
    if neg == 0 || neg == 8 { continue }
    for (a, b) in [(0,1),(2,3),(4,5),(6,7),(0,2),(1,3),(4,6),(5,7),(0,4),(1,5),(2,6),(3,7)] {
      let A = corners[a], B = corners[b]; let fa = g(A.0, A.1, A.2), fb = g(B.0, B.1, B.2)
      if (fa < 0) != (fb < 0) { let t = fa / (fa - fb); c += V3(Float(A.0), Float(A.1), Float(A.2)) * (1 - t) + V3(Float(B.0), Float(B.1), Float(B.2)) * t; k += 1 }
    }
    id[x + nx * (y + ny * z)] = Int32(out.p.count); out.p.append(lo + (V3(Float(x), Float(y), Float(z)) + c / k) * step)
  } } }
  func quad(_ a: Int, _ b: Int, _ c: Int, _ d: Int, _ flip: Bool) {
    let q = [id[a], id[b], id[c], id[d]]; if q.contains(-1) { return }; let u = q.map { UInt32($0) }
    out.i += flip ? [u[0], u[2], u[1], u[0], u[3], u[2]] : [u[0], u[1], u[2], u[0], u[2], u[3]]
  }
  let sx = 1, sy = nx, sz = nx * ny
  for z in 1..<nz - 1 { for y in 1..<ny - 1 { for x in 1..<nx - 1 {
    let o = x + nx * (y + ny * z); let a = v[o] < 0
    if a != (v[o + sx] < 0) { quad(o - sy - sz, o - sz, o, o - sy, !a) }
    if a != (v[o + sy] < 0) { quad(o - sx - sz, o - sx, o, o - sz, !a) }
    if a != (v[o + sz] < 0) { quad(o - sx - sy, o - sy, o, o - sx, !a) }
  } } }
  let e = step * 0.5; var n = [V3](repeating: V3(), count: out.p.count); let pts = out.p
  n.withUnsafeMutableBufferPointer { b in
    nonisolated(unsafe) let q = b
    DispatchQueue.concurrentPerform(iterations: (pts.count + 1023) / 1024) { c in for j in c * 1024..<min(pts.count, (c + 1) * 1024) {
      let p = pts[j]; let g = V3(f(p + V3(e,0,0)) - f(p - V3(e,0,0)), f(p + V3(0,e,0)) - f(p - V3(0,e,0)), f(p + V3(0,0,e)) - f(p - V3(0,0,e)))
      let l = length(g); q[j] = l > 1e-9 ? g / l : V3(0, 0, 1)
    } }
  }
  out.n = n; return out
}

// ---------- the tray ----------
struct Well: Decodable { var x, y, w, h, r: Float; var flat: Bool? }
/// Letters pressed into the steel. `x` and `y` are where the first letter stands, `size` is the type size, all in the tray's own units.
struct Stamp: Decodable { var text: String; var x, y, size: Float }
struct Layout: Decodable { var width, height, unitsPerCm, radius: Float; var wells: [String: Well]; var stamps: [Stamp]? }

struct Tray {
  let layout: Layout; let rim: Float = 2.0; let letters: Letters?
  let half: V2; let corner: Float; let wells: [(name: String, c: V2, b: V2, r: Float, flat: Bool)]
  init(_ l: Layout) {
    layout = l; letters = l.stamps.map { Letters(l, $0) }; let u = l.unitsPerCm; half = V2(l.width, l.height) / (2 * u); corner = l.radius / u
    wells = l.wells.keys.sorted().map { k in let w = l.wells[k]!; return (k, V2((w.x + w.w / 2 - l.width / 2) / u, (l.height / 2 - w.y - w.h / 2) / u), V2(w.w, w.h) / (2 * u), w.r / u, w.flat ?? false) }
  }
  func well(_ n: String) -> (c: V2, b: V2, r: Float) { let w = wells.first { $0.name == n }!; return (w.c, w.b, w.r) }
  func outline(_ p: V2) -> Float { sdRect(p, half, corner) }
  /// Pressed profile, from the rim (0) to the floor, by distance inside the well's edge.
  static func profile(_ d: Float) -> Float {
    // small lip, shoulder, sloping wall, then a wide radius into the floor
    let t = max(0, min(1, d / 1.02)); let wall = 1 - pow(1 - pow(t, 1.35), 2.1)
    return wall
  }
  func height(_ p: V2) -> Float {
    var h = rim; let edge = -outline(p)
    // rolled outer lip with a pressed line just inside it
    h += 0.10 * exp(-pow((edge - 0.24) / 0.16, 2)) - (edge < 0.16 ? (0.16 - edge) * (0.16 - edge) * 34 : 0)
    for w in wells {
      let d = -sdRect(p - w.c, w.b, w.r)
      if d > -0.35 {
        h += 0.055 * exp(-pow((d + 0.04) / 0.13, 2))               // raised bead round the well
        let depth: Float = w.flat ? 0.95 : rim - 0.06
        if d > 0 { h -= depth * Tray.profile(w.flat ? d * 1.5 : d) }
        if d > 0.9 && w.flat && min(w.b.x, w.b.y) > 2.6 { h -= 0.045 * smooth(1.0, 1.25, d) }
      }
    }
    if let s = letters { h -= 0.03 * s.at(p) }
    return max(h, -0.2)
  }
  func mesh(_ step: Float) -> Mesh {
    let nx = Int(half.x * 2 / step) + 3, ny = Int(half.y * 2 / step) + 3; var m = Mesh()
    m.p = [V3](repeating: V3(), count: nx * ny); m.n = m.p; if letters != nil { m.uv = [V2](repeating: V2(), count: nx * ny) }
    let o = V2(-half.x - step, -half.y - step); let e: Float = 0.012
    m.p.withUnsafeMutableBufferPointer { a in m.n.withUnsafeMutableBufferPointer { b in
      nonisolated(unsafe) let P = a, N = b
      DispatchQueue.concurrentPerform(iterations: ny) { y in for x in 0..<nx {
        let q = o + V2(Float(x), Float(y)) * step; P[x + nx * y] = V3(q.x, q.y, height(q))
        N[x + nx * y] = normalize(V3(height(q - V2(e, 0)) - height(q + V2(e, 0)), height(q - V2(0, e)) - height(q + V2(0, e)), 2 * e))
      } }
    } }
    // where the enamel goes
    if let s = letters { for j in m.p.indices { m.uv[j] = V2(s.at(V2(m.p[j].x, m.p[j].y)), 0) } }
    for y in 0..<ny - 1 { for x in 0..<nx - 1 {
      let q = o + (V2(Float(x), Float(y)) + 0.5) * step; if outline(q) > 0 { continue }
      let a = UInt32(x + nx * y), b = a + 1, c = a + UInt32(nx), d = c + 1; m.i += [a, b, d, a, d, c]
    } }
    return m
  }
}
