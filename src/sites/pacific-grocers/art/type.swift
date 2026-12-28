// Turns our own fonts into outlines the wrappers can print. Usage: type <output.json> <name=font file[:weight[:width]]>...
import CoreText
import Foundation

let letters = Array("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,-&'%")
struct Face: Encodable { var advance: [String: Double] = [:]; var path: [String: String] = [:]; var pair: [String: Double] = [:]; var cap = 0.0 }
var faces: [String: Face] = [:]

for arg in CommandLine.arguments.dropFirst(2) {
  let eq = arg.firstIndex(of: "=")!, bits = arg[arg.index(after: eq)...].split(separator: ":").map(String.init)
  let found = CTFontManagerCreateFontDescriptorsFromURL(URL(fileURLWithPath: bits[0]) as CFURL) as! [CTFontDescriptor]
  var axes: [NSNumber: NSNumber] = [:]
  if bits.count > 1 { axes[0x77676874] = NSNumber(value: Double(bits[1])!) } // wght
  if bits.count > 2 { axes[0x77647468] = NSNumber(value: Double(bits[2])!) } // wdth
  let font = CTFontCreateWithFontDescriptor(CTFontDescriptorCreateCopyWithAttributes(found[0], [kCTFontVariationAttribute: axes] as CFDictionary), 100, nil)
  func width(_ s: String) -> Double { CTLineGetTypographicBounds(CTLineCreateWithAttributedString(NSAttributedString(string: s, attributes: [NSAttributedString.Key(kCTFontAttributeName as String): font])), nil, nil, nil) }
  var face = Face(); face.cap = CTFontGetCapHeight(font)
  func n(_ v: CGFloat) -> String { String(format: "%.2f", v) }
  for ch in letters {
    let key = String(ch); var code = Array(key.utf16), glyph = [CGGlyph](repeating: 0, count: code.count); CTFontGetGlyphsForCharacters(font, &code, &glyph, code.count)
    face.advance[key] = width(key); var d = ""
    CTFontCreatePathForGlyph(font, glyph[0], nil)?.applyWithBlock { e in let q = e.pointee.points
      switch e.pointee.type { case .moveToPoint: d += "M\(n(q[0].x)) \(n(-q[0].y))"; case .addLineToPoint: d += "L\(n(q[0].x)) \(n(-q[0].y))"
      case .addQuadCurveToPoint: d += "Q\(n(q[0].x)) \(n(-q[0].y)) \(n(q[1].x)) \(n(-q[1].y))"; case .addCurveToPoint: d += "C\(n(q[0].x)) \(n(-q[0].y)) \(n(q[1].x)) \(n(-q[1].y)) \(n(q[2].x)) \(n(-q[2].y))"; default: d += "Z" } }
    face.path[key] = d }
  for a in letters { for b in letters { let k = width(String([a, b])) - face.advance[String(a)]! - face.advance[String(b)]!; if abs(k) > 0.05 { face.pair[String([a, b])] = k } } }
  faces[String(arg[..<eq])] = face; print(arg[..<eq], CTFontCopyFullName(font), face.cap, face.advance["M"]!)
}
try JSONEncoder().encode(faces).write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
