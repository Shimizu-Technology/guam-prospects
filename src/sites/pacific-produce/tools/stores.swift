// The cold store, the two open containers, the row of plain cans, the letters pressed into the trays and the name plate.
import CoreText
import Foundation
import simd
import CoreGraphics

// ---------- lettering, in the site's own typeface ----------
func lettering(_ size: CGFloat, weight: Double, width: Double) -> CTFont {
  let file = here.appendingPathComponent("../../../../node_modules/@fontsource-variable/special-gothic/files/special-gothic-latin-standard-normal.woff2")
  let base = (CTFontManagerCreateFontDescriptorsFromURL(file as CFURL) as! [CTFontDescriptor])[0]
  return CTFontCreateWithFontDescriptor(CTFontDescriptorCreateCopyWithAttributes(base, [kCTFontVariationAttribute: [2003265652: weight, 2003072104: width]] as CFDictionary), size, nil)
}
func line(_ text: String, _ font: CTFont, _ color: CGColor, spacing: CGFloat = 0) -> CTLine {
  CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: [NSAttributedString.Key(kCTFontAttributeName as String): font, NSAttributedString.Key(kCTForegroundColorAttributeName as String): color, NSAttributedString.Key(kCTKernAttributeName as String): spacing]))
}
func gray(_ v: CGFloat, _ a: CGFloat = 1) -> CGColor { CGColor(red: v, green: v, blue: v, alpha: a) }

/// What's printed on a carton: its short end or its long side. The texture is square, so everything is drawn stretched to suit `wide`, the face's width over its height.
let cartonFaces = ["SEAFOOD", "BEEF", "CHICKEN", "PORK"]
func cartonFace(_ layer: Int, _ k: Int, wide: CGFloat, side long: Bool) {
  let board: [[CGFloat]] = [[0.90, 0.93, 0.95], [0.76, 0.58, 0.39], [0.93, 0.94, 0.93], [0.70, 0.54, 0.38]], ink: [[CGFloat]] = [[0.05, 0.27, 0.43], [0.42, 0.07, 0.06], [0.05, 0.27, 0.43], [0.33, 0.08, 0.08]]
  let s = CGFloat(side)
  fill(colorMap, layer) { c in
    c.setFillColor(CGColor(red: board[k][0], green: board[k][1], blue: board[k][2], alpha: 1)); c.fill(CGRect(x: 0, y: 0, width: s, height: s))
    let color = CGColor(red: ink[k][0], green: ink[k][1], blue: ink[k][2], alpha: 1)
    c.scaleBy(x: 1 / wide, y: 1); let W = s * wide
    c.setFillColor(color); c.fill(long ? CGRect(x: 0, y: 0, width: W * 0.045, height: s) : CGRect(x: 0, y: s * 0.10, width: W, height: s * 0.045))
    let room = W * (long ? 0.62 : 0.84); var size = s * (wide > 2 ? 0.52 : 0.40); var l = line(cartonFaces[k], lettering(size, weight: 700, width: 88), color); let w0 = CTLineGetTypographicBounds(l, nil, nil, nil)
    if w0 > Double(room) { size *= room / CGFloat(w0); l = line(cartonFaces[k], lettering(size, weight: 700, width: 88), color) }
    let w = CGFloat(CTLineGetTypographicBounds(l, nil, nil, nil)); c.textPosition = CGPoint(x: long ? W * 0.10 : (W - w) / 2, y: s * (k == 0 ? 0.36 : 0.41)); CTLineDraw(l, c)
    // The source calls the meats frozen. It doesn't say so for the seafood.
    if k == 0 { return }
    let sub = line("KEEP FROZEN", lettering(s * 0.115, weight: 600, width: 100), color, spacing: s * 0.008); c.textPosition = CGPoint(x: long ? W * 0.10 : (W - CGFloat(CTLineGetTypographicBounds(sub, nil, nil, nil))) / 2, y: s * 0.225); CTLineDraw(sub, c)
  }
}

// ---------- building blocks: x along the aisle, y up, z toward the eye. One unit is 10 cm. ----------
func boxMesh(_ b: V3, _ r: Float) -> Mesh { meshed(-b - 0.15, b + 0.15, max(0.045, min(b.x, min(b.y, b.z)) / 22)) { sdBox($0, b, r) } }
/// A printed face, one unit each way from its middle, looking toward the eye.
func faceMesh() -> Mesh { Mesh(p: [V3(-1, -1, 0), V3(1, -1, 0), V3(1, 1, 0), V3(-1, 1, 0)], n: Array(repeating: V3(0, 0, 1), count: 4), i: [0, 1, 2, 0, 2, 3], uv: [V2(0, 1), V2(1, 1), V2(1, 0), V2(0, 0)]) }

struct Set {
  var m: [Mesh] = [], out: [Placed] = [], r = Random(4242)
  let carton = 0, block = 1, wall = 2, face = 3, can = 4, fan = 5, ring = 6
  init() {
    m = [boxMesh(V3(2.0, 1.35, 1.5), 0.05), boxMesh(V3(1, 1, 1), 0.03), plane(400), faceMesh()]
    // a closed 10 lb. size can: ribbed body, a rolled seam top and bottom, and the welded seam down one side
    m.append(meshed(V3(-1.0, -1.05, -1.0), V3(1.0, 1.05, 1.0), 0.022) { p in let l = length(V2(p.x, p.z)), y = abs(p.y); let rib = 0.014 * sin(p.y * 26) * smooth(0.52, 0.44, y)
      let body = max(l - 0.775 - rib, y - 0.86), seam = length(V2(l - 0.79, y - 0.865)) - 0.030, weld = max(max(abs(p.x) - 0.035, abs(l - 0.775) - 0.022), max(y - 0.86, -p.z)); return min(min(body, seam), weld) * 0.9 })
    // one fan: a hub and five pitched blades, axis along z
    m.append(meshed(V3(-1.0, -1.0, -0.2), V3(1.0, 1.0, 0.2), 0.03) { p in let l = length(V2(p.x, p.y)), a = atan2(p.y, p.x); let k = a * 5 / (2 * .pi) + l * 0.25; let b = (k - floor(k) - 0.5) * 2 * .pi / 5 * max(l, 0.2)
      return min(max(l - 0.24, abs(p.z) - 0.14), max(max(abs(p.z - b * 0.35) - 0.025, abs(b) - 0.36), l - 0.92)) * 0.6 })
    // its guard: rings and spokes
    m.append(meshed(V3(-1.15, -1.15, -0.2), V3(1.15, 1.15, 0.2), 0.022) { p in let l = length(V2(p.x, p.y)), a = atan2(p.y, p.x); var d = length(V2(l - 1.02, p.z)) - 0.075; for q: Float in [0.28, 0.48, 0.68, 0.86] { d = min(d, length(V2(l - q, p.z - 0.08)) - 0.016) }
      let w = (a / (2 * .pi) * 8 - floor(a / (2 * .pi) * 8) - 0.5) * 2 * .pi / 8 * l; return min(d, max(length(V2(w, p.z - 0.06)) - 0.018, l - 1.02)) })
  }
  mutating func put(_ mesh: Int, _ mat: UInt32, _ p: V3, _ c: V3 = V3(1, 1, 1), scale s: V3 = V3(1, 1, 1), turn a: Float = 0, about: V3 = V3(0, 1, 0), w: Float = 1) {
    var k = simd_float4x4(simd_quatf(angle: a, axis: about)) * simd_float4x4(diagonal: SIMD4(s.x, s.y, s.z, 1)); k.columns.3 = SIMD4(p.x, p.y, p.z, 1); out.append(Placed(mesh: mesh, mat: mat, m: k, seed: r.next(), tint: SIMD4(c.x, c.y, c.z, w))) }
  mutating func slab(_ c: V3, _ h: V3, _ col: V3, _ mat: UInt32 = 51) { put(block, mat, c, col, scale: h) }
  /// A carton of any size, its front at z + 1.5. Printed, or plain with its seam of tape and sometimes a paper label.
  mutating func box(_ x: Float, _ y: Float, _ z: Float, _ c: V3, w: Float = 4, h: Float = 2.7, mat: UInt32 = 50, printed layer: Int? = nil, shade: Float = 1, slack: Float = 0.03) {
    let t = r.range(-slack, slack), mid = V3(x, y + h / 2, z); func out(_ dx: Float, _ dy: Float, _ up: Float) -> V3 { mid + V3(dx * cos(t) + up * sin(t), dy, up * cos(t) - dx * sin(t)) }
    put(carton, mat, mid, c, scale: V3(w / 4, h / 2.7, 1), turn: t); if mat == 55 { return }
    if let k = layer {
      put(face, 61, out(0, 0, 1.506), V3(Float(k), shade, 0), scale: V3(w * 0.485, h * 0.477, 1), turn: t)
      if r.range(0, 1) > 0.45 { put(block, 54, out(r.range(-0.12, 0.12), h * 0.5 - 0.2, 1.505), V3(0.72, 0.66, 0.55) * r.range(0.85, 1.1), scale: V3(0.2, r.range(0.14, 0.22), 0.012), turn: t) }
      return }
    put(block, 54, out(r.range(-0.08, 0.08), 0, 1.5), c * r.range(1.08, 1.24), scale: V3(r.range(0.16, 0.24), h / 2 + 0.01, 0.015), turn: t)
    if r.range(0, 1) > 0.35 { put(block, 54, out(w * (r.range(0, 1) > 0.5 ? 0.27 : -0.27), h * r.range(-0.22, 0.12), 1.505), V3(0.86, 0.87, 0.88), scale: V3(w * r.range(0.10, 0.15), h * 0.11, 0.012), turn: t) }
  }
  /// A foam cooler with a lid that sits proud of it, held shut with tape.
  mutating func cooler(_ x: Float, _ y: Float, _ z: Float, w: Float, h: Float, shade: Float) {
    let foam = V3(0.90, 0.92, 0.93) * shade, lid = h * 0.26, t = r.range(-0.03, 0.03)
    put(carton, 50, V3(x, y + (h - lid) / 2, z - 0.06), foam, scale: V3((w - 0.16) / 4, (h - lid) / 2.7, 1), turn: t)
    put(carton, 50, V3(x, y + h - lid / 2, z), foam * 1.05, scale: V3(w / 4, lid / 2.7, 1), turn: t)
    for q: Float in [-0.28, 0.28] { put(block, 54, V3(x + w * q, y + h - lid, z + 1.52), V3(0.62, 0.70, 0.74), scale: V3(0.13, lid * 0.85, 0.02), turn: t) }
  }
  mutating func pallet(_ x: Float, _ y: Float, half: Float = 5.6, z: Float = -0.6) { let wood = r.range(0.82, 1.12); for q in 0..<3 { slab(V3(x - (half - 0.9) + Float(q) * (half - 0.9), y + 0.5, z), V3(0.5, 0.42, 3.9), V3(0.44, 0.33, 0.22) * wood, 50) }; slab(V3(x, y + 1.06, z), V3(half, 0.13, 4.0), V3(0.50, 0.38, 0.26) * wood, 50) }
}

/// Racks either side of the door, cooler units on the wall above it.
func coldStore() -> ([Mesh], [Placed]) {
  var s = Set(); let W: Float = 25.2, tiers: [Float] = [1.6, 13.2, 24.4], bays = 7
  let steelBlue = V3(0.05, 0.12, 0.20), beam = V3(0.60, 0.68, 0.74), kraft = V3(0.50, 0.35, 0.21), white = V3(0.78, 0.81, 0.83), pale = V3(0.42, 0.57, 0.68), panel = V3(0.72, 0.78, 0.82)
  // What stands in each bay, from the floor up, left and right. -1 is an empty place.
  let loads = [[[0, 4], [3, 2], [1, 5]], [[2, 0], [5, 1], [4, 3]], [[5, 1], [4, 0], [3, 2]], [[0, 2], [3, 5], [1, 4]], [[4, 5], [0, 3], [2, 1]], [[1, 0], [2, 4], [5, 3]]]
  s.put(s.wall, 56, V3(0, 0, -9), panel); s.slab(V3(0, -1.0, 4), V3(300, 1.0, 40), V3(0.27, 0.32, 0.36), 52); s.slab(V3(0, 0.6, -8.8), V3(300, 0.6, 0.35), V3(0.35, 0.40, 0.44))
  for b in 0...bays { let x = (Float(b) - Float(bays) / 2) * W; for z: Float in [3.6, -5.6] { s.slab(V3(x, 20, z), V3(0.42, 22, 0.42), steelBlue) }; for k in 0..<8 { s.slab(V3(x, 3 + Float(k) * 5, -1), V3(0.16, 0.16, 4.4), steelBlue) } }
  for b in 0..<bays where b != bays / 2 { let x0 = (Float(b) - Float(bays) / 2) * W + 0.42
    for (ti, y) in tiers.enumerated() { if ti > 0 { s.slab(V3(x0 + W / 2 - 0.42, y - 0.75, 3.7), V3(W / 2 - 0.42, 0.55, 0.22), beam); s.slab(V3(x0 + W / 2 - 0.42, y - 0.12, -1), V3(W / 2 - 0.42, 0.06, 4.4), beam * 0.6) }
      for half in 0..<2 { let px = x0 + 6.7 + Float(half) * 12.1 + s.r.range(-0.35, 0.35), floor = y + 1.2, kind = loads[b < bays / 2 ? b : b - 1][ti][half]; if kind < 0 { continue }; s.pallet(px, y)
        // Each load has its own carton, and is stacked its own way: 0 kraft, 1 white in film, 2 low kraft, 3 pale in film, 4 tall white, 5 dark kraft.
        let (c, w, h, rows): (V3, Float, Float, Int) = [(kraft, 4.05, 2.7, 3), (white, 4.0, 2.45, 3), (kraft * 1.12, 6.1, 1.75, 4), (pale, 6.0, 2.95, 2), (white, 3.05, 3.6, 2), (kraft * 0.80, 4.05, 2.2, 3)][kind]
        let wrapped = kind == 1 || kind == 3, across = w > 5 ? 2 : w > 3.5 ? 3 : 4, short = s.r.range(0, 1) > 0.5 ? 1 : 0
        for j in 0..<rows { let top = !wrapped && j == rows - 1; for i in 0..<across { if top && (short == 1 ? i == across - 1 : i == 0) && kind != 4 { continue }; for d in 0..<2 {
          let x = px + (Float(i) - Float(across - 1) / 2) * (w + 0.05) + (wrapped ? 0 : s.r.range(-0.07, 0.07)), z = 1.6 - Float(d) * 3.05 + (wrapped ? 0 : s.r.range(-0.14, 0.10))
          s.box(x, floor + Float(j) * (h + 0.01), z, c * s.r.range(wrapped ? 0.95 : 0.84, 1.06), w: w, h: h, mat: wrapped ? 55 : 50) } } } } } }
  // the door bay
  let doorW: Float = 7.2, dx: Float = -4.7; s.slab(V3(dx, 11, -8.7), V3(doorW + 0.7, 11.4, 0.35), V3(0.50, 0.57, 0.62)); s.slab(V3(dx - 0.2, 10.8, -8.1), V3(doorW, 10.6, 0.45), V3(0.84, 0.88, 0.90)); s.slab(V3(dx + doorW - 1.8, 11, -7.4), V3(0.16, 1.5, 0.16), V3(0.10, 0.13, 0.16)); s.slab(V3(dx - 0.2, 2.2, -7.62), V3(doorW - 0.3, 1.9, 0.04), V3(0.45, 0.50, 0.54), 54)
  s.slab(V3(dx, 22.8, -7.8), V3(doorW + 0.9, 0.35, 0.35), V3(0.42, 0.48, 0.53))
  // one evaporator, three fans, iced along its lower edge
  let ey: Float = 30.6; s.slab(V3(0, ey, -5.6), V3(10.6, 3.3, 2.7), V3(0.80, 0.84, 0.86)); s.slab(V3(0, ey - 3.6, -5.6), V3(10.9, 0.3, 3.0), V3(0.66, 0.72, 0.76))
  for x: Float in [-6.9, 0, 6.9] { s.put(s.block, 51, V3(x, ey, -2.92), V3(0.020, 0.028, 0.036), scale: V3(2.75, 2.75, 0.05)); s.put(s.fan, 51, V3(x, ey, -2.6), V3(0.36, 0.41, 0.46), scale: V3(2.7, 2.7, 1.2), turn: x, about: V3(0, 0, 1)); s.put(s.ring, 51, V3(x, ey, -2.4), V3(0.72, 0.78, 0.82), scale: V3(2.75, 2.75, 2)) }
  // a part load waiting beside the door, which stays clear
  s.pallet(7.6, 0, half: 4.2, z: -2.6); for j in 0..<3 { for i in 0..<2 { if j == 2 && i == 1 { continue }; for d in 0..<2 { s.box(7.6 - 2.05 + Float(i) * 4.1, 1.2 + Float(j) * 2.72, -0.5 - Float(d) * 3.05, (j == 1 ? white : kraft) * s.r.range(0.86, 1.04), h: 2.7, slack: 0.05) } } }
  return (s.m, s.out)
}

/// The back of a refrigerated container, doors open, stacked with cartons.
func container(_ loads: [Int]) -> ([Mesh], [Placed]) {
  // height of each kind's carton, as its load is stacked. Seafood comes in flat ones and in taller ones.
  for (k, h) in [1.66, 2.95, 2.2, 2.5].enumerated() { cartonFace(k * 2, k, wide: (k == 2 ? 4.1 : 3.45) / h, side: false); cartonFace(k * 2 + 1, k, wide: 4.75 / h, side: true) }
  cartonFace(8, 0, wide: 4.1 / 2.52, side: false)
  var s = Set(); let hw: Float = 13.2, hh: Float = 10.6, deep: Float = 22; let shell = V3(0.80, 0.84, 0.86), post = V3(0.70, 0.75, 0.78)
  s.slab(V3(0, 0, -deep * 2), V3(hw + 1, hh + 1, 0.2), shell); for x: Float in [-1, 1] { s.slab(V3(x * (hw + 0.35), 0, -deep), V3(0.35, hh + 1, deep), shell); s.slab(V3(x * (hw + 0.75), 0, 0.1), V3(0.80, hh + 1.4, 0.5), post) }
  for y: Float in [-1, 1] { s.slab(V3(0, y * (hh + 0.35), -deep), V3(hw + 0.7, 0.35, deep), y < 0 ? V3(0.55, 0.60, 0.64) : shell); s.slab(V3(0, y * (hh + 0.75), 0.1), V3(hw + 1.5, 0.75, 0.5), post) }
  // the ribbed floor's ends
  for i in 0..<44 { s.slab(V3(-hw + 0.3 + Float(i) * 0.6, -hh + 0.16, -2), V3(0.12, 0.16, 2.3), V3(0.62, 0.66, 0.69)) }
  // doors folded back, each with two lock rods
  for x: Float in [-1, 1] { let a: Float = 0.20; let mid = V3(x * (hw + 1.5 + 3.1), 0, 1.4 + 0.5); s.put(s.block, 51, mid, V3(0.86, 0.89, 0.91), scale: V3(3.2, hh + 1.1, 0.38), turn: x * a); for q: Float in [-1.2, 1.35] { let p = mid + V3(q, 0, 0.72 - x * q * sin(a)); s.put(s.block, 51, p, V3(0.45, 0.50, 0.54), scale: V3(0.13, hh + 1.0, 0.13)); for y: Float in [-0.72, 0, 0.72] { s.put(s.block, 51, p + V3(0, y * hh, -0.1), V3(0.38, 0.43, 0.47), scale: V3(0.36, 0.32, 0.2)) } } }
  // Three loads across, each stacked its own way. Loads that interlock turn every other row, long side then short end.
  let board = [V3(0.76, 0.81, 0.84), V3(0.50, 0.34, 0.20), V3(0.78, 0.80, 0.79), V3(0.42, 0.29, 0.18)]
  for (n, load) in loads.enumerated() { let (h, rows): (Float, Int) = [(1.66, 10), (2.95, 6), (2.2, 8), (2.5, 7), (2.52, 7)][load], k = load == 4 ? 0 : load
    let x0 = -8.42 + Float(n) * 8.42 + s.r.range(-0.08, 0.08), lean = s.r.range(-0.022, 0.022), front = -4.3 + s.r.range(-0.35, 0.25), locked = load != 2 && load != 4
    for j in 0..<rows { let flip = j % 2 == 1; for i in 0..<2 {
      let long = locked && (i == 0) != flip, w: Float = locked ? (long ? 4.75 : 3.45) : 4.1; let x = locked ? (i == 0 ? -4.12 + w / 2 : 4.12 - w / 2) : (Float(i) - 0.5) * 4.14
      // The top row is a few short, and the next load shows behind it.
      let gone = j == rows - 1 && (n + i) % 3 == 1; let at = V3(x0 + x + lean * Float(j) * h * 0.35 + s.r.range(-0.05, 0.05), -hh + 0.34 + Float(j) * (h + 0.012), front + s.r.range(-0.16, 0.16))
      let shade = s.r.range(0.80, 1.04), plain = (i * 5 + j * 3 + n * 2) % 7 == 0
      // Seafood comes packed all sorts of ways: about four in ten say so, and the rest are waxed, taped or foam.
      if k == 0 && !gone { let wide = load == 4 ? 8 : (long ? 1 : 0), way = [0, 2, 1, 0, 3, 0, 2, 0, 1, 3, 0, 1, 0, 2, 1][(j * 4 + i * 7 + n * 5) % 15]
        switch way {
        case 0: s.box(at.x, at.y, at.z, board[0] * shade, w: w, h: h, printed: wide, shade: shade, slack: 0.028)
        case 1: s.box(at.x, at.y, at.z, V3(0.74, 0.80, 0.84) * shade, w: w, h: h, mat: 55)
        case 2: s.box(at.x, at.y, at.z, (j % 3 == 0 ? board[1] * 1.12 : V3(0.62, 0.69, 0.73)) * shade, w: w, h: h, slack: 0.028)
        default: s.cooler(at.x, at.y, at.z, w: w, h: h, shade: s.r.range(0.92, 1.04)) }
      } else if !gone { s.box(at.x, at.y, at.z, board[k] * shade, w: w, h: h, printed: plain ? nil : load == 4 ? 8 : k * 2 + (long ? 1 : 0), shade: shade, slack: 0.028) }
      if j >= rows - 2 { s.box(x0 + x, at.y - 0.3, front - 3.6, board[k] * 0.8, w: w, h: h) } } } }
  return (s.m, s.out)
}

/// Closed cans on a steel shelf. No labels, because they stand for all of them.
/// A wide shelf runs off both ends with gaps on top. A short one is a tidy stack, every can whole.
/// Each one is turned and leans its own way, so no two catch the light alike, and there's daylight between them.
func canShelf(_ n: Int, whole: Bool = false) -> ([Mesh], [Placed]) {
  var s = Set(); let step: Float = 1.70; let x0 = -Float(n - 1) / 2 * step
  func can(_ x: Float, _ y: Float, _ z: Float) {
    let shade = s.r.range(0.78, 1.08), warm = s.r.range(-0.03, 0.03), lean = s.r.range(-0.075, 0.075), across = s.r.range(0, 1) > 0.5
    s.put(s.can, 40, V3(x, y, z), V3(shade + warm, shade, shade - warm), turn: s.r.range(1.9, 4.4)); let k = s.out.count - 1 // the weld stays at the back
    s.out[k].m = s.out[k].m * simd_float4x4(1); var tilt = simd_float4x4(simd_quatf(angle: across ? lean : lean * 0.5, axis: V3(0, 1, 0)) * simd_quatf(angle: -abs(lean) * 0.6, axis: V3(1, 0, 0))); tilt.columns.3 = SIMD4(0, 0, 0, 1)
    let at = s.out[k].m.columns.3; s.out[k].m.columns.3 = SIMD4(0, 0, 0, 1); s.out[k].m = tilt * s.out[k].m; s.out[k].m.columns.3 = at }
  let bare: Swift.Set<Int> = [4, 5, 11, 17, 18, 19, 23]
  for i in 0..<n { can(x0 + Float(i) * step + s.r.range(-0.02, 0.02), 0.895, s.r.range(-0.12, 0.12)) }
  for i in 0..<n - 1 where whole || !bare.contains(i) { can(x0 + (Float(i) + 0.5) * step + s.r.range(-0.03, 0.03), 0.895 + 1.79, s.r.range(-0.12, 0.12)) }
  s.slab(V3(0, -0.13, -0.8), V3(60, 0.13, 1.9), V3(0.6, 0.63, 0.65), 40)
  return (s.m, s.out)
}

/// How deep each letter is pressed, from 0 on the flat to 1 inside a stroke, with soft shoulders.
final class Letters: @unchecked Sendable {
  let q: Float, W: Int, H: Int, half: V2; var depth: [Float]
  init(_ l: Layout, _ stamps: [Stamp]) {
    let u = l.unitsPerCm, q = u < 20 ? Float(64) : 40; self.q = q; half = V2(l.width, l.height) / (2 * u); let W = Int(l.width / u * q), H = Int(l.height / u * q); self.W = W; self.H = H
    var px = [UInt8](repeating: 0, count: W * H); let k = CGFloat(q / u)
    let c = CGContext(data: &px, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0)!
    for s in stamps { let t = line(s.text, lettering(CGFloat(s.size) * k, weight: 600, width: 88), gray(1), spacing: CGFloat(s.size) * k * 0.07); c.textPosition = CGPoint(x: CGFloat(s.x) * k, y: CGFloat(H) - CGFloat(s.y) * k); CTLineDraw(t, c)
      print(" stamp", s.text, "ends at", s.x + Float(CTLineGetTypographicBounds(t, nil, nil, nil) / k)) }
    var soft = px.map { Float($0) / 255 }
    do { for (dx, dy) in [(1, 0), (0, 1)] { let from = soft; soft.withUnsafeMutableBufferPointer { b in nonisolated(unsafe) let o = b
      DispatchQueue.concurrentPerform(iterations: H - 2) { j in let y = j + 1; for x in 1..<W - 1 { let i = x + W * y, d = dx + W * dy; o[i] = from[i] * 0.5 + (from[i - d] + from[i + d]) * 0.25 } } } } }
    depth = soft
  }
  func at(_ p: V2) -> Float { let x = min(max((p.x + half.x) * q - 0.5, 0), Float(W) - 1.001), y = min(max((half.y - p.y) * q - 0.5, 0), Float(H) - 1.001); let i = Int(x), j = Int(y), a = x - Float(i), b = y - Float(j)
    return mixf(mixf(depth[i + W * j], depth[i + 1 + W * j], a), mixf(depth[i + W * (j + 1)], depth[i + 1 + W * (j + 1)], a), b) }
}

/// The small steel plate the name sits on. The page sets the name on it in live type, so it stays sharp at every size.
func namePlate(_ w: Float, _ h: Float) -> ([Mesh], [Placed]) {
  func height(_ p: V2) -> Float { let e = -sdRect(p, V2(w, h) / 2 - 0.02, h * 0.22); return 0.5 + 0.05 * exp(-pow((e - 0.13) / 0.06, 2)) - (e < 0.09 ? (0.09 - e) * (0.09 - e) * 22 : 0) }
  let st: Float = 1 / 40; let nx = Int(w / st) + 1, ny = Int(h / st) + 1; var m = Mesh()
  for y in 0..<ny { for x in 0..<nx { let p = V2(-w / 2 + Float(x) * st, -h / 2 + Float(y) * st), e: Float = 0.012; m.p.append(V3(p.x, p.y, height(p))); m.n.append(normalize(V3(height(p - V2(e, 0)) - height(p + V2(e, 0)), height(p - V2(0, e)) - height(p + V2(0, e)), 2 * e))) } }
  for y in 0..<ny - 1 { for x in 0..<nx - 1 { let p = V2(-w / 2 + (Float(x) + 0.5) * st, -h / 2 + (Float(y) + 0.5) * st); if sdRect(p, V2(w, h) / 2 - 0.02, h * 0.22) > 0 { continue }; let a = UInt32(x + nx * y), b = a + 1, c = a + UInt32(nx), d = c + 1; m.i += [a, b, d, a, d, c] } }
  return ([m, plane(400)], [Placed(mesh: 0, mat: 57, m: matrix_identity_float4x4, seed: 0.3), Placed(mesh: 1, mat: 1, m: matrix_identity_float4x4, seed: 0)])
}

func scene(_ name: String) {
  let cold = V3(0.90, 1.0, 1.09)
  if name == "can" { let (m, p) = emptyCan(); let s: Float = 16.4, w = Int(400 * density)
    render(name, m, p, win: SIMD4(-s / 2, s / 2, s / Float(w), 2.1), w: w, h: w, eye: V3(0, 0, 70)); return }
  func shot(_ k: ([Mesh], [Placed]), _ wide: Float, _ W: Float, _ H: Float, cx: Float = 0, top: Float, z: Float = 3.6, eye: V3, exposure: Float = 1, tint: V3 = V3(1, 1, 1), light: V3 = V3(-0.42, 0.62, 0.75)) {
    let w = Int(wide * density); render(name, k.0, k.1, win: SIMD4(cx - W / 2, top, W / Float(w), z), w: w, h: Int(Float(w) * H / W), eye: eye, exposure: exposure, light: light, tint: tint) }
  switch name {
  case "store-wide": shot(coldStore(), 1440, 112, 38, top: 37.2, eye: V3(0, 17, 120), exposure: 0.74, tint: cold)
  case "store-tall": shot(coldStore(), 480, 44, 38, cx: 7, top: 37.2, eye: V3(7, 17, 95), exposure: 0.74, tint: cold)
  case "origin-asia": shot(container([0, 4, 0]), 720, 36, 24.4, top: 12.2, z: 0.6, eye: V3(0, 1, 74), exposure: 0.72, tint: cold, light: V3(-0.34, 0.44, 0.83))
  case "origin-us": shot(container([1, 2, 3]), 720, 36, 24.4, top: 12.2, z: 0.6, eye: V3(0, 1, 74), exposure: 0.72, tint: cold, light: V3(-0.34, 0.44, 0.83))
  case "origin-cans": shot(canShelf(14, whole: true), 1256, 21, 4.6, top: 4.25, z: 0.8, eye: V3(0, 3.4, 48))
  case "origin-cans-phone": shot(canShelf(8, whole: true), 390, 14.0, 4.6, top: 4.25, z: 0.8, eye: V3(0, 3.4, 40))
  case "name": let w: Float = 12.4, h: Float = 2.4; render(name, namePlate(w, h).0, namePlate(w, h).1, win: SIMD4(-w / 2, h / 2, w / Float(Int(208 * density)), 0.5), w: Int(208 * density), h: Int(Float(Int(208 * density)) * h / w), eye: V3(0, 0, 60))
  default: print("unknown", name)
  }
}
