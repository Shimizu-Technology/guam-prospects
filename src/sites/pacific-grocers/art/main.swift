// Stocks the shelf and renders it. Usage: see draw.sh.
import Foundation
import Metal
import simd
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

setbuf(stdout, nil)
let args = CommandLine.arguments
let here = URL(fileURLWithPath: args[1]), labelDir = URL(fileURLWithPath: args[2]), outDir = URL(fileURLWithPath: args[3]), spp = Int(args[4])!, density = Float(args[5])!

struct Placed { var part: Part; var m: simd_float4x4; var mask: UInt32 }
var placed: [Placed] = []
let clear: Set<Int32> = [2]
func put(_ it: Item, _ at: V3, turn: Float = 0, tip: Float = 0, scale: Float = 1, subject: Bool = false) {
  var m = simd_float4x4(simd_quatf(angle: turn, axis: V3(0, 1, 0)) * simd_quatf(angle: tip, axis: V3(1, 0, 0))) * simd_float4x4(diagonal: V4(scale, scale, scale, 1)); m.columns.3 = V4(at.x, at.y, at.z, 1)
  for p in it.parts { placed.append(Placed(part: p, m: m, mask: subject ? 4 : clear.contains(mats[p.mat].kind) ? 2 : 1)) }
}
func fixed(_ m: Mesh, _ k: Int) { placed.append(Placed(part: Part(mesh: add(m), mat: k), m: matrix_identity_float4x4, mask: 1)) }

// ---------- stock ----------
let front: Float = -1.2, back: Float = -44, pitch: Float = 38
struct Row { var item: Item; var facings: Int; var stack = 1; var gap: Float = 0.5; var rows = 4; var tray = false }


strength = 0.85
let corned = tin(4.7, 2.9, 1.5, 8.4, "tin-red", taper: 0.0)
let smallFish = can(3.4, 6, "small-blue"), tomato = can(3.75, 10.9, "can-tomato", ribs: 0.13), corn = can(3.75, 10.9, "can-corn", ribs: 0.13), peach = can(3.75, 10.9, "can-peach", ribs: 0.13), milk = can(3.75, 9.6, "can-milk", ribs: 0.11), coco = can(3.75, 10.9, "can-coco", ribs: 0.13)
let tenTomato = can(7.8, 17.4, "ten-tomato", ribs: 0.2, bare: 1.5), tenBean = can(7.8, 17.4, "ten-bean", ribs: 0.2, bare: 1.5)
let coffee = canister(5.25, 16.6, "canister-orange", lid: 0x5d2f17), tea = canister(5.25, 16.6, "canister-teal", lid: 0xf7efd8)
let soy = soyBottle(), oil = oilBottle(), punch = juiceBottle(0xe0303a, 0.10, "juice-red", 0xffffff), lime = juiceBottle(0xf0d040, 0.07, "juice-green", 0x15803a), hot = hotBottle(), vinegar = vinegarJug(), ketchup = squeeze()
let nut = jar(4.3, 13, "jar-brown", fill: paint(0x9a5a26, 0.22), lid: 0xcf1f1a), mayo = jar(4.3, 13, "jar-white", fill: paint(0xf6efd6, 0.2), lid: 0xffd21f), kimchi = jar(5.2, 14.5, "jar-kimchi", fill: paint(0xb92c12, 0.2, bump: 0.5, scale: 0.8), lid: 0x15803a)
let cupRed = cup(5.3, 8, "cup-red", lid: 0xe8e3d5), cupGreen = cup(5.3, 8, "cup-green", lid: 0xf0a410), paste = tub(6.6, 5, 10, "tub-red", lid: 0xb3130f)
let cereal = carton(20, 29.5, 6, "box-sun", top: 0xf3701a), rings = carton(18, 26, 6, "box-pink", top: 0xd61f5c), crackers = carton(18, 23.5, 6, "box-blue", top: 0x0a2c66), brick = carton(9.4, 16.5, 6.3, "box-tea", top: 0x2a63a8), pasta = carton(14, 27.5, 5, "box-pasta", top: 0x0f4672)
let chipR = bag(19, 28, 8, "bag-red", seed: 3), chipO = bag(19, 28, 8, "bag-orange", seed: 5), noodleG = multipack(20.5, 13, 11, "bag-green", seed: 9), noodleR = multipack(20.5, 13, 11, "bag-purple", seed: 14)
let riceB = bag(28, 35, 10, "rice-blue", seed: 21, film: false, sag: 0.5), riceR = bag(28, 35, 10, "rice-red", seed: 25, film: false, sag: 0.5), flour = carton(12, 19.5, 9, "flour", top: 0xffffff, rough: 0.7)
let bleach = handleJug(0xf4f6f7, "jug-blue", 0x1a5cc0), soyGallon = handleJug(0x451c0b, "jug-green", 0xc02a20), towel = canister(6.1, 26, "towel", lid: 0xf4f3ee)
let cookie = canister(10, 7.5, "cookie", lid: 0x0a2c66)
let cutCase = mat(Mat(color: hex(0xc99a62), rough: 0.85, spec: 0.03, bump: 0.05, scale: 0.35, kind: 5))
strength = 1

/// Fills one side of a deck, working away from the gap.
func stock(_ rows: [Row], y: Float, from: Float, side: Float, seed: Int, limit: Float = 128) {
  var r = Random(seed), x = from
  for row in rows { let it = row.item; let x0 = x
    for _ in 0..<row.facings { let cx = side * (x + it.w / 2); if x > limit { return }
      var z = front - it.d / 2 - r.range(0, 0.7); var k = 0
      while z - it.d / 2 > back && k < row.rows { var yy = y
        for _ in 0..<max(1, row.stack - (k > 0 && r.next() < 0.12 ? 1 : 0)) { let loose = it.d == it.w; put(it, V3(cx + r.range(-0.18, 0.18), yy, z + r.range(-0.2, 0.2)), turn: r.range(-1, 1) * (loose ? 0.16 : 0.022)); yy += it.h }
        z -= it.d + 0.35; k += 1 }
      x += it.w + row.gap }
    if row.tray { let a = side * (x0 - 0.25), b = side * (x - 0.15), l = min(a, b), r = max(a, b) // a shipping case, cut down to show the goods
      fixed(slab(l, r, y, y + 3.6, front - 0.1, front + 0.25), cutCase); for e in [l, r - 0.3] { fixed(slab(e, e + 0.3, y, y + 5.4, back + 6, front + 0.1), cutCase) }; x += 0.5 }
    x += 0.5 }
}
let brandBlue = paint(0x0b4596, 0.28, spec: 0.05), white = paint(0xe9edf2, 0.35), channel = paint(0xf4f6f8, 0.22, spec: 0.06)
let deckSteel = mat(Mat(color: hex(0xd3dbe6), rough: 0.36, spec: 0.05, kind: 3)), perforated = mat(Mat(color: hex(0x2f6fc4), rough: 0.55, spec: 0.03, kind: 4)), upright = paint(0xc6cfdb, 0.4), slot = paint(0x101a2c, 0.9)
let tagW = wrap("tag-white", 0.5), tagY = wrap("tag-yellow", 0.5)
var dust: [V4] = [V4()]

func shelfCase(_ x: Float, decks: [Float], top: Float, tags: Bool = true, hush: Float = 0) {
  fixed(panel(V3(-x, decks.min()! - 4, back - 1), V3(2 * x, 0, 0), V3(0, top - decks.min()! + 4, 0)), perforated)
  for y in decks {
    fixed(slab(-x, x, y - 2.6, y, back - 1, 0.1), deckSteel)
    fixed(slab(-x, x, y - 4.7, y + 0.35, 0.1, 0.55), brandBlue)   // price rail
    fixed(slab(-x, x, y - 0.35, y + 0.55, 0.55, 1.0), brandBlue)
    fixed(slab(-x, x, y - 4.9, y - 4.1, 0.55, 1.0), brandBlue)
    if tags { var r = Random(Int(y) + 400); var tx = -x + r.range(3, 10)
      while tx < x { if abs(tx) > hush || y != 0 { let k = r.next() < 0.24 ? tagY : tagW; let w: Float = 7; fixed(panel(V3(tx, y - 3.95, 0.62), V3(w, 0, 0), V3(0, 3.2, 0)), k) }; tx += r.range(11, 23) } }
  }
  var u: Float = 61; while u < x { for s in [Float(-1), 1] { fixed(slab(s * u - 1.6, s * u + 1.6, decks.min()! - 4, top, back - 1, back + 1.4), upright)
    var y = decks.min()!; while y < top { for q in [Float(-0.6), 0.6] { fixed(slab(s * u + q - 0.22, s * u + q + 0.22, y, y + 1.5, back + 1.4, back + 1.44), slot) }; y += 2.6 } }; u += 122 }
}
func store(gapHalf: Float = 16.2) {
  shelfCase(150, decks: [pitch, 0, -pitch, -2 * pitch - 4], top: 2 * pitch + 20, hush: 30)
  // the deck with the gap
  stock([Row(item: coco, facings: 2, stack: 2, gap: 0.2), Row(item: soy, facings: 3, gap: 0.4), Row(item: cereal, facings: 1), Row(item: tomato, facings: 3, stack: 2, gap: 0.2, tray: true), Row(item: chipO, facings: 1, gap: -1), Row(item: mayo, facings: 2, stack: 2), Row(item: rings, facings: 1), Row(item: pasta, facings: 2)], y: 0, from: gapHalf, side: -1, seed: 1)
  stock([Row(item: coffee, facings: 2, stack: 2, gap: 0.3), Row(item: punch, facings: 3, gap: 0.4), Row(item: noodleR, facings: 1, stack: 2), Row(item: corn, facings: 3, stack: 2, gap: 0.2, tray: true), Row(item: oil, facings: 3, gap: 0.4), Row(item: crackers, facings: 2), Row(item: kimchi, facings: 2, stack: 2), Row(item: tea, facings: 2, stack: 2)], y: 0, from: gapHalf, side: 1, seed: 2)
  // above
  stock([Row(item: noodleR, facings: 1, stack: 2), Row(item: cupRed, facings: 2, stack: 3, gap: 0.2), Row(item: ketchup, facings: 3), Row(item: brick, facings: 3, stack: 1), Row(item: hot, facings: 4), Row(item: peach, facings: 3, stack: 2), Row(item: crackers, facings: 2), Row(item: lime, facings: 3), Row(item: cookie, facings: 1, stack: 3)], y: pitch, from: 0.2, side: -1, seed: 3)
  stock([Row(item: noodleG, facings: 1, stack: 2), Row(item: nut, facings: 2, stack: 2), Row(item: cupGreen, facings: 2, stack: 3, gap: 0.2), Row(item: milk, facings: 3, stack: 2, gap: 0.2, tray: true), Row(item: lime, facings: 3), Row(item: paste, facings: 2, stack: 2), Row(item: rings, facings: 2), Row(item: hot, facings: 4), Row(item: brick, facings: 3), Row(item: chipO, facings: 2)], y: pitch, from: 0.2, side: 1, seed: 4)
  // below
  stock([Row(item: tenTomato, facings: 2, stack: 1), Row(item: riceB, facings: 1), Row(item: vinegar, facings: 2), Row(item: bleach, facings: 2), Row(item: towel, facings: 2), Row(item: oil, facings: 3), Row(item: soyGallon, facings: 2)], y: -pitch, from: 0.2, side: -1, seed: 5)
  stock([Row(item: vinegar, facings: 2), Row(item: tenBean, facings: 1), Row(item: soyGallon, facings: 1), Row(item: riceR, facings: 1), Row(item: towel, facings: 2), Row(item: bleach, facings: 2), Row(item: tenBean, facings: 2), Row(item: riceB, facings: 1)], y: -pitch, from: 0.2, side: 1, seed: 6)
  stock([Row(item: riceB, facings: 2), Row(item: flour, facings: 2), Row(item: riceR, facings: 2)], y: -2 * pitch - 4, from: 0.2, side: -1, seed: 7)
  stock([Row(item: riceR, facings: 1), Row(item: flour, facings: 2), Row(item: riceB, facings: 3)], y: -2 * pitch - 4, from: 0.2, side: 1, seed: 8)
  // what was here left its rings in the dust
  dust = [V4()]; for row in 0..<4 { for k in -1...1 { dust.append(V4(Float(k) * 9.4, -5.6 - Float(row) * 9.3, 4.15, 0)) } }; dust[0].x = Float(dust.count - 1)
}

// ---------- the company's own featured items, in plain wrappers ----------
func six(_ c: Item) -> Item { var o = Item(parts: [], w: c.w * 3 + 0.2, h: c.h * 2, d: c.d); for j in 0..<2 { for i in -1...1 { for p in c.parts { var m = meshes[p.mesh]; m.p = m.p.map { $0 + V3(Float(i) * (c.w + 0.06), Float(j) * c.h, 0) }; o.parts.append(Part(mesh: add(m), mat: p.mat)) } } }; return o }
struct Featured { var id: String; var item: Item; var across: Int; var stack: Int; var gap: Float }
func featured() -> [Featured] { [
  Featured(id: "armour-treet", item: tin(4.85, 2.85, 1.7, 8.6, "i-treet", pull: true), across: 3, stack: 3, gap: 0.5),
  Featured(id: "armour-premium-luncheon", item: tin(4.85, 2.85, 1.7, 8.6, "i-premium", pull: true), across: 3, stack: 3, gap: 0.5),
  Featured(id: "armour-potted-meat", item: can(3.2, 4.3, "i-potted", pull: true), across: 4, stack: 5, gap: 0.7),
  Featured(id: "armour-vienna-original", item: six(can(3.4, 6, "i-vienna", pull: true)), across: 1, stack: 2, gap: 0),
  Featured(id: "armour-vienna-chicken", item: six(can(3.4, 6, "i-chicken", pull: true)), across: 1, stack: 2, gap: 0),
  Featured(id: "armour-beef-stew", item: can(4.3, 11.2, "i-stew", pull: true), across: 3, stack: 2, gap: 0.9),
  Featured(id: "arizona-fruit-punch", item: juiceBottle(0, 0, "i-punch", 0xffffff, cloudy: 0xcf2230), across: 4, stack: 1, gap: 0.4),
  Featured(id: "arizona-watermelon", item: juiceBottle(0, 0, "i-melon", 0x15803a, cloudy: 0xee6472), across: 4, stack: 1, gap: 0.4),
  Featured(id: "arizona-mucho-mango", item: juiceBottle(0, 0, "i-mango", 0xf3701a, cloudy: 0xf39a1b), across: 4, stack: 1, gap: 0.4),
  Featured(id: "arizona-golden-bear", item: tin(3.35, 3.35, 3.35, 19, "i-lemonade", pull: true), across: 4, stack: 1, gap: 0.7),
  Featured(id: "clorox-toilet-bowl-bleach", item: cleaner(), across: 3, stack: 1, gap: 0.7)] }

// ---------- renderer ----------
struct GUni { var eye = V4(), win = V4(); var w: UInt32 = 0, h: UInt32 = 0, sample: UInt32 = 0, spp: UInt32 = 0, cutout: UInt32 = 0, seed: UInt32 = 0; var gap: Float = 0, p1: Float = 0 }
struct GInst { var n0 = V4(), n1 = V4(), n2 = V4(); var vs: UInt32 = 0, ix: UInt32 = 0, mat: UInt32 = 0, seed: UInt32 = 0 }
let gpu = MTLCreateSystemDefaultDevice()!, queue = gpu.makeCommandQueue()!
let pso = try gpu.makeComputePipelineState(function: gpu.makeLibrary(source: String(contentsOf: here.appendingPathComponent("trace.metal"), encoding: .utf8), options: nil).makeFunction(name: "trace")!)
let wrappers: MTLTexture = {
  let n = 1024, d = MTLTextureDescriptor(); d.textureType = .type2DArray; d.pixelFormat = .rgba8Unorm; d.width = n; d.height = n; d.arrayLength = labelNames.count; d.usage = .shaderRead
  let t = gpu.makeTexture(descriptor: d)!; let data = try! Data(contentsOf: labelDir.appendingPathComponent("labels.bin"), options: .mappedIfSafe)
  data.withUnsafeBytes { b in for k in 0..<labelNames.count { t.replace(region: MTLRegionMake2D(0, 0, n, n), mipmapLevel: 0, slice: k, withBytes: b.baseAddress! + k * n * n * 4, bytesPerRow: n * 4, bytesPerImage: n * n * 4) } }; return t
}()
func build(_ d: MTLAccelerationStructureDescriptor) -> MTLAccelerationStructure {
  let s = gpu.accelerationStructureSizes(descriptor: d), a = gpu.makeAccelerationStructure(size: s.accelerationStructureSize)!, t = gpu.makeBuffer(length: max(16, s.buildScratchBufferSize), options: .storageModePrivate)!
  let c = queue.makeCommandBuffer()!, e = c.makeAccelerationStructureCommandEncoder()!; e.build(accelerationStructure: a, descriptor: d, scratchBuffer: t, scratchBufferOffset: 0); e.endEncoding(); c.commit(); c.waitUntilCompleted(); return a
}
func tone(_ c: V3) -> V3 { // holds color in the brights
  let peak = max(c.x, max(c.y, c.z)); let s: Float = 0.72; if peak < s { return c }; let d = 1 - s, np = 1 - d * d / (peak + d - s); let x = c * (np / peak); let g = 1 - 1 / (0.12 * (peak - np) + 1); return x + (V3(repeating: np) - x) * g
}
func srgb(_ v: Float) -> Float { let c = max(0, min(1, v)); return c <= 0.0031308 ? c * 12.92 : 1.055 * pow(c, 1 / 2.4) - 0.055 }

/// window: left, top, right, bottom in centimeters on the plane of the shelf front.
func render(_ name: String, _ win: V4, px: Float, eye: V3 = V3(0, 25, 128), cutout: Bool = false, exposure: Float = 1.3, gap: Float = 1.35) {
  let t0 = Date(); let w = Int(((win.z - win.x) * px).rounded()), h = Int(((win.y - win.w) * px).rounded())
  let used = Set(placed.map(\.part.mesh)).sorted(); var slotOf = [Int: Int](); for (k, m) in used.enumerated() { slotOf[m] = k }
  var vb: [Float] = [], ib: [UInt32] = [], vs: [Int] = [], ix: [Int] = []
  for id in used { let m = meshes[id]; vs.append(vb.count / 8); ix.append(ib.count); for j in m.p.indices { let p = m.p[j], n = m.n[j], u = m.uv[j]; vb += [p.x, p.y, p.z, n.x, n.y, n.z, u.x, u.y] }; ib += m.i }
  let V = gpu.makeBuffer(bytes: vb, length: vb.count * 4)!, I = gpu.makeBuffer(bytes: ib, length: ib.count * 4)!
  let prims = used.indices.map { k -> MTLAccelerationStructure in let g = MTLAccelerationStructureTriangleGeometryDescriptor(); g.vertexBuffer = V; g.vertexBufferOffset = vs[k] * 32; g.vertexStride = 32; g.vertexFormat = .float3; g.indexBuffer = I; g.indexBufferOffset = ix[k] * 4; g.indexType = .uint32; g.triangleCount = meshes[used[k]].i.count / 3; g.opaque = true; let d = MTLPrimitiveAccelerationStructureDescriptor(); d.geometryDescriptors = [g]; return build(d) }
  var gi: [GInst] = [], mi: [MTLAccelerationStructureInstanceDescriptor] = []
  for (k, p) in placed.enumerated() { let s = slotOf[p.part.mesh]!; let a = simd_float3x3(V3(p.m.columns.0.x, p.m.columns.0.y, p.m.columns.0.z), V3(p.m.columns.1.x, p.m.columns.1.y, p.m.columns.1.z), V3(p.m.columns.2.x, p.m.columns.2.y, p.m.columns.2.z)); let n = a.inverse
    gi.append(GInst(n0: V4(n.columns.0, 0), n1: V4(n.columns.1, 0), n2: V4(n.columns.2, 0), vs: UInt32(vs[s]), ix: UInt32(ix[s]), mat: UInt32(p.part.mat), seed: UInt32(k)))
    var d = MTLAccelerationStructureInstanceDescriptor(); d.accelerationStructureIndex = UInt32(s); d.mask = p.mask; d.options = .opaque; func c(_ v: V4) -> MTLPackedFloat3 { MTLPackedFloat3Make(v.x, v.y, v.z) }; d.transformationMatrix.columns = (c(p.m.columns.0), c(p.m.columns.1), c(p.m.columns.2), c(p.m.columns.3)); mi.append(d) }
  let MI = gpu.makeBuffer(bytes: mi, length: mi.count * MemoryLayout<MTLAccelerationStructureInstanceDescriptor>.stride)!, GI = gpu.makeBuffer(bytes: gi, length: gi.count * MemoryLayout<GInst>.stride)!, MA = gpu.makeBuffer(bytes: mats, length: mats.count * MemoryLayout<Mat>.stride)!, DU = gpu.makeBuffer(bytes: dust, length: dust.count * 16)!
  let id = MTLInstanceAccelerationStructureDescriptor(); id.instancedAccelerationStructures = prims; id.instanceCount = mi.count; id.instanceDescriptorBuffer = MI; let top = build(id)
  var u = GUni(); u.eye = V4(eye, 0); u.win = V4(win.x, win.y, 1 / px, 0); u.w = UInt32(w); u.h = UInt32(h); u.cutout = cutout ? 1 : 0; u.gap = gap; u.seed = UInt32(truncatingIfNeeded: name.utf8.reduce(7) { ($0 &* 31) &+ Int($1) })
  var sum = [V4](repeating: V4(), count: w * h); let fresh = gpu.makeBuffer(length: w * h * 16, options: .storageModeShared)!, got = fresh.contents().bindMemory(to: V4.self, capacity: w * h)
  let band = max(16, min(256, 240_000 / w)); var done = 0 // short jobs, so the machine stays usable
  while done < spp { let n = min(4, spp - done); u.sample = UInt32(done); u.spp = UInt32(n); var y = 0, tries = 0
    while y < h { let rows = min(band, h - y); let c = queue.makeCommandBuffer()!, e = c.makeComputeCommandEncoder()!; e.setComputePipelineState(pso); e.setBytes(&u, length: MemoryLayout<GUni>.stride, index: 0); e.setAccelerationStructure(top, bufferIndex: 1); e.setBuffer(GI, offset: 0, index: 2); e.setBuffer(V, offset: 0, index: 3); e.setBuffer(I, offset: 0, index: 4); e.setBuffer(fresh, offset: 0, index: 5); var o = UInt32(y); e.setBytes(&o, length: 4, index: 6); e.setBuffer(MA, offset: 0, index: 7); e.setBuffer(DU, offset: 0, index: 8); e.setTexture(wrappers, index: 0)
      for p in prims { e.useResource(p, usage: .read) }; e.dispatchThreads(MTLSize(width: w, height: rows, depth: 1), threadsPerThreadgroup: MTLSize(width: 8, height: 8, depth: 1)); e.endEncoding(); c.commit(); c.waitUntilCompleted()
      if let er = c.error { tries += 1; if tries > 60 { print("GPU", er); exit(1) }; usleep(400_000); continue }
      for i in y * w..<(y + rows) * w { sum[i] += got[i] }; y += rows; tries = 0 }
    done += n }
  var out = [UInt8](repeating: 0, count: w * h * 4)
  for i in 0..<w * h { let s = sum[i] / Float(spp), al = max(0, min(1, s.w)); if al < 0.003 { continue }; let c = tone(V3(s.x, s.y, s.z) / al * exposure); for k in 0..<3 { out[i * 4 + k] = UInt8(max(0, min(255, srgb(c[k]) * al * 255 + 0.5))) }; out[i * 4 + 3] = UInt8(al * 255 + 0.5) }
  let ctx = CGContext(data: &out, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  let dst = CGImageDestinationCreateWithURL(outDir.appendingPathComponent(name + ".png") as CFURL, UTType.png.identifier as CFString, 1, nil)!; CGImageDestinationAddImage(dst, ctx.makeImage()!, nil); CGImageDestinationFinalize(dst)
  print(name, "\(w)x\(h)", String(format: "%.0fs", -t0.timeIntervalSinceNow))
}

for want in args.dropFirst(6) {
  placed = []; dust = [V4()]; let bits = want.split(separator: ":").map(String.init)
  switch bits[0] {
  case "wide": store(); render("shelf-wide", V4(-125, 56, 125, -50), px: density)
  case "phone": store(); render("shelf-phone", V4(-42, 58, 42, -84), px: density)
  case "look": store(); render("look", V4(-84, 50, 84, -42), px: density)
  case "fill": // the featured item, brought forward to fill the gap: only it is drawn, lit by the real shelf
    for f in featured() where bits.count < 2 || bits[1] == f.id { placed = []; store(); let step = f.item.w + f.gap; var r = Random(9)
      for row in 0..<(f.item.d > 7 ? 2 : 3) { for k in 0..<f.across { for s in 0..<f.stack { put(f.item, V3((Float(k) - Float(f.across - 1) / 2) * step + r.range(-0.12, 0.12), Float(s) * f.item.h, front - f.item.d / 2 - Float(row) * (f.item.d + 0.4)), turn: r.range(-0.03, 0.03), subject: true) } } }
      render("fill-" + f.id, V4(-17, 30, 17, -2), px: density, cutout: true) }
  case "solo": // one of each, by itself
    for f in featured() where bits.count < 2 || bits[1] == f.id { placed = []; put(f.item, V3(0, 0, -f.item.d / 2), turn: f.item.w == f.item.d ? 0 : -0.16, subject: true)
      fixed(panel(V3(-60, -0.02, 40), V3(120, 0, 0), V3(0, 0, -100)), white); let half = f.item.w / 2 + 2.4; render("solo-" + f.id, V4(-half, f.item.h + 2.2, half, -1.4), px: density, eye: V3(0, 17, 120), cutout: true) }
  case "week": // seven days: five full, one short, one missing
    let phone = bits.count > 1; let s: Float = phone ? 13 : 23, w: Float = phone ? 11.6 : 20; shelfCase(150, decks: [0, 38], top: 80, tags: false); let full = kraft(w, 27, 20), half = kraft(w, 12, 20)
    for k in 0..<6 { let x = (Float(k) - 3) * s; put(k < 5 ? full : half, V3(x, 0, front - 10.4), turn: [0.01, -0.02, 0.015, -0.01, 0.02, -0.03][k]) }
    render(phone ? "week-phone" : "week-wide", phone ? V4(-46, 33, 46, -5) : V4(-120, 33, 120, -5), px: density)
  default: print("unknown", want) }
}
