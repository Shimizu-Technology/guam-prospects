// The two other drawings: 10 lb. cans seen from above, and racks in a cold store.
import Foundation
import simd

// ---------- open cans, one picture each ----------
let canR: Float = 7.6
let canLayout = Layout(width: 200, height: 200, unitsPerCm: 10, radius: 4, wells: ["can": Well(x: 14, y: 14, w: 172, h: 172, r: 86)])

func canBody() -> Mesh { meshed(V3(-8.4, -8.4, 0), V3(8.4, 8.4, 2.6), 0.065) { p in
  let l = length(V2(p.x, p.y)); let rib = 0.05 * sin(p.z * 9) * (p.z < 1.5 ? 1 : 0)
  let wall = max(abs(l - canR + rib) - 0.07, max(p.z - 2.2, 0.1 - p.z)); let seam = length(V2(l - canR - 0.06, (p.z - 2.1) * 0.62)) - 0.21; return min(wall, seam) } }
func sauceTop(rough: Float = 0) -> Mesh { let n = 260; var m = Mesh(); let s: Float = 15.4 / Float(n)
  func h(_ q: V2) -> Float { let a = atan2(q.y, q.x), l = length(q); return 1.42 + 0.10 * sin(l * 1.9 - a * 1.0 + 1.2 * noise(V3(q.x * 0.35, q.y * 0.35, 3))) * smooth(7.4, 5.0, l) * smooth(0, 1.6, l) + 0.10 * fbm(V3(q.x * 0.6, q.y * 0.6, 1)) + 0.16 * smooth(6.6, 7.5, l) + rough * (0.42 * (fbm(V3(q.x * 1.5, q.y * 1.5, 5), 4) - 0.45)) }
  for y in 0...n { for x in 0...n { let q = V2(Float(x), Float(y)) * s - 7.7; let e: Float = 0.03; m.p.append(V3(q.x, q.y, h(q))); m.n.append(normalize(V3(h(q - V2(e, 0)) - h(q + V2(e, 0)), h(q - V2(0, e)) - h(q + V2(0, e)), 2 * e))) } }
  for y in 0..<n { for x in 0..<n { let q = (V2(Float(x), Float(y)) + 0.5) * s - 7.7; if length(q) > canR { continue }; let a = UInt32(x + (n + 1) * y), b = a + 1, c = a + UInt32(n + 1), d = c + 1; m.i += [a, b, d, a, d, c] } }; return m }
func peachSlice(_ k: Int) -> Mesh { meshed(V3(-3.2, -1.3, -1.5), V3(3.2, 2.3, 1.5), 0.06) { p in // a wedge of a halved peach
  let q = p + V3(0, 1.1, 0); let ang: Float = 0.42; let side = max(q.z * cos(ang) - q.y * sin(ang), -q.z * cos(ang) - q.y * sin(ang)); let out = sdEllipsoid(q, V3(2.95, 2.75, 2.75)), pit = -(length(q * V3(0.85, 1, 1)) - 1.35)
  return smax(smax(smax(out, side, 0.22), pit, 0.2), -q.y, 0.1) * 0.8 + 0.06 * (noise(p * 1.5 + Float(k) * 4) - 0.5) } }
func olive() -> Mesh { meshed(V3(-1.6, -1.2, -1.2), V3(1.6, 1.2, 1.2), 0.05) { p in smax(sdEllipsoid(p, V3(1.25, 0.95, 0.95)), -(length(V2(p.y, p.z)) - 0.30 - (p.x < 0 ? 0.05 : -0.02)), 0.14) } }
func kidneyBean() -> Mesh { meshed(V3(-1.1, -0.8, -0.6), V3(1.1, 0.9, 0.6), 0.04) { p in var q = p; q.y += 0.28 * p.x * p.x; return smax(sdEllipsoid(q, V3(0.86, 0.52, 0.42)), -(length(p - V3(0, -0.72, 0)) - 0.27), 0.2) } }
func softCube(_ b: Float, _ k: Int) -> Mesh { meshed(V3(repeating: -b - 0.4), V3(repeating: b + 0.4), 0.05) { p in var q = p; q.x += 0.18 * p.y * Float(k == 0 ? 1 : -1); return (sdBox(q, V3(b * 1.1, b * 0.85, b * 0.8), 0.24) + 0.16 * (noise(p * 1.7 + Float(k) * 3) - 0.5)) * 0.9 } }
func tidbit() -> Mesh { meshed(V3(-0.9, -0.8, -0.6), V3(0.9, 0.8, 0.6), 0.05) { p in let q = V2(p.x, p.y + 3.0); let l = length(q); let a = atan2(q.x, q.y); return smax(smax(abs(l - 3.05) - 0.55, (abs(a) - 0.2) * l, 0.15), abs(p.z) - 0.42, 0.15) } }

func canScene(_ kind: String) -> ([Mesh], [Placed]) {
  let t = Tray(canLayout); var r = Random(kind.utf8.reduce(5) { ($0 &* 31) &+ Int($1) }); var m: [Mesh] = [], b: [Body] = []
  func drop(_ n: Int, _ sp: Float) -> [V3] { (0..<n).map { i in let a = r.range(0, 6.283), l = sqrt(r.next()) * 6.2; return V3(cos(a) * l, sin(a) * l, 1 + Float(i) * sp) } }
  switch kind {
  case "peaches": m = (0..<3).map(peachSlice); b = pile(m, 27, [(V3(-1.6, 0.2, 0), 0.62), (V3(-0.8, 0.75, 0), 0.72), (V3(0, 0.95, 0), 0.74), (V3(0.8, 0.75, 0), 0.72), (V3(1.6, 0.2, 0), 0.62)], drop(40, 0.13), &r, spin: false); settle(&b, t, "can", steps: 520, slope: 0, inset: 1.55)
  case "pineapple-can": m = (0..<3).map(pineRing); var ball: [(V3, Float)] = []; for rad: Float in [1.5, 2.2, 2.8] { let n = Int(rad * 8); for i in 0..<n { let a = Float(i) / Float(n) * 2 * .pi; ball.append((V3(cos(a) * rad, sin(a) * rad, 0), 0.52)) } }
    for i in 0..<9 { let a = Float(i) * 2.2; let l: Float = i == 8 ? 0.8 : 3.4; b.append(Body(mesh: i % 3, mat: 24, ball: ball, pos: V3(cos(a) * l, sin(a) * l, 0.8 + Float(i) * 0.9), rot: flat(&r, 0.12), seed: r.next())) }; settle(&b, t, "can", steps: 520, slope: 0, inset: 1.12, damping: 0.96)
  case "olives": m = [olive()]; b = pile(m, 43, [(V3(-0.28, 0, 0), 0.95), (V3(0.28, 0, 0), 0.95)], drop(112, 0.08), &r); settle(&b, t, "can", steps: 520, slope: 0, inset: 1.10)
  case "chili": m = [sauceTop(rough: 1), kidneyBean()]; b = [Body(mesh: 0, mat: 47, ball: [], pos: V3(), rot: simd_quatf(angle: 0, axis: V3(0, 0, 1)), seed: 0.7, tint: SIMD4(0.27, 0.058, 0.016, 1))]
    var put: [V2] = []; for _ in 0..<900 where put.count < 74 { let a = r.range(0, 6.283), q = V2(cos(a), sin(a)) * sqrt(r.next()) * 6.7; if put.allSatisfy({ length($0 - q) > 1.12 }) { put.append(q) } }
    for q in put { b.append(Body(mesh: 1, mat: 45, ball: [], pos: V3(q.x, q.y, r.range(1.28, 1.62)), rot: flat(&r, 0.7), seed: r.next(), tint: SIMD4(0.40, 0.085, 0.045, 1) * r.range(0.75, 1.25))) }
  case "cocktail": m = [softCube(0.62, 0), softCube(0.56, 1), tidbit(), meshed(V3(repeating: -0.95), V3(repeating: 0.95), 0.06) { sdEllipsoid($0, V3(0.88, 0.8, 0.8)) }]
    for p in drop(250, 0.04) { let k = r.next(); let box: [(V3, Float)] = (0..<8).map { (V3($0 & 1 == 0 ? -0.26 : 0.26, $0 & 2 == 0 ? -0.26 : 0.26, $0 & 4 == 0 ? -0.24 : 0.24), 0.36) }
      if k < 0.40 { b.append(Body(mesh: 0, mat: 45, ball: box, pos: p, rot: r.quat(), seed: r.next(), tint: SIMD4(0.97, 0.52, 0.06, 1))) } else if k < 0.74 { b.append(Body(mesh: 1, mat: 45, ball: box, pos: p, rot: r.quat(), seed: r.next(), tint: SIMD4(0.93, 0.83, 0.55, 1))) }
      else if k < 0.86 { b.append(Body(mesh: 2, mat: 45, ball: box, pos: p, rot: r.quat(), seed: r.next(), tint: SIMD4(0.97, 0.68, 0.13, 1))) } else if k < 0.945 { b.append(Body(mesh: 3, mat: 45, ball: [(V3(), 0.82)], pos: p, rot: r.quat(), seed: r.next(), tint: SIMD4(0.62, 0.72, 0.22, 1), heavy: 5)) }
      else { b.append(Body(mesh: 3, mat: 45, ball: [(V3(), 0.82)], pos: p, rot: r.quat(), seed: r.next(), tint: SIMD4(0.66, 0.030, 0.028, 1), heavy: 5)) } }
    settle(&b, t, "can", steps: 460, slope: 0, inset: 1.10)
  default: m = [sauceTop()]; b = [Body(mesh: 0, mat: 41, ball: [], pos: V3(), rot: simd_quatf(angle: 0, axis: V3(0, 0, 1)), seed: 0.4, tint: SIMD4(0.62, 0.040, 0.010, 1))]
  }
  // the pile fills to just under the rim
  let top = b.map { $0.pos.z }.sorted(); let lift = kind == "tomato" || kind == "chili" ? 0 : min(0, 1.75 - (top.isEmpty ? 0 : top[top.count * 97 / 100]))
  let syrup = ["peaches", "pineapple-can", "cocktail"].contains(kind); let level: Float = kind == "peaches" ? 0.85 : kind == "cocktail" ? 0.15 : 0.3
  let n = m.count; m += [canBody(), meshed(V3(-8, -8, -0.2), V3(8, 8, 0.2), 0.08) { p in sdDisc(p, canR + 0.18, 0.1, 0.03) }]
  return (m, b.map { v in var q = v; q.pos.z += lift; return Placed(mesh: q.mesh, mat: q.mat, m: matrix(q), seed: q.seed, tint: q.tint) } + [Placed(mesh: n, mat: 40, m: matrix_identity_float4x4, seed: 0), Placed(mesh: n + 1, mat: 40, m: { var k = matrix_identity_float4x4; k.columns.3.z = kind == "tomato" || kind == "chili" ? -1 : 0.25 + min(0, lift); return k }(), seed: 0)] + (syrup ? [Placed(mesh: n + 1, mat: 42, m: { var k = matrix_identity_float4x4; k.columns.3.z = level; return k }(), seed: 0, tint: SIMD4(0.72, 0.36, 0.055, 1))] : []))
}

// ---------- racks: x along the aisle, y up, z toward the eye. One unit is 10 cm. ----------
func sackMesh(_ k: Int) -> Mesh { meshed(V3(-4.2, -1.3, -2.9), V3(4.2, 1.3, 2.9), 0.09) { p in let e = V2(abs(p.x) / 3.9, abs(p.z) / 2.5); let puff = pow(max(0, 1 - pow(e.x, 4)), 0.5) * pow(max(0, 1 - pow(e.y, 4)), 0.5); let t = 0.95 * puff + 0.03
  let d = max(abs(p.y) - t - 0.10 * (noise(p * 0.9 + Float(k) * 5) - 0.5), max(abs(p.x) - 3.95, abs(p.z) - 2.55)); return d * 0.5 } }
func boxMesh(_ b: V3, _ r: Float) -> Mesh { meshed(-b - 0.15, b + 0.15, max(0.045, min(b.x, min(b.y, b.z)) / 22)) { sdBox($0, b, r) } }

func rackScene(bays: Int) -> ([Mesh], [Placed]) {
  var r = Random(4242); var m: [Mesh] = [], out: [Placed] = []
  func at(_ mesh: Int, _ mat: UInt32, _ p: V3, _ c: V3 = V3(1, 1, 1), scale s: V3 = V3(1, 1, 1), turn: Float = 0) { var k = simd_float4x4(simd_quatf(angle: turn, axis: V3(0, 1, 0))) * simd_float4x4(diagonal: SIMD4(s.x, s.y, s.z, 1)); k.columns.3 = SIMD4(p.x, p.y, p.z, 1); out.append(Placed(mesh: mesh, mat: mat, m: k, seed: r.next(), tint: SIMD4(c.x, c.y, c.z, 1))) }
  m.append(boxMesh(V3(2.0, 1.35, 1.5), 0.05)); m.append(boxMesh(V3(1.0, 1.0, 1.0), 0.03)); m += [sackMesh(0), sackMesh(1)]; m.append(meshed(V3(repeating: -1), V3(repeating: 1), 0.05) { p in var d = length(p * V3(1, 1.08, 1)) - 0.55; let q = length(V2(p.x, p.z)); d += 0.12 * exp(-(q * q * 30 + pow(p.y - 0.5, 2) * 12)); return d })
  m.append(meshed(V3(-1.1, -1.2, -1.1), V3(1.1, 1.2, 1.1), 0.05) { p in let l = length(V2(p.x, p.z)); return max(l - 0.79 - 0.018 * sin(p.y * 17) * smooth(0.75, 0.6, abs(p.y)) - (abs(p.y) > 0.84 ? 0.03 : 0), abs(p.y) - 0.89) })
  let wall = m.count; m.append(plane(400))
  let blue = V3(0.055, 0.115, 0.21), beam = V3(0.62, 0.70, 0.76), kraft = V3(0.55, 0.36, 0.19), white = V3(0.80, 0.82, 0.83), pale = V3(0.40, 0.58, 0.72)
  func slabBox(_ c: V3, _ h: V3, _ col: V3, _ mat: UInt32 = 51) { at(1, mat, c, col, scale: h) }
  at(wall, 52, V3(0, 0, -9), V3(0.16, 0.24, 0.33)); slabBox(V3(0, -1.0, 4), V3(300, 1.0, 40), V3(0.34, 0.40, 0.45), 52)
  let W: Float = 25.2, tiers: [Float] = [1.6, 13.2, 24.4]
  for b in 0...bays { let x = (Float(b) - Float(bays) / 2) * W; for z: Float in [3.6, -5.6] { slabBox(V3(x, 20, z), V3(0.42, 22, 0.42), blue) }; for k in 0..<8 { slabBox(V3(x, 3 + Float(k) * 5, -1), V3(0.16, 0.16, 4.4), blue) } }
  func carton(_ x: Float, _ y: Float, _ z: Float, _ c: V3) { let t = r.range(-0.03, 0.03); at(0, 50, V3(x, y + 1.35, z), c, turn: t); at(1, 54, V3(x, y + 1.35, z + 1.5), c * 1.22, scale: V3(0.22, 1.36, 0.015), turn: t); at(1, 54, V3(x - 1.0, y + 0.75, z + 1.505), V3(0.86, 0.87, 0.86), scale: V3(0.55, 0.3, 0.012), turn: t) }
  for b in 0..<bays { let x0 = (Float(b) - Float(bays) / 2) * W + 0.42
    for (ti, y) in tiers.enumerated() { if ti > 0 { slabBox(V3(x0 + W / 2 - 0.42, y - 0.75, 3.7), V3(W / 2 - 0.42, 0.55, 0.22), beam); slabBox(V3(x0 + W / 2 - 0.42, y - 0.12, -1), V3(W / 2 - 0.42, 0.06, 4.4), beam * 0.6) }
      for half in 0..<2 { let px = x0 + 1.0 + Float(half) * 12.1; let floor = y + 1.2; let kind = (b * 5 + ti * 3 + half * 2 + (b * ti) % 2) % 6
        for q in 0..<3 { slabBox(V3(px + 1.0 + Float(q) * 4.7, y + 0.5, -0.6), V3(0.5, 0.42, 3.9), V3(0.46, 0.33, 0.20), 50) }; slabBox(V3(px + 5.7, y + 1.06, -0.6), V3(5.6, 0.13, 4.0), V3(0.52, 0.38, 0.23), 50)
        switch kind {
        case 0, 3: let c = kind == 0 ? kraft : white; let rows = 2 + Int(r.range(0, 1.99)); for j in 0..<rows { for i in 0..<(j == rows - 1 && rows > 2 ? 2 : 3) { for d in 0..<2 { carton(px + 1.7 + Float(i) * 4.08 - 0.05, floor + Float(j) * 2.72, 1.6 - Float(d) * 3.1, c * r.range(0.92, 1.05)) } } }
        case 1: for j in 0..<4 { let even = j % 2 == 0; for i in 0..<2 { at(2 + (i + j) % 2, 53, V3(px + 3.0 + Float(i) * 5.6 + (even ? 0 : 0.35), floor + 0.85 + Float(j) * 1.52, 0.6), V3(0.80, 0.77, 0.69) * r.range(0.95, 1.04), scale: V3(0.72, 0.92, 1), turn: r.range(-0.03, 0.03)) } }
        case 2: for j in 0..<3 { slabBox(V3(px + 5.7, floor + 0.12 + Float(j) * 2.0, 0.4), V3(5.5, 0.07, 2.9), kraft, 50); for i in 0..<6 { for d in 0..<2 { at(5, 40, V3(px + 1.15 + Float(i) * 1.82, floor + 1.08 + Float(j) * 2.0, 2.2 - Float(d) * 1.8)) } } }
          for j in 0..<3 { for i in 0..<6 { at(7, 46, V3(px + 1.15 + Float(i) * 1.82, floor + 1.08 + Float(j) * 2.0, 2.2), [V3(0.62, 0.10, 0.06), V3(0.80, 0.82, 0.83), V3(0.90, 0.55, 0.12)][j % 3]) } }
        case 4: for j in 0..<2 { let col = [V3(0.50, 0.025, 0.028), V3(0.93, 0.36, 0.02)][j]; let h = floor + Float(j) * 3.1
          slabBox(V3(px + 5.7, h + 0.75, 2.9), V3(5.5, 0.75, 0.12), pale, 51); slabBox(V3(px + 0.3, h + 1.1, 0.2), V3(0.12, 1.1, 2.8), pale, 51); slabBox(V3(px + 11.1, h + 1.1, 0.2), V3(0.12, 1.1, 2.8), pale, 51); slabBox(V3(px + 5.7, h + 0.1, 0.2), V3(5.5, 0.1, 2.8), pale, 51)
          for d in 0..<4 { for i in 0..<10 { at(4, 45, V3(px + 0.95 + Float(i) * 1.05 + (d % 2 == 0 ? 0 : 0.4), h + 1.35 + 0.30 * Float(d) + r.range(-0.06, 0.06), 2.1 - Float(d) * 0.95), col * r.range(0.85, 1.12), turn: r.range(0, 6)) } } }
        default: for j in 0..<3 { for i in 0..<3 { for d in 0..<2 { carton(px + 1.7 + Float(i) * 4.08 - 0.05, floor + Float(j) * 2.72, 1.6 - Float(d) * 3.1, j == 1 ? pale : pale * 1.1) } } } } } } }
  m.append(meshed(V3(-1.1, -1.0, -1.1), V3(1.1, 1.0, 1.1), 0.05) { p in let l = length(V2(p.x, p.z)); return max(abs(l - 0.83) - 0.02, abs(p.y) - 0.62) }) // can labels
  return (m, out)
}

func scene(_ name: String) {
  if name.hasPrefix("can-") { let (m, p) = canScene(String(name.dropFirst(4))); let s: Float = 16.4, w = Int(400 * density)
    render(name, m, p, win: SIMD4(-s / 2, s / 2, s / Float(w), 2.1), w: w, h: w, eye: V3(0, 0, 70))
  } else if name == "racks-wide" || name == "racks-tall" { let wide = name == "racks-wide"; let (m, p) = rackScene(bays: 7); let W: Float = wide ? 112 : 44, H: Float = wide ? 38 : 38; let w = Int((wide ? 1440 : 480) * density)
    let cx: Float = wide ? 0 : 14; render(name, m, p, win: SIMD4(cx - W / 2, H - 0.8, W / Float(w), 3.6), w: w, h: Int(Float(w) * H / W), eye: V3(cx, 17, wide ? 120 : 95), alpha: false, exposure: 0.95, light: V3(-0.42, 0.62, 0.75))
  } else { print("unknown", name) }
}
