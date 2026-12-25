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
  mutating func dir() -> V3 { let z = range(-1, 1), a = range(0, 2 * .pi), r = sqrt(max(0, 1 - z * z)); return V3(r * cos(a), r * sin(a), z) }
  mutating func quat() -> simd_quatf { simd_quatf(angle: range(0, 2 * .pi), axis: dir()) }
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
func fbm(_ p: V3, _ o: Int = 3) -> Float { var a: Float = 0.5, s: Float = 0, q = p; for _ in 0..<o { s += a * noise(q); q = q * 2.03 + 9.1; a *= 0.5 }; return s }
func smin(_ a: Float, _ b: Float, _ k: Float) -> Float { let h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25 }
func smax(_ a: Float, _ b: Float, _ k: Float) -> Float { -smin(-a, -b, k) }
func mixf(_ a: Float, _ b: Float, _ t: Float) -> Float { a + (b - a) * t }
func smooth(_ a: Float, _ b: Float, _ x: Float) -> Float { let t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
func sdBox(_ p: V3, _ b: V3, _ r: Float) -> Float { let q = abs(p) - b + r; return length(max(q, V3())) + min(max(q.x, max(q.y, q.z)), 0) - r }
func sdCapsule(_ p: V3, _ a: V3, _ b: V3, _ r: Float) -> Float { let pa = p - a, ba = b - a; let h = max(0, min(1, dot(pa, ba) / dot(ba, ba))); return length(pa - ba * h) - r }
func sdEllipsoid(_ p: V3, _ r: V3) -> Float { let k0 = length(p / r), k1 = length(p / (r * r)); return k1 < 1e-6 ? -min(r.x, min(r.y, r.z)) : k0 * (k0 - 1) / k1 }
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
struct Layout: Decodable { var width, height, unitsPerCm, radius: Float; var wells: [String: Well] }

struct Tray {
  let layout: Layout; let rim: Float = 2.0
  let half: V2; let corner: Float; let wells: [(name: String, c: V2, b: V2, r: Float, flat: Bool)]
  init(_ l: Layout) {
    layout = l; let u = l.unitsPerCm; half = V2(l.width, l.height) / (2 * u); corner = l.radius / u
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
    return max(h, -0.2)
  }
  func mesh(_ step: Float) -> Mesh {
    let nx = Int(half.x * 2 / step) + 3, ny = Int(half.y * 2 / step) + 3; var m = Mesh()
    m.p = [V3](repeating: V3(), count: nx * ny); m.n = m.p
    let o = V2(-half.x - step, -half.y - step); let e: Float = 0.012
    m.p.withUnsafeMutableBufferPointer { a in m.n.withUnsafeMutableBufferPointer { b in
      nonisolated(unsafe) let P = a, N = b
      DispatchQueue.concurrentPerform(iterations: ny) { y in for x in 0..<nx {
        let q = o + V2(Float(x), Float(y)) * step; P[x + nx * y] = V3(q.x, q.y, height(q))
        N[x + nx * y] = normalize(V3(height(q - V2(e, 0)) - height(q + V2(e, 0)), height(q - V2(0, e)) - height(q + V2(0, e)), 2 * e))
      } }
    } }
    for y in 0..<ny - 1 { for x in 0..<nx - 1 {
      let q = o + (V2(Float(x), Float(y)) + 0.5) * step; if outline(q) > 0 { continue }
      let a = UInt32(x + nx * y), b = a + 1, c = a + UInt32(nx), d = c + 1; m.i += [a, b, d, a, d, c]
    } }
    return m
  }
}

// ---------- piles ----------
struct Body { var mesh: Int; var mat: UInt32; var ball: [(V3, Float)]; var pos: V3; var rot: simd_quatf; var seed: Float; var tint = SIMD4<Float>(1, 1, 1, 1); var heavy: Float = 1 }

/// Drops bodies into a well and lets them settle, so everything rests on something.
func settle(_ bodies: inout [Body], _ tray: Tray, _ name: String, steps: Int = 420, slope: Float = 0.55, inset: Float = 0.05, damping: Float = 0.985, pinned: Bool = false) {
  let w = tray.well(name); var x: [V3] = [], r: [Float] = [], own: [Int] = [], first: [Int] = []
  var mid: [V3] = []
  for (i, b) in bodies.enumerated() { first.append(x.count); let m = b.ball.reduce(V3()) { $0 + $1.0 } / Float(b.ball.count); mid.append(m); for (l, q) in b.ball { x.append(b.pos + b.rot.act(l)); r.append(q); own.append(i) } }
  first.append(x.count); var v = [V3](repeating: V3(), count: x.count); let cell = 2 * (r.max() ?? 1) * 1.02, dt: Float = 0.010
  let home = bodies.enumerated().map { i, b in b.pos + b.rot.act(mid[i]) }
  var order = [Int](repeating: 0, count: x.count)
  let gx = Int(w.b.x * 2 / cell) + 5, gy = Int(w.b.y * 2 / cell) + 5, gz = 64
  var start = [Int32](repeating: 0, count: gx * gy * gz + 1)
  func key(_ p: V3) -> Int { let a = max(1, min(gx - 2, Int((p.x - w.c.x + w.b.x) / cell) + 2)), b = max(1, min(gy - 2, Int((p.y - w.c.y + w.b.y) / cell) + 2)), c = max(1, min(gz - 2, Int(p.z / cell) + 1)); return a + gx * (b + gy * c) }
  for s in 0..<steps {
    let calm: Float = s > steps * 3 / 4 ? 0.9 : damping
    let old = x; for i in 0..<x.count { v[i].z -= 320 * dt; v[i] *= calm; x[i] += v[i] * dt }
    for i in 0..<start.count { start[i] = 0 }; var k = [Int](repeating: 0, count: x.count)
    for i in 0..<x.count { k[i] = key(x[i]); start[k[i] + 1] += 1 }; for i in 1..<start.count { start[i] += start[i - 1] }
    var fill = start; for i in 0..<x.count { order[Int(fill[k[i]])] = i; fill[k[i]] += 1 }
    for _ in 0..<3 {
      for i in 0..<x.count { let base = k[i]
        for dz in -1...1 { for dy in -1...1 { for dx in -1...1 { let c = base + dx + gx * (dy + gy * dz); if c < 0 || c >= start.count - 1 { continue }
          var j = Int(start[c]); let end = Int(start[c + 1])
          while j < end { let o = order[j]; j += 1; if o <= i || own[o] == own[i] { continue }
            let d = x[i] - x[o]; let R = r[i] + r[o]; let q = dot(d, d); if q >= R * R || q < 1e-9 { continue }
            let l = sqrt(q); let push = d / l * (R - l); let wi = bodies[own[o]].heavy, wo = bodies[own[i]].heavy; x[i] += push * wi / (wi + wo); x[o] -= push * wo / (wi + wo)
          } } } }
        // walls, with a pile that narrows as it rises
        let p = V2(x[i].x, x[i].y) - w.c; let lean = inset + max(0, x[i].z - 0.9) * slope
        let sd = sdRect(p, w.b - lean, max(0.2, w.r - lean * 0.5)) + r[i]
        if sd > 0 { let e: Float = 0.01; var g = V2(sdRect(p + V2(e, 0), w.b - lean, w.r) - sdRect(p - V2(e, 0), w.b - lean, w.r), sdRect(p + V2(0, e), w.b - lean, w.r) - sdRect(p - V2(0, e), w.b - lean, w.r)); let l = length(g); if l > 1e-6 { g /= l; x[i].x -= g.x * sd * 0.6; x[i].y -= g.y * sd * 0.6 } }
        let q2 = V2(x[i].x, x[i].y); let h = tray.height(q2); let e: Float = 0.02
        let gr = V2(tray.height(q2 + V2(e, 0)) - tray.height(q2 - V2(e, 0)), tray.height(q2 + V2(0, e)) - tray.height(q2 - V2(0, e))) / (2 * e)
        let nl = sqrt(1 + dot(gr, gr)); let gap = (x[i].z - h) / nl - r[i]
        if gap < 0 { let n = V3(-gr.x, -gr.y, 1) / nl; x[i] -= n * gap; let t = x[i] - old[i]; let tan = t - n * dot(t, n); x[i] -= tan * 0.35 }
      }
      for b in 0..<bodies.count { let a = first[b], z = first[b + 1]; if z - a == 1 { continue }
        var c = V3(); for i in a..<z { c += x[i] }; c /= Float(z - a); let was = c; if pinned { c.x = home[b].x; c.y = home[b].y }; var A = simd_float3x3(0)
        for i in a..<z { let d = x[i] - was, l = bodies[b].ball[i - a].0 - mid[b]; A += simd_float3x3(columns: (d * l.x, d * l.y, d * l.z)) }
        var q = bodies[b].rot
        for _ in 0..<4 { let R = simd_float3x3(q); let om = (cross(R.columns.0, A.columns.0) + cross(R.columns.1, A.columns.1) + cross(R.columns.2, A.columns.2)) / (abs(dot(R.columns.0, A.columns.0) + dot(R.columns.1, A.columns.1) + dot(R.columns.2, A.columns.2)) + 1e-7); let l = length(om); if l < 1e-6 { break }; q = simd_normalize(simd_quatf(angle: l, axis: om / l) * q) }
        bodies[b].rot = q; for i in a..<z { x[i] = c + q.act(bodies[b].ball[i - a].0 - mid[b]) }
      }
    }
    for i in 0..<x.count { v[i] = (x[i] - old[i]) / dt; let l = length(v[i]); if l > 60 { v[i] *= 60 / l } }
  }
  for b in 0..<bodies.count { var c = V3(); for i in first[b]..<first[b + 1] { c += x[i] }; c /= Float(first[b + 1] - first[b]); bodies[b].pos = c - bodies[b].rot.act(mid[b]) }
}
