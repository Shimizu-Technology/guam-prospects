// Reads the public domain scans (see README.md) and hands them over in the tray's units, standing up along z.
import Foundation
import simd

let scanDir = URL(fileURLWithPath: ProcessInfo.processInfo.environment["SCANS"] ?? "scans")
private var opened: [String: (json: [String: Any], bin: Data)] = [:]

private func open(_ name: String) -> (json: [String: Any], bin: Data) {
  if let o = opened[name] { return o }
  let dir = scanDir.appendingPathComponent(name)
  guard let j = try? Data(contentsOf: dir.appendingPathComponent(name + ".gltf")), let b = try? Data(contentsOf: dir.appendingPathComponent(name + ".bin")) else { print("No scan called \(name). Set SCANS, see README.md."); exit(1) }
  let o = (try! JSONSerialization.jsonObject(with: j) as! [String: Any], b); opened[name] = o
  let layer = name == "bananas" ? 1 : 0, t = dir.appendingPathComponent("textures")
  picture(colorMap, layer, t.appendingPathComponent(name + "_diff_2k.jpg")); picture(normalMap, layer, t.appendingPathComponent(name + "_nor_gl_2k.jpg")); picture(roughMap, layer, t.appendingPathComponent(name + (layer == 1 ? "_arm_2k.jpg" : "_rough_2k.jpg")))
  return o
}

/// Mesh `k` of a scan, centred on its middle, `s` times life size.
func scan(_ name: String, _ k: Int, _ s: Float) -> Mesh {
  let (json, bin) = open(name); let prim = ((json["meshes"] as! [[String: Any]])[k]["primitives"] as! [[String: Any]])[0]; let at = prim["attributes"] as! [String: Int]
  func floats(_ a: Int, _ n: Int) -> [Float] {
    let acc = (json["accessors"] as! [[String: Any]])[a], view = (json["bufferViews"] as! [[String: Any]])[acc["bufferView"] as! Int]
    let start = (view["byteOffset"] as? Int ?? 0) + (acc["byteOffset"] as? Int ?? 0), count = acc["count"] as! Int, stride = view["byteStride"] as? Int ?? n * 4
    return (0..<count).flatMap { i in (0..<n).map { j in bin.subdata(in: start + i * stride + j * 4..<start + i * stride + j * 4 + 4).withUnsafeBytes { $0.loadUnaligned(as: Float.self) } } } }
  func ints(_ a: Int) -> [UInt32] {
    let acc = (json["accessors"] as! [[String: Any]])[a], view = (json["bufferViews"] as! [[String: Any]])[acc["bufferView"] as! Int]; let start = (view["byteOffset"] as? Int ?? 0) + (acc["byteOffset"] as? Int ?? 0), count = acc["count"] as! Int
    let short = acc["componentType"] as! Int == 5123; return (0..<count).map { i in bin.withUnsafeBytes { b in short ? UInt32(b.loadUnaligned(fromByteOffset: start + i * 2, as: UInt16.self)) : b.loadUnaligned(fromByteOffset: start + i * 4, as: UInt32.self) } } }
  let p = floats(at["POSITION"]!, 3), n = floats(at["NORMAL"]!, 3), t = floats(at["TEXCOORD_0"]!, 2); var m = Mesh()
  for i in 0..<p.count / 3 { m.p.append(V3(p[i * 3], -p[i * 3 + 2], p[i * 3 + 1]) * 100 * s); m.n.append(V3(n[i * 3], -n[i * 3 + 2], n[i * 3 + 1])); m.uv.append(V2(t[i * 2], t[i * 2 + 1])) }
  let lo = m.p.reduce(V3(repeating: 1e9)) { simd_min($0, $1) }, hi = m.p.reduce(V3(repeating: -1e9)) { simd_max($0, $1) }; m.p = m.p.map { $0 - (lo + hi) / 2 }
  m.i = ints(prim["indices"] as! Int); return m
}
