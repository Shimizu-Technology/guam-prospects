// An open 10 lb. size can, seen from above and empty. set.py fills it with a photo of the food.
import Foundation
import simd

let canR: Float = 7.6
func canBody() -> Mesh { meshed(V3(-8.4, -8.4, 0), V3(8.4, 8.4, 2.6), 0.065) { p in
  let l = length(V2(p.x, p.y)); let rib = 0.05 * sin(p.z * 9) * (p.z < 1.5 ? 1 : 0)
  let wall = max(abs(l - canR + rib) - 0.07, max(p.z - 2.2, 0.1 - p.z)); let seam = length(V2(l - canR - 0.06, (p.z - 2.1) * 0.62)) - 0.21; return min(wall, seam) } }
func emptyCan() -> ([Mesh], [Placed]) {
  var low = matrix_identity_float4x4; low.columns.3.z = 0.1
  let floor = meshed(V3(-8, -8, -0.2), V3(8, 8, 0.2), 0.08) { p in sdDisc(p, canR + 0.18, 0.1, 0.03) }
  return ([canBody(), floor], [Placed(mesh: 0, mat: 40, m: matrix_identity_float4x4, seed: 0), Placed(mesh: 1, mat: 40, m: low, seed: 0)])
}
