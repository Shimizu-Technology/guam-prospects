// The eleven featured items: shapes measured from the packages in the company's own ads, in wrappers with blank plates.
import Foundation
import simd

/// A closed skin over rows of points, each row running left to right across the front and starting at the back.
func skin(_ rows: [[V3]], _ uv: (Int, Int) -> V2) -> Mesh {
  var m = Mesh(); let w = rows[0].count
  for (j, row) in rows.enumerated() { for (i, p) in row.enumerated() { m.p.append(p); m.n.append(V3()); m.uv.append(uv(i, j)) } }
  for j in 0..<rows.count - 1 { for i in 0..<w - 1 { let a = UInt32(j * w + i), b = a + UInt32(w); m.i += [a, a + 1, b + 1, a, b + 1, b] } }
  for k in stride(from: 0, to: m.i.count, by: 3) { let a = Int(m.i[k]), b = Int(m.i[k + 1]), c = Int(m.i[k + 2]); let n = cross(m.p[b] - m.p[a], m.p[c] - m.p[a]); m.n[a] += n; m.n[b] += n; m.n[c] += n }
  for j in 0..<rows.count { let a = j * w, b = a + w - 1; let n = m.n[a] + m.n[b]; m.n[a] = n; m.n[b] = n } // the two ends meet at the back
  m.n = m.n.map { let l = length($0); return l > 1e-12 ? $0 / l : V3(0, 1, 0) }
  return m
}
func shifted(_ p: Part, _ by: V3) -> Part { var m = meshes[p.mesh]; m.p = m.p.map { $0 + by }; return Part(mesh: add(m), mat: p.mat) }

/// A pull ring lying on a lid: a flat loop, its rivet, and the tongue between them.
func ring(_ y: Float, at: V2, turn: Float, _ metal: Int) -> [Part] {
  func place(_ m: Mesh) -> Part { var m = m; let c = cos(turn), s = sin(turn); func spin(_ v: V3) -> V3 { V3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c) }; m.p = m.p.map { spin($0) + V3(at.x, 0, at.y) }; m.n = m.n.map(spin); return Part(mesh: add(m), mat: metal) }
  let loop = loft(0.95, 1.35, 0.95, [V2(0.42, y), V2(0.36, y + 0.13), V2(0.22, y + 0.2), V2(0.08, y + 0.16), V2(0, y + 0.06), V2(0.06, y)], segs: 56)
  var tongue = loft(0.42, 0.75, 0.3, [V2(0, y), V2(0.03, y + 0.13), V2(0.14, y + 0.16), V2(0.41, y + 0.16)], segs: 40); tongue.p = tongue.p.map { $0 + V3(0, 0, -1.25) }
  var rivet = loft(0.27, 0.27, 0.27, [V2(0, y + 0.14), V2(0.03, y + 0.23), V2(0.12, y + 0.27), V2(0.26, y + 0.28)], segs: 28); rivet.p = rivet.p.map { $0 + V3(0, 0, -1.35) }
  return [place(loop), place(tongue), place(rivet)]
}
/// Luncheon-meat tin: square shoulders, a rolled gold rim top and bottom, and a deep gold lid.
func meatTin(_ label: String) -> Item {
  let a: Float = 4.85, b: Float = 2.85, c: Float = 1.7, h: Float = 8.6
  let gold = mat(Mat(color: V4(0.93, 0.70, 0.30, 1), rough: 0.24, bump: 0.006, scale: 0.9, kind: 1))
  let body = loft(a - 0.1, b - 0.1, c, [V2(0.05, 0.3), V2(0, 0.5), V2(-0.03, h * 0.5), V2(0, h - 0.8), V2(0.04, h - 0.5)], segs: 128, v0: 0.3, v1: h - 0.5)
  let foot = loft(a, b, c, [V2(0.6, 0.2), V2(0.24, 0.03), V2(0.08, 0), V2(-0.03, 0.1), V2(-0.04, 0.26), V2(0.03, 0.38), V2(0.12, 0.4)], segs: 128)
  let roof = loft(a, b, c, [V2(0.12, h - 0.78), V2(0.0, h - 0.76), V2(-0.02, h - 0.66), V2(0.03, h - 0.55), V2(-0.02, h - 0.44), V2(-0.12, h - 0.34), V2(-0.15, h - 0.14), V2(-0.1, h - 0.03), V2(0.02, h), V2(0.16, h - 0.03), V2(0.22, h - 0.14), V2(0.28, h - 0.3), V2(0.4, h - 0.36), V2(0.6, h - 0.34), V2(0.7, h - 0.27), V2(0.82, h - 0.27), V2(0.94, h - 0.34), V2(b - 0.02, h - 0.34)], segs: 128)
  return Item(parts: [Part(mesh: add(body), mat: wrap(label, 0.24, bump: 0.008, scale: 0.6)), Part(mesh: add(foot), mat: gold), Part(mesh: add(roof), mat: gold)] + ring(h - 0.34, at: V2(-2.4, 0.1), turn: 1.35, gold), w: 2 * a + 0.3, h: h, d: 2 * b + 0.3)
}
/// Six cans in one printed film. The film pulls in between the cans, creases there, and stops short of the lids.
func filmPack(_ label: String) -> Item {
  let r: Float = 3.45, step: Float = 6.85, reach = step + r, h: Float = 12, valley: Float = 1.55
  var line: [V2] = [] // half the outline, from the back middle round the left end to the front middle
  func bulge(_ x: Float) -> Float { r - valley * pow(0.5 - 0.5 * cos(2 * .pi * x / step), 2.2) }
  for k in 0..<120 { let x = -step * Float(k) / 120; line.append(V2(x, -bulge(x))) }
  for k in 0..<100 { let g = Float.pi * Float(k) / 100; line.append(V2(-step - r * sin(g), -r * cos(g))) }
  for k in 0...120 { let x = -step + step * Float(k) / 120; line.append(V2(x, bulge(x))) }
  line += line.dropLast().reversed().map { V2(-$0.x, $0.y) }
  var run: [Float] = [0]; for k in 1..<line.count { run.append(run[k - 1] + length(line[k] - line[k - 1])) }
  let n = 460; var around: [(V2, V2)] = []; var k = 0
  for i in 0...n { let s = run.last! * Float(i) / Float(n); while k < line.count - 2 && run[k + 1] < s { k += 1 }; let t = (s - run[k]) / max(1e-6, run[k + 1] - run[k]); let p = line[k] + (line[k + 1] - line[k]) * t; let d = normalize(line[k + 1] - line[k]); around.append((p, V2(-d.y, d.x))) }
  // flip outward normals where the walk turned them in
  around = around.map { (p, q) in let c = V2(max(-step, min(step, p.x)), 0); return (p, dot(q, p - c) < 0 ? -q : q) }
  var prof: [V2] = [V2(1.5, 0.02), V2(0.7, 0), V2(0.22, 0.08), V2(0.04, 0.26)]
  for j in 1..<92 { let y = 0.26 + (h - 0.52) * Float(j) / 92; let half = abs(y - h / 2), rim = exp(-pow((half - 0.22) / 0.13, 2)) * 0.07, seam = exp(-pow(half / 0.12, 2)) * 0.06; let sag = 0.10 * sin(.pi * fmod(y, h / 2) / (h / 2)); prof.append(V2(sag - rim + seam, y)) }
  prof += [V2(0.04, h - 0.26), V2(0.2, h - 0.07), V2(0.5, h - 0.01), V2(0.9, h - 0.04), V2(1.25, h - 0.1), V2(1.32, h - 0.16)]
  var seed = Random(31); let ph = (0..<12).map { _ in seed.range(0, 6.28) }
  let rows = prof.map { q in around.map { (p, nrm) -> V3 in
    let near = min(1, max(0, (r - abs(p.y)) / valley)) * (abs(p.x) < step ? 1 : 0), end = exp(-min(q.y, h - q.y) * 0.9) // creases gather in the valleys and by the edges
    let fan = sin((p.x * 1.6 + q.y * 2.6) * (p.x > 0 ? 1 : -1) + ph[0]) * sin(q.y * 1.1 + ph[1]) * 0.075 * near + 0.05 * near * sin(q.y * 5.2 + p.x * 3 + ph[2])
    let gather = end * 0.028 * (sin(p.x * 5.3 + ph[3]) + 0.7 * sin(p.x * 9.1 + p.y * 4 + ph[4])); let o = fan + gather - q.x
    return V3(p.x + nrm.x * o, q.y + (q.x > 0.4 ? 0.03 * sin(p.x * 3.7 + p.y * 2 + ph[5]) : 0), p.y + nrm.y * o) } }
  let film = skin(rows) { i, j in V2(Float(i) / Float(n), 1 - prof[j].y / h) }
  let inner = mat(Mat(color: V4(0.012, 0.03, 0.12, 1), rough: 0.5, spec: 0.04))
  var parts = [Part(mesh: add(film), mat: wrap(label, 0.17, bump: 0.05, scale: 0.9)), Part(mesh: add(loft(step + 2.2, 2.2, 2.2, [V2(0, h - 0.5), V2(2.19, h - 0.5)], segs: 60)), mat: inner)]
  for i in -1...1 { let at = V3(Float(i) * step, 0, 0); var pr: [V2] = [V2(0.0, h - 0.6), V2(-0.02, h - 0.22), V2(0.06, h - 0.13), V2(0.16, h - 0.15), V2(0.24, h - 0.36), V2(0.4, h - 0.44)]; for k in 0..<3 { let t = 0.7 + Float(k) * 0.42; pr += [V2(t, h - 0.42), V2(t + 0.12, h - 0.36), V2(t + 0.24, h - 0.42)] }; pr.append(V2(3.2, h - 0.42))
    parts.append(shifted(Part(mesh: add(loft(3.22, 3.22, 3.22, pr, segs: 96)), mat: steel), at)); parts += ring(h - 0.4, at: V2(at.x, 0.2), turn: 0.5 + Float(i) * 0.9, steel) }
  return Item(parts: parts, w: 2 * reach, h: h, d: 2 * r)
}
/// The tall bottle: straight sides, a round shoulder pressed with a brick pattern, juice showing above and below the sleeve, a wide clear cap.
func tallboy(_ juice: UInt32, _ depth: Float, _ label: String, pulp: UInt32) -> Item {
  let r: Float = 3.6; let n = 336
  var pr: [V2] = [V2(0.02, 0.35), V2(1.6, 0.3), V2(2.5, 0.1), V2(2.95, 0)] // radius, height
  pr += curve([V2(3.1, 0), V2(3.45, 0.3), V2(3.58, 0.9), V2(3.5, 1.5), V2(3.46, 2.1)], 8); pr += [V2(3.5, 2.4), V2(3.5, 16.2)]
  pr += curve([V2(3.52, 16.4), V2(3.6, 16.8), V2(3.56, 17.6), V2(3.28, 18.7), V2(2.75, 19.6), V2(2.15, 20.15), V2(1.85, 20.5), V2(1.8, 21.2)], 16); pr.append(V2(0.02, 21.25))
  func groove(_ x: Float, _ w: Float) -> Float { let q = abs(x - x.rounded()) ; return exp(-pow(q / w, 2)) }
  let rows = pr.map { q in (0...n).map { i -> V3 in let u = Float(i) / Float(n), g = (u - 0.5) * 2 * Float.pi; var rad = q.x
    if q.y > 16.7 && q.y < 20.0 { let s = (q.y - 16.75) / 0.82, course = floor(s), fade = min(1, min(q.y - 16.7, 20.0 - q.y) / 0.15); rad -= 0.085 * fade * max(groove(s, 0.09), groove(u * 18 + (Int(course) % 2 == 0 ? 0 : 0.5), 0.055)) }
    if q.y > 0.2 && q.y < 1.3 { rad -= 0.03 * (0.5 - 0.5 * cos(g * 10)) }
    return V3(sin(g) * rad, q.y, cos(g) * rad) } }
  let body = skin(rows) { i, j in V2(Float(i) / Float(n), 0) }
  let sleeve = loft(r, r, r, [V2(0.14, 2.25), V2(0.02, 2.32), V2(0, 2.7), V2(0.015, 6), V2(0, 9.4), V2(0.015, 13), V2(0, 16), V2(0.02, 16.32), V2(0.14, 16.4)], segs: 128, v0: 2.3, v1: 16.4)
  // the cap: a clear rim, then fine upright ribs
  let y: Float = 20.75, tall: Float = 1.95, cr: Float = 2.12, m = 360
  let cp: [V2] = [V2(1.8, y), V2(cr, y + 0.02), V2(cr + 0.03, y + 0.12), V2(cr + 0.02, y + 0.28), V2(cr - 0.07, y + 0.34), V2(cr, y + 0.42), V2(cr, y + 1), V2(cr - 0.02, y + tall - 0.22), V2(cr - 0.1, y + tall - 0.05), V2(cr - 0.26, y + tall), V2(0.02, y + tall)]
  let lid = skin(cp.map { q in (0...m).map { i in let g = (Float(i) / Float(m) - 0.5) * 2 * Float.pi; let rad = q.x + (q.y > y + 0.4 && q.y < y + tall - 0.1 ? 0.045 * sin(g * 60) : 0); return V3(sin(g) * rad, q.y, cos(g) * rad) } }) { i, j in V2() }
  // juice is never perfectly clear: a soft core keeps its color while the edges stay see-through
  let core = loft(3.0, 3.0, 3.0, [V2(2.95, 0.42), V2(0.6, 0.45), V2(0.15, 0.8), V2(0, 2), V2(0, 16.8), V2(0.4, 18), V2(1.05, 19), V2(1.65, 19.8), V2(1.85, 20.8), V2(2.9, 20.9)], segs: 72)
  return Item(parts: [Part(mesh: add(core), mat: mat(Mat(color: hex(pulp), rough: 0.9, spec: 0.02))), Part(mesh: add(body), mat: liquid(juice, depth)), Part(mesh: add(sleeve), mat: wrap(label, 0.2, bump: 0.012, scale: 0.8)), Part(mesh: add(lid), mat: paint(0xf3e9e6, 0.26, spec: 0.05))], w: 2 * r, h: y + tall, d: 2 * r)
}
/// The tall drink can: drawn aluminum, necked in at both ends, bare at the rim.
func drinkCan(_ label: String) -> Item {
  let r: Float = 3.4, h: Float = 19.6
  let body = loft(r, r, r, [V2(0.62, 0.35)] + curve([V2(0.5, 0.42), V2(0.16, 0.85), V2(0, 1.5), V2(0, 4)], 8) + [V2(0, 10)] + curve([V2(0, 15), V2(0, 17.3), V2(0.14, 17.95), V2(0.42, 18.5), V2(0.5, 18.8)], 8), segs: 128, v0: 0.4, v1: 18.8)
  let foot = loft(r, r, r, [V2(1.4, 0.5), V2(1.0, 0.04), V2(0.86, 0), V2(0.74, 0.08), V2(0.6, 0.4)], segs: 96)
  let top = loft(r, r, r, [V2(0.52, h - 0.86), V2(0.55, h - 0.5), V2(0.46, h - 0.34), V2(0.34, h - 0.24), V2(0.3, h - 0.1), V2(0.36, h - 0.01), V2(0.48, h), V2(0.56, h - 0.08), V2(0.66, h - 0.5), V2(0.8, h - 0.58), V2(0.95, h - 0.5), V2(1.1, h - 0.46), V2(r - 0.02, h - 0.46)], segs: 128)
  var k = Mat(color: V4(0.8, 0.8, 0.8, 1), rough: 0.42, spec: 0.045, bump: 0.006, scale: 0.5); k.tex = tile(label)
  return Item(parts: [Part(mesh: add(body), mat: mat(k)), Part(mesh: add(foot), mat: steel), Part(mesh: add(top), mat: steel)] + ring(h - 0.46, at: V2(0, 0.5), turn: 0, steel), w: 2 * r, h: h, d: 2 * r)
}
/// The bowl cleaner: a broad flat body with one high shoulder, a white neck leaning the other way, and a ribbed red nozzle.
func bowlCleaner() -> Item {
  struct Ring { var x: Float, y: Float, tilt: Float, a: Float, b: Float, c: Float } // center, lean, half width, half depth, corner
  func run(_ s: [Ring], _ n: Int) -> [Ring] { func col(_ f: (Ring) -> Float) -> [Float] { curve(s.enumerated().map { V2(f($1), Float($0)) }, n).map(\.x) }; let x = col(\.x), y = col(\.y), t = col(\.tilt), a = col(\.a), b = col(\.b), c = col(\.c); return x.indices.map { Ring(x: x[$0], y: y[$0], tilt: t[$0], a: max(0.02, a[$0]), b: max(0.02, b[$0]), c: max(0.02, c[$0])) } }
  let n = 160
  func hull(_ rs: [Ring], ribs: (Int) -> Float = { _ in 0 }) -> [[V3]] { rs.enumerated().map { j, q in (0...n).map { i in let (p, d) = outline(Float(i) / Float(n), q.a, q.b, q.c); let k = ribs(j) * (0.5 + 0.5 * cos(Float(i) / Float(n) * 2 * .pi * 22)); let x = p.x + d.x * k; return V3(q.x + x * cos(q.tilt), q.y - x * sin(q.tilt), p.y + d.y * k) } } }
  let low = run([Ring(x: 0, y: 0.02, tilt: 0, a: 3.7, b: 2.0, c: 1.7), Ring(x: 0, y: 0.12, tilt: 0, a: 4.1, b: 2.4, c: 1.9), Ring(x: 0, y: 0.6, tilt: 0, a: 4.28, b: 2.6, c: 2.0), Ring(x: 0, y: 3, tilt: 0, a: 4.25, b: 2.65, c: 2.0), Ring(x: 0, y: 7, tilt: 0, a: 4.1, b: 2.62, c: 2.0), Ring(x: 0.02, y: 10, tilt: 0, a: 4.15, b: 2.62, c: 2.0), Ring(x: 0.05, y: 13, tilt: 0, a: 4.42, b: 2.7, c: 2.1), Ring(x: -0.02, y: 15, tilt: 0, a: 4.42, b: 2.7, c: 2.2), Ring(x: -0.3, y: 16.7, tilt: 0.02, a: 4.12, b: 2.6, c: 2.3), Ring(x: -0.72, y: 18.1, tilt: 0.05, a: 3.45, b: 2.36, c: 2.25), Ring(x: -0.95, y: 19.1, tilt: 0.1, a: 2.75, b: 2.08, c: 2.05), Ring(x: -0.92, y: 19.6, tilt: 0.16, a: 2.4, b: 1.95, c: 1.93)], 10)
  let neck = run([Ring(x: -0.92, y: 19.56, tilt: 0.16, a: 2.42, b: 1.97, c: 1.95), Ring(x: -0.76, y: 20.0, tilt: 0.24, a: 2.18, b: 1.88, c: 1.87), Ring(x: -0.42, y: 20.6, tilt: 0.38, a: 1.86, b: 1.74, c: 1.73), Ring(x: -0.02, y: 21.25, tilt: 0.52, a: 1.62, b: 1.6, c: 1.6), Ring(x: 0.25, y: 21.72, tilt: 0.54, a: 1.5, b: 1.5, c: 1.5)], 10)
  let lean: Float = 0.54, dir = V2(sin(lean), cos(lean)), from = V2(0.02, 21.32)
  let cp: [V2] = [V2(1.5, 0), V2(1.8, 0.02), V2(1.84, 0.14), V2(1.82, 0.4), V2(1.7, 0.9), V2(1.56, 1.35), V2(1.44, 1.55), V2(1.2, 1.66), V2(1.1, 1.8), V2(0.98, 2.4), V2(0.82, 3.1), V2(0.7, 3.5), V2(0.6, 3.62), V2(0.56, 3.8), V2(0.46, 3.92), V2(0.02, 3.94)]
  let top = cp.map { q in Ring(x: from.x + dir.x * q.y, y: from.y + dir.y * q.y, tilt: lean, a: q.x, b: q.x, c: q.x) }
  let red = mat(Mat(color: hex(0xc4201c), rough: 0.3, spec: 0.05))
  let blue = hull(low), lift = low.map(\.y)
  return Item(parts: [Part(mesh: add(skin(blue) { i, j in V2(Float(i) / Float(n), 1 - max(0, min(1, lift[j] / 19.5))) }), mat: wrap("i-cleaner", 0.26, bump: 0.012, scale: 0.5)), Part(mesh: add(skin(hull(neck)) { _, _ in V2() }), mat: paint(0xf3f6f8, 0.3, spec: 0.05)),
    Part(mesh: add(skin(hull(top) { j in j > 2 && j < 6 ? 0.07 : j > 7 && j < 12 ? 0.05 : 0 }) { _, _ in V2() }), mat: red)], w: 8.9, h: 24.7, d: 5.4)
}

struct Featured { var id: String; var item: Item; var across: Int; var stack: Int; var gap: Float }
func featured() -> [Featured] { [
  Featured(id: "armour-treet", item: meatTin("i-treet"), across: 3, stack: 3, gap: 0.35),
  Featured(id: "armour-premium-luncheon", item: meatTin("i-premium"), across: 3, stack: 3, gap: 0.35),
  Featured(id: "armour-potted-meat", item: can(3.2, 4.3, "i-potted", pull: true, bare: 0.08), across: 4, stack: 5, gap: 0.7),
  Featured(id: "armour-vienna-original", item: filmPack("i-vienna"), across: 1, stack: 2, gap: 0),
  Featured(id: "armour-vienna-chicken", item: filmPack("i-chicken"), across: 1, stack: 2, gap: 0),
  Featured(id: "armour-beef-stew", item: can(4.3, 9.6, "i-stew", pull: true, ribs: 0.07, bare: 0.1), across: 3, stack: 2, gap: 0.9),
  Featured(id: "arizona-fruit-punch", item: tallboy(0xe02630, 0.09, "i-punch", pulp: 0xe0202c), across: 4, stack: 1, gap: 0.4),
  Featured(id: "arizona-watermelon", item: tallboy(0xea2c22, 0.09, "i-melon", pulp: 0xe82a20), across: 4, stack: 1, gap: 0.4),
  Featured(id: "arizona-mucho-mango", item: tallboy(0xf9b428, 0.07, "i-mango", pulp: 0xffb11c), across: 4, stack: 1, gap: 0.4),
  Featured(id: "arizona-golden-bear", item: drinkCan("i-lemonade"), across: 4, stack: 1, gap: 0.7),
  Featured(id: "clorox-toilet-bowl-bleach", item: bowlCleaner(), across: 3, stack: 1, gap: 0.9)] }
