// Draws the tray and its food. Usage: see draw.sh.
import Foundation
import Metal
import simd
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

struct GInst { var n0 = SIMD4<Float>(), n1 = SIMD4<Float>(), n2 = SIMD4<Float>(); var vs: UInt32 = 0, ix: UInt32 = 0, mat: UInt32 = 0; var seed: Float = 0; var tint = SIMD4<Float>(1, 1, 1, 1) }
struct GUni { var cam = SIMD4<Float>(), win = SIMD4<Float>(); var w: UInt32 = 0, h: UInt32 = 0, sample: UInt32 = 0, spp: UInt32 = 0, alpha: UInt32 = 1, seed: UInt32 = 0; var exposure: Float = 1; var ortho: UInt32 = 0; var light = SIMD4<Float>() }
struct Placed { var mesh: Int; var mat: UInt32; var m: simd_float4x4; var seed: Float; var tint = SIMD4<Float>(1, 1, 1, 1) }

setbuf(stdout, nil)
let args = CommandLine.arguments
let here = URL(fileURLWithPath: args[1]), outDir = URL(fileURLWithPath: args[2]), spp = Int(args[3])!, density = Float(args[4])!
let layouts = try JSONDecoder().decode([String: Layout].self, from: Data(contentsOf: here.appendingPathComponent("../tray.json")))
let gpu = MTLCreateSystemDefaultDevice()!, queue = gpu.makeCommandQueue()!
/// Colors, bumps and shine of the scans, then the printed carton faces. One layer each.
let side = 2048
func layers(_ srgb: Bool) -> MTLTexture { let d = MTLTextureDescriptor(); d.textureType = .type2DArray; d.pixelFormat = srgb ? .rgba8Unorm_srgb : .rgba8Unorm; d.width = side; d.height = side; d.arrayLength = 8; d.usage = .shaderRead; d.storageMode = .shared; return gpu.makeTexture(descriptor: d)! }
let colorMap = layers(true), normalMap = layers(false), roughMap = layers(false)
func fill(_ t: MTLTexture, _ layer: Int, _ draw: (CGContext) -> Void) {
  var px = [UInt8](repeating: 255, count: side * side * 4); let c = CGContext(data: &px, width: side, height: side, bitsPerComponent: 8, bytesPerRow: side * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
  draw(c); t.replace(region: MTLRegionMake2D(0, 0, side, side), mipmapLevel: 0, slice: layer, withBytes: px, bytesPerRow: side * 4, bytesPerImage: side * side * 4) }
func picture(_ t: MTLTexture, _ layer: Int, _ file: URL) { let s = CGImageSourceCreateWithURL(file as CFURL, nil)!; let i = CGImageSourceCreateImageAtIndex(s, 0, nil)!; let raw = i.copy(colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!) ?? i; fill(t, layer) { $0.draw(raw, in: CGRect(x: 0, y: 0, width: side, height: side)) } }
let lib = try gpu.makeLibrary(source: String(contentsOf: here.appendingPathComponent("kernel.metal"), encoding: .utf8), options: nil)
let pso = try gpu.makeComputePipelineState(function: lib.makeFunction(name: "trace")!)

func build(_ d: MTLAccelerationStructureDescriptor) -> MTLAccelerationStructure {
  let s = gpu.accelerationStructureSizes(descriptor: d); let a = gpu.makeAccelerationStructure(size: s.accelerationStructureSize)!, t = gpu.makeBuffer(length: s.buildScratchBufferSize, options: .storageModePrivate)!
  let c = queue.makeCommandBuffer()!, e = c.makeAccelerationStructureCommandEncoder()!; e.build(accelerationStructure: a, descriptor: d, scratchBuffer: t, scratchBufferOffset: 0); e.endEncoding(); c.commit(); c.waitUntilCompleted(); return a
}

/// tone: keeps food color saturated and rolls the highlights off gently
func tone(_ c: V3) -> V3 {
  var x = c; let m = min(x.x, min(x.y, x.z)); let off = m < 0.08 ? m - 6.25 * m * m : 0.04; x -= off; let peak = max(x.x, max(x.y, x.z)); let s: Float = 0.8 - 0.04
  if peak < s { return x }; let d = 1 - s; let np = 1 - d * d / (peak + d - s); x *= np / peak; let g = 1 - 1 / (0.15 * (peak - np) + 1); return x + (V3(repeating: np) - x) * g
}
func srgb(_ v: Float) -> UInt8 { let c = max(0, min(1, v)); return UInt8(max(0, min(255, (c <= 0.0031308 ? c * 12.92 : 1.055 * pow(c, 1 / 2.4) - 0.055) * 255 + 0.5))) }

func render(_ name: String, _ meshes: [Mesh], _ placed: [Placed], win: SIMD4<Float>, w: Int, h: Int, eye: V3, ortho: Bool = false, alpha: Bool = true, exposure: Float = 1.0, light: V3 = V3(-0.62, 0.66, 0.80), tint: V3 = V3(1, 1, 1)) {
  let t0 = Date(); var vb: [Float] = [], ib: [UInt32] = [], vs: [Int] = [], ix: [Int] = []
  for m in meshes { vs.append(vb.count / 6); ix.append(ib.count); for j in 0..<m.p.count { vb += [m.p[j].x, m.p[j].y, m.p[j].z, m.n[j].x, m.n[j].y, m.n[j].z] }; ib += m.i }
  var ub: [Float] = []; for m in meshes { ub += m.uv.isEmpty ? [Float](repeating: 0, count: m.p.count * 2) : m.uv.flatMap { [$0.x, $0.y] } }; let UB = gpu.makeBuffer(bytes: ub, length: ub.count * 4)!
  let V = gpu.makeBuffer(bytes: vb, length: vb.count * 4)!, I = gpu.makeBuffer(bytes: ib, length: ib.count * 4)!
  let prims: [MTLAccelerationStructure] = meshes.indices.map { k in
    let g = MTLAccelerationStructureTriangleGeometryDescriptor(); g.vertexBuffer = V; g.vertexBufferOffset = vs[k] * 24; g.vertexStride = 24; g.vertexFormat = .float3; g.indexBuffer = I; g.indexBufferOffset = ix[k] * 4; g.indexType = .uint32; g.triangleCount = meshes[k].i.count / 3; g.opaque = true
    let d = MTLPrimitiveAccelerationStructureDescriptor(); d.geometryDescriptors = [g]; return build(d) }
  var gi: [GInst] = [], mi: [MTLAccelerationStructureInstanceDescriptor] = []
  for p in placed {
    let a = simd_float3x3(V3(p.m.columns.0.x, p.m.columns.0.y, p.m.columns.0.z), V3(p.m.columns.1.x, p.m.columns.1.y, p.m.columns.1.z), V3(p.m.columns.2.x, p.m.columns.2.y, p.m.columns.2.z)); let n = a.inverse // rows of the inverse transpose
    gi.append(GInst(n0: SIMD4(n.columns.0.x, n.columns.0.y, n.columns.0.z, 0), n1: SIMD4(n.columns.1.x, n.columns.1.y, n.columns.1.z, 0), n2: SIMD4(n.columns.2.x, n.columns.2.y, n.columns.2.z, 0), vs: UInt32(vs[p.mesh]), ix: UInt32(ix[p.mesh]), mat: p.mat, seed: p.seed, tint: p.tint))
    var d = MTLAccelerationStructureInstanceDescriptor(); d.accelerationStructureIndex = UInt32(p.mesh); d.mask = 255; d.options = .opaque
    func c(_ v: SIMD4<Float>) -> MTLPackedFloat3 { MTLPackedFloat3Make(v.x, v.y, v.z) }; d.transformationMatrix.columns = (c(p.m.columns.0), c(p.m.columns.1), c(p.m.columns.2), c(p.m.columns.3)); mi.append(d)
  }
  let MI = gpu.makeBuffer(bytes: mi, length: mi.count * MemoryLayout<MTLAccelerationStructureInstanceDescriptor>.stride)!, GI = gpu.makeBuffer(bytes: gi, length: gi.count * MemoryLayout<GInst>.stride)!
  let id = MTLInstanceAccelerationStructureDescriptor(); id.instancedAccelerationStructures = prims; id.instanceCount = mi.count; id.instanceDescriptorBuffer = MI; let top = build(id)
  let acc = gpu.makeBuffer(length: w * h * 16, options: .storageModeShared)!; memset(acc.contents(), 0, w * h * 16)
  var u = GUni(); u.cam = SIMD4(eye.x, eye.y, eye.z, 0); u.win = win; u.w = UInt32(w); u.h = UInt32(h); u.seed = UInt32(truncatingIfNeeded: name.utf8.reduce(7) { ($0 &* 31) &+ Int($1) }); u.alpha = alpha ? 1 : 0; u.ortho = ortho ? 1 : 0
  let l = normalize(light); u.light = SIMD4(l.x, l.y, l.z, cos(17 * Float.pi / 180))
  // Short jobs, one band at a time, so the machine stays usable. A job the system cuts off is run again.
  let sum = acc.contents().bindMemory(to: SIMD4<Float>.self, capacity: w * h), fresh = gpu.makeBuffer(length: w * h * 16, options: .storageModeShared)!, got = fresh.contents().bindMemory(to: SIMD4<Float>.self, capacity: w * h)
  let band = max(32, min(256, 160_000 / w)); var done = 0
  while done < spp {
    let n = min(2, spp - done); u.sample = UInt32(done); u.spp = UInt32(n); var y = 0, tries = 0
    while y < h { let rows = min(band, h - y); let c = queue.makeCommandBuffer()!, e = c.makeComputeCommandEncoder()!; e.setComputePipelineState(pso); e.setBytes(&u, length: MemoryLayout<GUni>.stride, index: 0); e.setAccelerationStructure(top, bufferIndex: 1); e.setBuffer(GI, offset: 0, index: 2); e.setBuffer(V, offset: 0, index: 3); e.setBuffer(I, offset: 0, index: 4); e.setBuffer(fresh, offset: 0, index: 5); e.setBuffer(UB, offset: 0, index: 7); e.setTexture(colorMap, index: 0); e.setTexture(normalMap, index: 1); e.setTexture(roughMap, index: 2)
      for p in prims { e.useResource(p, usage: .read) }; e.band(w, rows, from: y); e.endEncoding(); c.commit(); c.waitUntilCompleted()
      if let er = c.error { tries += 1; if tries > 60 { print("GPU error", er); exit(1) }; usleep(400_000); continue }
      for i in y * w..<(y + rows) * w { sum[i] += got[i] }; y += rows; tries = 0 }
    done += n
  }
  var px = [UInt8](repeating: 0, count: w * h * 4)
  for i in 0..<w * h { let s = sum[i] / Float(spp); let al = max(0, min(1, s.w)); if al < 0.002 { continue }; let c = tone(V3(s.x, s.y, s.z) / al * exposure * tint); px[i * 4] = UInt8(Float(srgb(c.x)) * al); px[i * 4 + 1] = UInt8(Float(srgb(c.y)) * al); px[i * 4 + 2] = UInt8(Float(srgb(c.z)) * al); px[i * 4 + 3] = UInt8(al * 255 + 0.5) }
  let ctx = CGContext(data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  let file = outDir.appendingPathComponent(name.replacingOccurrences(of: "/", with: "-") + ".png"); let dst = CGImageDestinationCreateWithURL(file as CFURL, UTType.png.identifier as CFString, 1, nil)!; CGImageDestinationAddImage(dst, ctx.makeImage()!, nil); CGImageDestinationFinalize(dst)
  print(name, "\(w)x\(h)", String(format: "%.0fs", -t0.timeIntervalSinceNow))
}
extension MTLComputeCommandEncoder {
  /// One band of the picture, so no single GPU job runs long.
  func band(_ w: Int, _ h: Int, from y: Int) { var o = UInt32(y); setBytes(&o, length: 4, index: 6); dispatchThreads(MTLSize(width: w, height: h, depth: 1), threadsPerThreadgroup: MTLSize(width: 8, height: 8, depth: 1)) }
}
func matrix(_ b: Body) -> simd_float4x4 { var m = simd_float4x4(b.rot); m.columns.3 = SIMD4(b.pos.x, b.pos.y, b.pos.z, 1); return m }
func plane(_ s: Float) -> Mesh { Mesh(p: [V3(-s, -s, 0), V3(s, -s, 0), V3(s, s, 0), V3(-s, s, 0)], n: Array(repeating: V3(0, 0, 1), count: 4), i: [0, 1, 2, 0, 2, 3]) }

for want in args.dropFirst(5) {
  let part = want.split(separator: "/").map(String.init); guard let layout = layouts[part[0]] else { scene(want); continue }
  let tray = Tray(layout), u = layout.unitsPerCm; let base = [tray.mesh(layout.width < 700 ? 0.028 : 0.04), plane(400)]
  let still = [Placed(mesh: 0, mat: 0, m: matrix_identity_float4x4, seed: 0), Placed(mesh: 1, mat: 1, m: matrix_identity_float4x4, seed: 0)]
  let eye = V3(0, 0, layout.width < 700 ? 88 : 112)
  if part[1] == "tray" {
    render(want, base, still, win: SIMD4(-layout.width / 2 / u, layout.height / 2 / u, 1 / (u * density), tray.rim), w: Int(layout.width * density), h: Int(layout.height * density), eye: eye)
  } else if let food = foods[part[1]] {
    var r = Random(part[1].utf8.reduce(11) { ($0 &* 31) &+ Int($1) } &+ (layout.width < 700 ? 0 : 5)); let t = Date(); let (m, b) = food.build(tray, food.well, &r); print(" settled \(b.count) in", Int(-t.timeIntervalSinceNow), "s")
    let w = layout.wells[food.well]!, pad: Float = layout.width < 700 ? 6 : 11
    let x = w.x - pad, y = w.y - pad, W = w.w + 2 * pad, H = w.h + 2 * pad
    render(want, base + m, still + b.map { Placed(mesh: $0.mesh + 2, mat: $0.mat, m: matrix($0), seed: $0.seed, tint: $0.tint) }, win: SIMD4((x - layout.width / 2) / u, (layout.height / 2 - y) / u, 1 / (u * density), tray.rim), w: Int(W * density), h: Int(H * density), eye: eye)
  } else { print("unknown", want) }
}
