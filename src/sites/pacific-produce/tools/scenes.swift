// 10 lb. cans, seen from above.
import Foundation
import simd

// ---------- open cans, one picture each ----------
let canR: Float = 7.6
let canLayout = Layout(width: 200, height: 200, unitsPerCm: 10, radius: 4, wells: ["can": Well(x: 14, y: 14, w: 172, h: 172, r: 86)])

func canBody() -> Mesh { meshed(V3(-8.4, -8.4, 0), V3(8.4, 8.4, 2.6), 0.065) { p in
  let l = length(V2(p.x, p.y)); let rib = 0.05 * sin(p.z * 9) * (p.z < 1.5 ? 1 : 0)
  let wall = max(abs(l - canR + rib) - 0.07, max(p.z - 2.2, 0.1 - p.z)); let seam = length(V2(l - canR - 0.06, (p.z - 2.1) * 0.62)) - 0.21; return min(wall, seam) } }
func sauceTop(rough: Float = 0) -> Mesh { let n = 260; var m = Mesh(); let s: Float = 15.4 / Float(n)
  func h(_ q: V2) -> Float { let a = atan2(q.y, q.x), l = length(q); return 1.42 + 0.17 * sin(l * 1.7 - a * 1.0 + 0.8 * noise(V3(q.x * 0.35, q.y * 0.35, 3))) * smooth(7.4, 5.0, l) * smooth(0, 1.6, l) + 0.10 * fbm(V3(q.x * 0.6, q.y * 0.6, 1)) + 0.16 * smooth(6.6, 7.5, l) + rough * (0.42 * (fbm(V3(q.x * 1.5, q.y * 1.5, 5), 4) - 0.45)) }
  for y in 0...n { for x in 0...n { let q = V2(Float(x), Float(y)) * s - 7.7; let e: Float = 0.03; m.p.append(V3(q.x, q.y, h(q))); m.n.append(normalize(V3(h(q - V2(e, 0)) - h(q + V2(e, 0)), h(q - V2(0, e)) - h(q + V2(0, e)), 2 * e))) } }
  for y in 0..<n { for x in 0..<n { let q = (V2(Float(x), Float(y)) + 0.5) * s - 7.7; if length(q) > canR { continue }; let a = UInt32(x + (n + 1) * y), b = a + 1, c = a + UInt32(n + 1), d = c + 1; m.i += [a, b, d, a, d, c] } }; return m }
func peachSlice(_ k: Int) -> Mesh { meshed(V3(-3.2, -1.3, -1.5), V3(3.2, 2.3, 1.5), 0.06) { p in // a wedge of a halved peach
  let q = p + V3(0, 1.1, 0); let ang: Float = 0.42; let side = max(q.z * cos(ang) - q.y * sin(ang), -q.z * cos(ang) - q.y * sin(ang)); let out = sdEllipsoid(q, V3(2.95, 2.75, 2.75)), pit = -(length(q * V3(0.85, 1, 1)) - 1.35)
  return smax(smax(smax(out, side, 0.22), pit, 0.2), -q.y, 0.1) * 0.8 + 0.06 * (noise(p * 1.5 + Float(k) * 4) - 0.5) } }
func olive() -> Mesh { meshed(V3(-1.6, -1.2, -1.2), V3(1.6, 1.2, 1.2), 0.05) { p in smax(sdEllipsoid(p, V3(1.25, 0.95, 0.95)), -(length(V2(p.y, p.z)) - 0.30 - (p.x < 0 ? 0.05 : -0.02)), 0.14) } }
func kidneyBean() -> Mesh { meshed(V3(-1.1, -0.8, -0.6), V3(1.1, 0.9, 0.6), 0.04) { p in var q = p; q.y += 0.28 * p.x * p.x; return smax(sdEllipsoid(q, V3(0.86, 0.52, 0.42)), -(length(p - V3(0, -0.72, 0)) - 0.27), 0.2) } }
/// Half a peeled pear, lying cut face up with the core scooped out. x runs from the stalk to the base.
func pearHalf(_ k: Int) -> Mesh { let f = Float(k) * 3.3; return meshed(V3(-3.4, -2.3, -2.2), V3(2.9, 2.3, 0.5), 0.05) { p in
  let bend = p.y - 0.16 * sin(p.x * 0.9 + f); let q = V3(p.x, bend, p.z)
  let body = smin(length((q - V3(0.65, 0, 0)) * V3(0.96, 1, 1)) - 2.02, sdCapsule(q, V3(-0.6, 0, 0), V3(-2.3, 0, 0), 0.86), 1.5) + 0.05 * (noise(p * 1.4 + f) - 0.5)
  let core = sdEllipsoid(q - V3(0.85, 0, 0.22), V3(0.86, 0.72, 0.62)), vein = sdCapsule(q, V3(0.3, 0, 0.03), V3(-2.7, 0, 0.05), 0.09)
  return smax(smax(smax(body, p.z, 0.16), -core, 0.14), -vein, 0.10) * 0.85 } }

func canScene(_ kind: String) -> ([Mesh], [Placed]) {
  let t = Tray(canLayout); var r = Random(kind.utf8.reduce(5) { ($0 &* 31) &+ Int($1) }); var m: [Mesh] = [], b: [Body] = []
  func drop(_ n: Int, _ sp: Float) -> [V3] { (0..<n).map { i in let a = r.range(0, 6.283), l = sqrt(r.next()) * 6.2; return V3(cos(a) * l, sin(a) * l, 1 + Float(i) * sp) } }
  switch kind {
  case "peaches": m = (0..<3).map(peachSlice); b = pile(m, 27, [(V3(-1.6, 0.2, 0), 0.62), (V3(-0.8, 0.75, 0), 0.72), (V3(0, 0.95, 0), 0.74), (V3(0.8, 0.75, 0), 0.72), (V3(1.6, 0.2, 0), 0.62)], drop(40, 0.13), &r, spin: false); settle(&b, t, "can", steps: 520, slope: 0, inset: 1.55)
  case "pineapple-can": m = (0..<3).map(pineRing); var ball: [(V3, Float)] = []; for rad: Float in [1.5, 2.2, 2.8] { let n = Int(rad * 8); for i in 0..<n { let a = Float(i) / Float(n) * 2 * .pi; ball.append((V3(cos(a) * rad, sin(a) * rad, 0), 0.52)) } }
    for i in 0..<13 { let a = Float(i) * 2.2; let l: Float = i == 12 ? 0.8 : 3.4; b.append(Body(mesh: i % 3, mat: 24, ball: ball, pos: V3(cos(a) * l, sin(a) * l, 0.8 + Float(i) * 0.9), rot: flat(&r, 0.12), seed: r.next())) }; settle(&b, t, "can", steps: 520, slope: 0, inset: 1.12, damping: 0.96)
  case "olives": m = [olive()]; b = pile(m, 43, [(V3(-0.28, 0, 0), 0.95), (V3(0.28, 0, 0), 0.95)], drop(135, 0.07), &r); settle(&b, t, "can", steps: 520, slope: 0, inset: 1.10)
  case "chili": m = [sauceTop(rough: 1), kidneyBean()]; b = [Body(mesh: 0, mat: 47, ball: [], pos: V3(), rot: simd_quatf(angle: 0, axis: V3(0, 0, 1)), seed: 0.7, tint: SIMD4(0.27, 0.058, 0.016, 1))]
    var put: [V2] = []; for _ in 0..<900 where put.count < 74 { let a = r.range(0, 6.283), q = V2(cos(a), sin(a)) * sqrt(r.next()) * 6.7; if put.allSatisfy({ length($0 - q) > 1.12 }) { put.append(q) } }
    for q in put { b.append(Body(mesh: 1, mat: 45, ball: [], pos: V3(q.x, q.y, r.range(1.28, 1.62)), rot: flat(&r, 0.7), seed: r.next(), tint: SIMD4(0.40, 0.085, 0.045, 1) * r.range(0.75, 1.25))) }
  case "pears": m = (0..<3).map(pearHalf); let turnUp: [Float] = [0.05, -0.08, 0.10, -0.04, 0.07, -0.10, 0.02]
    for i in 0..<7 { let a = Float(i) / 7 * 2 * .pi + 0.4 + turnUp[i]; b.append(Body(mesh: i % 3, mat: 44, ball: [], pos: V3(cos(a) * 4.3, sin(a) * 4.3, 1.5 + turnUp[i]), rot: turn(a + turnUp[(i + 3) % 7]) * turn(0.17, V3(1, 0, 0)) * turn(0.05, V3(0, 1, 0)), seed: r.next())) }
  default: m = [sauceTop()]; b = [Body(mesh: 0, mat: 41, ball: [], pos: V3(), rot: simd_quatf(angle: 0, axis: V3(0, 0, 1)), seed: 0.4, tint: SIMD4(0.62, 0.040, 0.010, 1))]
  }
  // the pile fills to just under the rim
  let top = b.map { $0.pos.z }.sorted(); let lift = kind == "tomato" || kind == "chili" || kind == "pears" ? 0 : min(0, 1.75 - (top.isEmpty ? 0 : top[top.count * 97 / 100]))
  let syrup = ["peaches", "pineapple-can", "pears", "olives"].contains(kind); let level: Float = kind == "peaches" ? 0.85 : kind == "pears" ? 0.8 : kind == "olives" ? 0.3 : 0.75
  let n = m.count; m += [canBody(), meshed(V3(-8, -8, -0.2), V3(8, 8, 0.2), 0.08) { p in sdDisc(p, canR + 0.18, 0.1, 0.03) }]
  return (m, b.map { v in var q = v; q.pos.z += lift; return Placed(mesh: q.mesh, mat: q.mat, m: matrix(q), seed: q.seed, tint: q.tint) } + [Placed(mesh: n, mat: 40, m: matrix_identity_float4x4, seed: 0), Placed(mesh: n + 1, mat: 40, m: { var k = matrix_identity_float4x4; k.columns.3.z = kind == "tomato" || kind == "chili" ? -1 : 0.25 + min(0, lift); return k }(), seed: 0)] + (syrup ? [Placed(mesh: n + 1, mat: 42, m: { var k = matrix_identity_float4x4; k.columns.3.z = level; return k }(), seed: 0, tint: ["pears": SIMD4(0.80, 0.62, 0.28, 1), "pineapple-can": SIMD4(0.86, 0.58, 0.10, 1), "olives": SIMD4(0.035, 0.020, 0.016, 1)][kind] ?? SIMD4(0.80, 0.34, 0.045, 1))] : []))
}
