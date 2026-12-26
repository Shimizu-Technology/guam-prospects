// The food printed on the featured wrappers: small still lifes, lit and drawn by the same renderer as the shelf.
import Foundation
import simd

func spun(_ a: Float, _ axis: V3) -> simd_float4x4 { simd_float4x4(simd_quatf(angle: a, axis: axis)) }
func moved(_ v: V3) -> simd_float4x4 { var m = matrix_identity_float4x4; m.columns.3 = V4(v, 1); return m }
func grown(_ v: V3) -> simd_float4x4 { simd_float4x4(diagonal: V4(v, 1)) }
let X = V3(1, 0, 0), Y = V3(0, 1, 0), Z = V3(0, 0, 1)
func lay(_ m: Int, _ k: Int, _ t: simd_float4x4) { placed.append(Placed(part: Part(mesh: m, mat: k), m: t, mask: 4)) }
func food(_ c: UInt32, _ rough: Float, spec: Float = 0.045, bump: Float = 0.05, scale: Float = 1, mottle: Float = 0.5) -> Int { var k = Mat(color: hex(c), rough: rough, spec: spec, bump: bump, scale: scale, kind: 6); k.box = V4(mottle, 0, 0, 0); return mat(k) }
func skinned(_ tileName: String, _ rough: Float, spec: Float = 0.045, bump: Float = 0.03, scale: Float = 1) -> Int { wrap(tileName, rough, bump: bump, scale: scale) }

/// A ball whose radius can swell and pinch: `shape` takes the way out (unit length) and gives back a point.
func ball(_ n: Int = 72, _ shape: (V3) -> V3) -> Int {
  let rows = (0...n / 2).map { j -> [V3] in let b = Float.pi * (0.002 + 0.996 * Float(j) / Float(n / 2)); return (0...n).map { i in let a = 2 * Float.pi * (Float(i) / Float(n) - 0.5); return shape(V3(sin(a) * sin(b), -cos(b), cos(a) * sin(b))) } }
  return add(skin(rows) { i, j in V2(Float(i) / Float(n), 1 - Float(j) / Float(n / 2)) })
}
/// A leaf: pointed at both ends, folded along the middle, curling down at the tip. Lies along +x.
func leaf(_ len: Float, _ wide: Float, curl: Float) -> Int {
  func side(_ up: Float) -> [[V3]] { (0...30).map { j in let t = Float(j) / 30, w = wide * pow(sin(.pi * pow(t, 0.8)), 0.8); return (0...16).map { i in let s = Float(i) / 8 - 1; let rib = 0.03 * sin(t * 44 - abs(s) * 9) * (1 - abs(s)); return V3(t * len, abs(s) * w * 0.35 - curl * t * t + rib + up, s * w * 0.5) } } }
  let m = skin(side(0)) { i, j in V2(Float(i) / 16, Float(j) / 30) }; return add(m)
}
/// A flat piece with rounded edges: slices, lids of broth, bread.
func slabOf(_ a: Float, _ b: Float, _ c: Float, _ h: Float, soft: Float) -> Int {
  var p: [V2] = []; for k in 0...6 { let g = Float.pi / 2 * Float(k) / 6; p.append(V2(soft * (1 - sin(g)), soft * (1 - cos(g)))) }; for k in 0...6 { let g = Float.pi / 2 * Float(k) / 6; p.append(V2(soft * (1 - cos(g)), h - soft * (1 - sin(g)))) }
  return add(loft(a, b, c, [V2(min(a, b) - 0.01, 0)] + p + [V2(min(a, b) - 0.01, h)], segs: 96))
}
func plateUnder(_ r: Float) { let k = paint(0xf7f4ec, 0.16, spec: 0.06)
  lay(add(loft(r, r, r, [V2(r * 0.42, 0), V2(r * 0.36, -0.1), V2(r * 0.3, 0.1), V2(0.3, 1.2), V2(0, 1.45), V2(0.06, 1.62), V2(0.35, 1.6), V2(r * 0.26, 0.75), V2(r * 0.34, 0.5), V2(r - 0.01, 0.46)], segs: 128)), k, matrix_identity_float4x4) }
/// Half a lemon, its cut face to the front.
func halfLemon(_ t: simd_float4x4, _ s: Float) {
  let peel = food(0xf5c81e, 0.32, spec: 0.05, bump: 0.12, scale: 5, mottle: 0.2), flesh = skinned("f-citrus", 0.24, bump: 0.1, scale: 2.4)
  var pr: [V2] = []; for q in 0...14 { let g = Float.pi / 2 * Float(q) / 14; pr.append(V2(5 * (1 - sin(g)), 5 * (1 - cos(g)) * 0.9)) }; let up = t * spun(.pi / 2, X) * grown(V3(s, s, s)); lay(add(loft(5, 5, 5, pr, segs: 96)), peel, up)
  var d = Mesh(); d.p = [V3(0, 0, 0)]; d.n = [Z]; d.uv = [V2(0.5, 0.5)]; for i in 0...96 { let a = 2 * Float.pi * Float(i) / 96; d.p.append(V3(cos(a) * 5, sin(a) * 5, 0)); d.n.append(Z); d.uv.append(V2(0.5 + cos(a) / 2, 0.5 - sin(a) / 2)) }; for i in 1...UInt32(96) { d.i += [0, i, i + 1] }; lay(add(d), flesh, t * moved(V3(0, 0, 4.5 * s)) * grown(V3(s, s, 1)))
}
func strawberry(_ t: simd_float4x4, _ s: Float = 1) {
  let red = skinned("f-berry", 0.2, bump: 0.14, scale: 2.6), green = food(0x4a9a34, 0.42, bump: 0.05, scale: 2, mottle: 0.4), t = t * grown(V3(s, s, s))
  let b = ball(72) { d in let taper = d.y < 0 ? pow(max(0, 1 - d.y * d.y), 0.12) : 1; let dip: Float = 1 - 0.12 * exp(-pow((1 - d.y) * 4, 2)); return V3(d.x * 2.9 * taper, d.y * 3.5, d.z * 2.7 * taper) * dip }
  lay(b, red, t); for i in 0..<8 { lay(leaf(2.5, 1.1, curl: 0.9), green, t * moved(V3(0, 3.1, 0)) * spun(Float(i) * .pi / 4, Y) * spun(-0.12, Z)) }
}
func cherry(_ at: V3, lean: Float) {
  let skin = food(0xc00f1f, 0.12, spec: 0.06, bump: 0.01, mottle: 0.35), c = ball(56) { d in let dip: Float = exp(-pow((1 - d.y) * 5, 2)); return d * (2.5 - 0.6 * dip) }
  lay(c, skin, moved(at) * spun(0.2, X)); lay(add(loft(0.17, 0.17, 0.17, [V2(0, 0), V2(0, 5.6)], segs: 12)), food(0x5d7a24, 0.5), moved(at + V3(0, 1.8, 0)) * spun(lean, Z))
}
func herb(_ at: V3, _ s: Float, seed: Int) { var r = Random(seed); let greens = [food(0x3f8f2c, 0.5), food(0x5caa3a, 0.5), food(0x2d701f, 0.5)]
  for _ in 0..<16 { let l = leaf(1.1 * s, 0.75 * s, curl: 0.3 * s); lay(l, greens[Int(r.next() * 2.99)], moved(at + V3(r.range(-0.7, 0.7), r.range(0, 0.7), r.range(-0.5, 0.5)) * s) * spun(r.range(0, 6.28), Y) * spun(r.range(-0.2, 0.9), Z)) } }

func still(_ name: String) -> (win: V4, eye: V3) {
  var r = Random(name.count * 7 + 3)
  switch name {
  case "vienna", "chicken":
    plateUnder(10.6); let k = food(name == "vienna" ? 0xc6764f : 0xdba566, 0.3, spec: 0.05, bump: 0.05, scale: 1.4, mottle: 0.22), cut = food(name == "vienna" ? 0xd99a78 : 0xecc491, 0.5, bump: 0.12, scale: 4, mottle: 0.3)
    var pr: [V2] = [V2(1.14, 0)]; for q in 0...8 { let g = Float.pi / 2 * Float(q) / 8; pr.append(V2(0.22 * (1 - sin(g)), 0.22 * (1 - cos(g)))) }; pr += [V2(-0.03, 1.6), V2(-0.03, 4.4)]; for q in 0...8 { let g = Float.pi / 2 * Float(q) / 8; pr.append(V2(0.22 * (1 - cos(g)), 6 - 0.22 * (1 - sin(g)))) }
    let body = add(loft(1.15, 1.15, 1.15, pr, segs: 72)), end = add(loft(0.93, 0.93, 0.93, [V2(0, 5.99), V2(0.05, 6.02), V2(0.92, 6.03)], segs: 48))
    let at: [(Float, Float, Float, Float)] = [(-6.6, 1.7, -1.2, 0.42), (-5.4, 1.7, 1.6, 0.40), (-4.0, 1.7, 4.4, 0.36), (0.2, 1.7, -2.6, 0.38), (1.4, 1.7, 0.3, 0.44), (2.3, 1.7, 3.2, 0.40), (-4.2, 3.6, 0.1, 0.30), (-2.9, 3.6, 2.8, 0.5), (1.8, 3.6, -0.6, 0.34), (-1.2, 5.4, 1.2, 0.42)]
    for (x, y, z, a) in at { let t = moved(V3(x, y, z)) * spun(a, Y) * spun(-.pi / 2 + r.range(-0.03, 0.03), Z); lay(body, k, t); lay(end, cut, t) }
    herb(V3(-8.6, 1.3, 2.4), 1.3, seed: 3); herb(V3(8.4, 1.3, 1), 1.3, seed: 4); herb(V3(1.4, 1.2, 7), 1.1, seed: 5); return (V4(-11.4, 9, 11.4, -8), V3(0, 62, 100))
  case "treet": // browned slices, fanned on a plate
    plateUnder(10.6); let k = food(0xc96a50, 0.34, spec: 0.05, bump: 0.16, scale: 2.2, mottle: 0.5), brown = food(0xa04a22, 0.36, spec: 0.055, bump: 0.2, scale: 1.8, mottle: 0.9); let s = slabOf(4.9, 3.2, 1.5, 1.15, soft: 0.2), sear = slabOf(4.45, 2.75, 1.3, 0.2, soft: 0.08)
    for i in 0..<5 { let t = moved(V3(-5.6 + Float(i) * 2.55, 2.1 + (i == 0 ? 0 : 0.2), 0.2 + Float(i % 2) * 0.3)) * spun(-0.12 - Float(i) * 0.04, Y) * spun(0.36, Z) * spun(0.5, X) * spun(.pi / 2, Y); lay(s, k, t); lay(sear, brown, t * moved(V3(0, 1.02, 0))) }
    herb(V3(8, 1.4, 2.6), 1.5, seed: 6); herb(V3(-8.8, 1.3, 1.6), 1.1, seed: 9); return (V4(-11.4, 9, 11.4, -8), V3(0, 62, 100))
  case "premium": // the whole block, two slices cut
    plateUnder(10.6); let k = food(0xcb6f5a, 0.3, spec: 0.055, bump: 0.12, scale: 2.6, mottle: 0.42)
    let loaf = slabOf(4.2, 2.7, 1.4, 7.4, soft: 0.25), s = slabOf(4.2, 2.7, 1.4, 1.0, soft: 0.16)
    let lying = spun(-0.42, Y) * spun(-.pi / 2, Z) * spun(.pi / 2, Y); lay(loaf, k, moved(V3(-7.6, 4.0, -2.6)) * lying)
    for i in 0..<3 { lay(s, k, moved(V3(1.1 + Float(i) * 2.0, 3.3 - Float(i) * 0.55, 0.3 + Float(i) * 0.9)) * spun(-0.42, Y) * spun(-.pi / 2 + 0.42 + Float(i) * 0.24, Z) * spun(.pi / 2, Y)) }
    herb(V3(-6.6, 1.3, 5), 1.4, seed: 12); herb(V3(8.8, 1.3, 0.4), 1.2, seed: 13); return (V4(-11.4, 11, 11.4, -8), V3(0, 56, 100))
  case "potted": // two toasts, spread to the edge
    let bread = food(0xe3b266, 0.75, bump: 0.32, scale: 2.4, mottle: 0.4), crust = food(0xa9622a, 0.55, bump: 0.14, scale: 2, mottle: 0.5), spread = food(0xa8623f, 0.38, spec: 0.05, bump: 0.6, scale: 1.7, mottle: 0.45)
    for i in 0..<3 { let t = moved(V3(-8.6 + Float(i) * 8.4, 0.4 + Float(i % 2) * 0.5, Float(i % 2) * 1.0)) * spun(0.5 - Float(i) * 0.42, Y) * spun(0.3, X); lay(slabOf(4.7, 4.5, 1.2, 1.3, soft: 0.35), crust, t); lay(slabOf(4.45, 4.25, 1.1, 0.5, soft: 0.2), bread, t * moved(V3(0, 0.95, 0))); lay(slabOf(3.85, 3.65, 1.4, 0.8, soft: 0.38), spread, t * moved(V3(0.1, 1.2, 0.1)) * spun(0.05, Y)); herb((t * V4(0.4, 2.0, 0.6, 1)).xyz, 0.75, seed: 20 + i) }
    return (V4(-14.4, 7, 14.4, -5.6), V3(0, 80, 100))
  case "stew":
    let clay = paint(0xf4efe4, 0.18, spec: 0.06); let R: Float = 10
    lay(add(loft(R, R, R, [V2(6.2, 0), V2(5.6, 0.2), V2(3.2, 1.6), V2(1.2, 4), V2(0.1, 7), V2(0, 7.6), V2(0.12, 7.9), V2(0.45, 7.85), V2(0.7, 7.3), V2(1.6, 5)], segs: 128)), clay, matrix_identity_float4x4)
    lay(slabOf(9.2, 9.2, 9.2, 0.4, soft: 0.15), food(0x7a3012, 0.14, spec: 0.06, bump: 0.18, scale: 0.8, mottle: 0.7), moved(V3(0, 6.7, 0)))
    let beef = food(0x6f3018, 0.36, spec: 0.055, bump: 0.6, scale: 1.8, mottle: 0.9), carrot = food(0xf07d1e, 0.26, spec: 0.055, bump: 0.05, scale: 2, mottle: 0.25), potato = food(0xf0cd72, 0.34, spec: 0.05, bump: 0.12, scale: 1.6, mottle: 0.2), pea = food(0x5c9c2c, 0.3, bump: 0.02, mottle: 0.2)
    let meat = ball(40) { d in func sq(_ v: Float) -> Float { copysign(pow(abs(v), 0.7), v) }; let lump: Float = 1 + 0.09 * sin(d.x * 7 + d.y * 5) * sin(d.z * 6 + 1); return V3(sq(d.x) * 1.7, sq(d.y) * 1.15, sq(d.z) * 1.35) * lump }
    let coin = slabOf(1.45, 1.45, 1.45, 0.9, soft: 0.2), cube = slabOf(1.35, 1.25, 0.35, 1.9, soft: 0.3), dot = ball(28) { $0 * 0.52 }
    for i in 0..<24 { let t = sqrt((Float(i) + 0.5) / 24), a = Float(i) * 2.39996; let v = V3(cos(a) * t * 7.4, 7.2 + (1 - t) * 1.5, sin(a) * t * 7.2); let spin = moved(v) * spun(r.range(0, 6), Y) * spun(r.range(-0.45, 0.45), X) * spun(r.range(-0.3, 0.3), Z)
      switch [0, 1, 3, 2, 1, 0, 3, 1, 0, 2, 1, 3, 0, 1, 2, 3, 0, 1, 2, 0, 3, 1, 0, 2][i] { case 0, 2: lay(meat, beef, spin); case 1: lay(coin, carrot, spin * moved(V3(0, -0.1, 0))); default: lay(cube, potato, spin * moved(V3(0, -0.9, 0))) } }
    for _ in 0..<16 { let a = r.range(0, 6.28), t = sqrt(r.next()) * 7.6; lay(dot, pea, moved(V3(cos(a) * t, 7.5 + (1 - t / 7.6) * 1.8, sin(a) * t))) }
    return (V4(-11, 15.6, 11, -5), V3(0, 78, 100))
  case "punch": // mixed fruit: half a lemon, a bunch of grapes, two strawberries and two cherries
    let a = food(0x5b2088, 0.22, spec: 0.055, bump: 0.02, scale: 1.4, mottle: 0.45), b = food(0x7a35a8, 0.24, spec: 0.055, bump: 0.02, scale: 1.4, mottle: 0.4), g = ball(48) { $0 * V3(1.7, 1.85, 1.7) }
    for j in 0..<4 { let n = [3, 4, 3, 2][j]; for i in 0..<n { for z in 0..<2 { let back = Float(z); lay(g, (i + j + z) % 3 == 0 ? b : a, moved(V3(5.4 + (Float(i) - Float(n - 1) / 2) * 2.9 + r.range(-0.2, 0.2) + back * 1.1, 14 - Float(j) * 2.7 + r.range(-0.2, 0.2), -1 - back * 2)) * spun(r.range(-0.5, 0.5), Z)) } } }
    let green = food(0x3e8a30, 0.42, bump: 0.05, scale: 2, mottle: 0.4); for (x, a, t) in [(Float(4), Float(2.6), Float(0.2)), (6, 0.5, 0.15)] { lay(leaf(5.6, 3.6, curl: 1.2), green, moved(V3(x, 15.2, 0.6)) * spun(a, Z) * spun(t + 1.1, X)) }
    halfLemon(moved(V3(-4.4, 10.6, -1)) * spun(0.16, Y) * spun(-0.2, X), 1.16)
    strawberry(moved(V3(-5.6, 3.9, 5.4)) * spun(0.3, Z), 1.12); strawberry(moved(V3(1.2, 3.7, 6.4)) * spun(-0.2, Z), 1.12)
    cherry(V3(6.6, 2.3, 5.4), lean: -0.3); cherry(V3(10, 2.4, 3.6), lean: 0.12)
    return (V4(-11, 19.4, 13, -1.6), V3(0, 24, 120))
  case "melon":
    let rind = skinned("f-rind", 0.26, bump: 0.02), flesh = skinned("f-flesh", 0.34, bump: 0.16, scale: 2), skinGreen = food(0x2c7030, 0.3, mottle: 0.5)
    lay(ball(96) { $0 * V3(7.6, 7.0, 7.0) }, rind, moved(V3(0, 7.4, -5)) * spun(0.35, Z) * spun(0.4, X))
    func wedge(_ t: simd_float4x4) { let R: Float = 7.2, h: Float = 1.3; var m = Mesh(), e = Mesh(); let n = 60
      for z in [h, -h] { let b = UInt32(m.p.count); m.p.append(V3(0, 0, z)); m.n.append(V3(0, 0, z > 0 ? 1 : -1)); m.uv.append(V2(0.5, 0)); for i in 0...n { let a = Float.pi * (1 + Float(i) / Float(n)), p = V3(cos(a) * R, sin(a) * R, z); m.p.append(p); m.n.append(V3(0, 0, z > 0 ? 1 : -1)); m.uv.append(V2(p.x / (2 * R) + 0.5, -p.y / R)) }; for i in 0..<UInt32(n) { m.i += [b, b + 1 + i, b + 2 + i] } }
      let k = UInt32(m.p.count); for (x, z) in [(-R, h), (R, h), (R, -h), (-R, -h)] { m.p.append(V3(x, 0, z)); m.n.append(Y); m.uv.append(V2(0.5, 0.2)) }; m.i += [k, k + 1, k + 2, k, k + 2, k + 3]
      for i in 0...n { let a = Float.pi * (1 + Float(i) / Float(n)); for z in [h, -h] { e.p.append(V3(cos(a) * R, sin(a) * R, z)); e.n.append(V3(cos(a), sin(a), 0)); e.uv.append(V2()) } }; for i in 0..<UInt32(n) { e.i += [i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2] }
      lay(add(m), flesh, t); lay(add(e), skinGreen, t) }
    wedge(moved(V3(-4.6, 6.4, 4.6)) * spun(0.16, Y) * spun(-0.36, Z)); wedge(moved(V3(5.0, 5.8, 5.4)) * spun(-0.2, Y) * spun(0.34, Z)); return (V4(-12.6, 15.4, 12.6, -2.2), V3(0, 26, 120))
  case "mango":
    let k = skinned("f-mango", 0.26, bump: 0.05, scale: 0.8); let m = ball(96) { d in let q = d * V3(4.5, 5.6, 4.1); let dip: Float = 1 - 0.07 * exp(-pow((1 - d.y) * 6, 2)); let bend: Float = 0.05 * q.y * q.y - 0.5; return V3(q.x + bend, q.y, q.z) * dip }
    lay(m, k, moved(V3(-4.5, 5.6, 0)) * spun(0.42, Z)); lay(m, k, moved(V3(4.8, 5.2, 1.6)) * spun(-0.5, Z) * spun(0.5, Y)); let green = food(0x3e8a30, 0.38, bump: 0.05, scale: 2, mottle: 0.4)
    for (x, y, a, t) in [(Float(-1.2), Float(8.2), Float(2.35), Float(1.0)), (0.2, 7.6, 1.5, 0.9), (1.2, 8, 0.75, 1.2)] { lay(leaf(8.4, 3.4, curl: 1.6), green, moved(V3(x, y, -1)) * spun(a, Z) * spun(t, X)) }
    return (V4(-11, 17.4, 11, -1.4), V3(0, 22, 120))
  case "lemonade":
    halfLemon(moved(V3(-3.6, 11.4, -2)) * spun(-0.16, Y) * spun(-0.2, X), 1.12); halfLemon(moved(V3(5.6, 5.6, -1)) * spun(0.2, Y) * spun(-0.24, X), 0.94)
    strawberry(moved(V3(-5.6, 4.0, 5)) * spun(0.32, Z)); strawberry(moved(V3(0.4, 3.4, 7)) * spun(-0.22, Z)); strawberry(moved(V3(5.4, 13, 0)) * spun(-0.5, Z)); return (V4(-11.6, 18.2, 11.6, -1.8), V3(0, 22, 120))
  default: fatalError("no still life called \(name)") }
}
extension SIMD4 where Scalar == Float { var xyz: V3 { V3(x, y, z) } }
