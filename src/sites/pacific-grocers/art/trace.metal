// Path tracer for the shelf. Light comes from the shop's ceiling strips and a tall window on the left.
#include <metal_stdlib>
#include <metal_raytracing>
using namespace metal;
using namespace raytracing;

struct Uni { float4 eye; float4 win; uint w, h, sample, spp; uint cutout, seed; float gap, pad1; };
struct Inst { float4 n0, n1, n2; uint vs, ix, mat, seed; };
struct Vert { packed_float3 p; packed_float3 n; packed_float2 uv; };
// kind: 0 painted or printed, 1 metal, 2 clear liquid, 3 shelf deck, 4 back panel, 5 kraft, 6 food
struct Mat { float4 color; float rough, spec, bump, scale; int tex, kind, planar; float glow; float4 box; };

constant float PI = 3.14159265;
struct Rng { uint s; };
inline float rnd(thread Rng &r) { r.s = r.s * 747796405u + 2891336453u; uint w = ((r.s >> ((r.s >> 28u) + 4u)) ^ r.s) * 277803737u; w = (w >> 22u) ^ w; return float(w >> 8) * (1.0 / 16777216.0); }
inline uint hashU(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }
inline float h3(int3 p) { return float(hashU(uint(p.x) * 73856093u ^ uint(p.y) * 19349663u ^ uint(p.z) * 83492791u)) * (1.0 / 4294967296.0); }
float vnoise(float3 p) {
  int3 i = int3(floor(p)); float3 f = fract(p); f = f * f * (3 - 2 * f);
  return mix(mix(mix(h3(i), h3(i + int3(1,0,0)), f.x), mix(h3(i + int3(0,1,0)), h3(i + int3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + int3(0,0,1)), h3(i + int3(1,0,1)), f.x), mix(h3(i + int3(0,1,1)), h3(i + int3(1,1,1)), f.x), f.y), f.z);
}
float fbm(float3 p, int o) { float a = 0.5, s = 0; for (int i = 0; i < o; i++) { s += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }

void basis(float3 n, thread float3 &t, thread float3 &b) { float s = n.z >= 0 ? 1.0 : -1.0; float a = -1 / (s + n.z), c = n.x * n.y * a; t = float3(1 + s * n.x * n.x * a, s * c, -s * n.x); b = float3(c, s + n.y * n.y * a, -n.y); }
float3 cosHemi(float3 n, thread Rng &r) { float u = rnd(r), p = 2 * PI * rnd(r), q = sqrt(u); float3 t, b; basis(n, t, b); return normalize(t * q * cos(p) + b * q * sin(p) + n * sqrt(max(0.0, 1 - u))); }
float ggxD(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1) + 1; return a2 / (PI * d * d); }
float smithG(float nv, float nl, float a) { float a2 = a * a; float gv = 2 * nv / (nv + sqrt(a2 + (1 - a2) * nv * nv)), gl = 2 * nl / (nl + sqrt(a2 + (1 - a2) * nl * nl)); return gv * gl; }

// Rectangles of light: corner, two edges, and how bright.
struct Quad { float3 o, a, b, e; };
constant int LIGHTS = 4;
Quad lightAt(int i, float U_GAP) {
  if (i == 0) return { float3(-190, 112, 74), float3(380, 0, 0), float3(0, 16, 26), float3(1.0, 0.97, 0.92) * 11.5 };
  if (i == 1) return { float3(-190, 150, 190), float3(380, 0, 0), float3(0, 10, 40), float3(1.0, 0.97, 0.92) * 7.0 };
  if (i == 3) return { float3(-15, 32.6, -30), float3(30, 0, 0), float3(0, 0, 27), float3(0.96, 0.98, 1.0) * U_GAP };
  return { float3(-205, -30, 60), float3(0, 150, 0), float3(26, 0, 70), float3(1.0, 0.985, 0.95) * 5.2 };
}
float3 room(float3 d) { // what the aisle behind the viewer reflects
  float up = saturate(d.y * 0.5 + 0.5); float3 c = mix(float3(0.20, 0.21, 0.24), float3(0.92, 0.94, 0.97), smoothstep(0.35, 0.95, up)); if (d.z < 0) c *= 0.55; return c * 0.95;
}

float bumpH(constant Mat &m, float3 p, uint seed) {
  if (m.bump <= 0) return 0;
  float3 q = p * m.scale + float(seed % 97) * 3.1; return (fbm(q, 3) - 0.5) * m.bump;
}

kernel void trace(uint2 grid [[thread_position_in_grid]], constant Uni &U [[buffer(0)]], instance_acceleration_structure scene [[buffer(1)]],
                  device const Inst *insts [[buffer(2)]], device const Vert *verts [[buffer(3)]], device const uint *idx [[buffer(4)]],
                  device float4 *accum [[buffer(5)]], constant uint &row0 [[buffer(6)]], constant Mat *mats [[buffer(7)]],
                  constant float4 *dust [[buffer(8)]], texture2d_array<float> labels [[texture(0)]]) {
  uint2 px = grid + uint2(0, row0); if (px.x >= U.w || px.y >= U.h) return;
  constexpr sampler smp(filter::linear, address::repeat);
  intersector<triangle_data, instancing> isect; isect.assume_geometry_type(geometry_type::triangle);
  intersector<triangle_data, instancing> any; any.assume_geometry_type(geometry_type::triangle); any.accept_any_intersection(true);
  float4 total = 0;
  for (uint sp = 0; sp < U.spp; sp++) {
    Rng r; r.s = hashU(px.x + px.y * 8191u + hashU((U.sample + sp) * 9781u + U.seed));
    float jx = rnd(r), jy = rnd(r);
    float2 at = float2(px) + 0.5 + float2(jx < .5 ? sqrt(2 * jx) - 1 : 1 - sqrt(2 - 2 * jx), jy < .5 ? sqrt(2 * jy) - 1 : 1 - sqrt(2 - 2 * jy)) * 0.8;
    float3 target = float3(U.win.x + at.x * U.win.z, U.win.y - at.y * U.win.z, 0);
    ray ry(U.eye.xyz, normalize(target - U.eye.xyz), 0.0, 1e5);
    float3 thr = 1, L = 0; float alpha = 1, lastPdf = -1; bool inside = false; float3 absorb = 0;
    for (int bounce = 0; bounce < 10; bounce++) {
      uint mask = bounce == 0 && U.cutout == 1 ? 4u : 7u;
      auto h = isect.intersect(ry, scene, mask);
      // light panels are seen in reflections only
      float tHit = h.type == intersection_type::none ? 1e6 : h.distance;
      if (bounce > 0) for (int i = 0; i < LIGHTS; i++) {
        Quad q = lightAt(i, U.gap); float3 n = cross(q.a, q.b); float ar = length(n); n /= ar; float dn = dot(ry.direction, n); if (abs(dn) < 1e-5) continue;
        float t = dot(q.o - ry.origin, n) / dn; if (t <= 0 || t >= tHit) continue; float3 v = ry.origin + ry.direction * t - q.o;
        float u = dot(v, q.a) / dot(q.a, q.a), w = dot(v, q.b) / dot(q.b, q.b); if (u < 0 || u > 1 || w < 0 || w > 1) continue;
        float pl = t * t / (abs(dn) * ar) / LIGHTS; float wt = lastPdf < 0 ? 1.0 : lastPdf * lastPdf / (lastPdf * lastPdf + pl * pl); L += thr * q.e * wt; tHit = -1; break;
      }
      if (tHit < 0) break;
      if (h.type == intersection_type::none) { if (bounce == 0) { alpha = 0; break; } L += thr * room(ry.direction); break; }
      device const Inst &in = insts[h.instance_id]; constant Mat &m = mats[in.mat];
      uint i0 = idx[in.ix + h.primitive_id * 3], i1 = idx[in.ix + h.primitive_id * 3 + 1], i2 = idx[in.ix + h.primitive_id * 3 + 2];
      Vert v0 = verts[in.vs + i0], v1 = verts[in.vs + i1], v2 = verts[in.vs + i2]; float2 bc = h.triangle_barycentric_coord; float w0 = 1 - bc.x - bc.y;
      float3 po = float3(v0.p) * w0 + float3(v1.p) * bc.x + float3(v2.p) * bc.y;
      float3 no = normalize(float3(v0.n) * w0 + float3(v1.n) * bc.x + float3(v2.n) * bc.y);
      float2 uv = float2(v0.uv) * w0 + float2(v1.uv) * bc.x + float2(v2.uv) * bc.y;
      float3 go = cross(float3(v1.p) - float3(v0.p), float3(v2.p) - float3(v0.p)); if (dot(go, no) < 0) go = -go;
      float3 nb = no;
      if (m.bump > 0) { float e = 0.02; float b0 = bumpH(m, po, in.seed); float3 g = float3(bumpH(m, po + float3(e,0,0), in.seed), bumpH(m, po + float3(0,e,0), in.seed), bumpH(m, po + float3(0,0,e), in.seed)) - b0; g /= e; nb = normalize(no - (g - no * dot(g, no))); }
      float3 N = normalize(float3(dot(in.n0.xyz, nb), dot(in.n1.xyz, nb), dot(in.n2.xyz, nb)));
      float3 Ng = normalize(float3(dot(in.n0.xyz, go), dot(in.n1.xyz, go), dot(in.n2.xyz, go)));
      float3 V = -ry.direction; float3 P = ry.origin + ry.direction * h.distance;

      if (inside) thr *= exp(-absorb * h.distance);
      if (m.kind == 2) { // juice, oil, soy: refracts, and colors light by how far it travels
        float3 n = N; if (dot(n, V) < 0) n = -n; float3 gn = dot(Ng, V) < 0 ? -Ng : Ng;
        float eta = inside ? 1.36 : 1 / 1.36; float ci = saturate(dot(n, V)); float s2 = eta * eta * (1 - ci * ci);
        float F = 1; if (s2 < 1) { float ct = sqrt(1 - s2); float a = (eta * ci - ct) / (eta * ci + ct), b = (ci - eta * ct) / (ci + eta * ct); F = 0.5 * (a * a + b * b); }
        if (rnd(r) < F) { ry = ray(P + gn * 2e-3, reflect(ry.direction, n), 1e-3, 1e5); }
        else { float3 d = normalize(eta * ry.direction + (eta * ci - sqrt(1 - s2)) * n); ry = ray(P - gn * 2e-3, d, 1e-3, 1e5); inside = !inside; absorb = -log(max(m.color.rgb, 0.002)) * m.scale; }
        lastPdf = -1; continue;
      }
      if (dot(Ng, V) < 0) { Ng = -Ng; N = -N; }
      if (dot(N, V) < 0.02) N = normalize(N + V * (0.03 - dot(N, V)));

      float3 col = m.color.rgb; float rough = m.rough, spec = m.spec; bool metal = m.kind == 1;
      if (m.tex >= 0) {
        float2 t = uv; float show = 1;
        if (m.planar == 1) { t = float2((po.x - m.box.x) / m.box.z + 0.5, 0.5 - (po.y - m.box.y) / m.box.w); show = no.z > 0.35 && all(t > 0) && all(t < 1) ? 1.0 : 0.0; }
        float4 s = labels.sample(smp, t, uint(m.tex), level(0)); float3 lin = select(pow((s.rgb + 0.055) / 1.055, 2.4), s.rgb / 12.92, s.rgb <= 0.04045);
        lin = max(lin, 0.012); float k = s.a * show; col = mix(col, lin * 0.92, k); if (k > 0.5) { metal = false; spec = max(0.045, m.spec); }
      }
      if (m.kind == 3) { // steel deck, dusty where nothing has stood in front of it
        float d = 0.75 + 0.8 * fbm(P * 0.35 + 4.0, 4) + 0.3 * vnoise(P * 5.0); float clean = 0, line = 0;
        for (int i = 0; i < int(dust[0].x); i++) { float4 f = dust[i + 1]; float2 q = float2(P.x - f.x, P.z - f.y); q.x += 0.12 * (vnoise(P * 1.7 + i * 7.0) - 0.5); float dist = length(q) - f.z; clean = max(clean, 1 - smoothstep(-0.10, 0.10, dist)); line = max(line, (1 - smoothstep(0.0, 0.42, abs(dist - 0.16))) ); }
        if (dust[0].x > 0 && abs(P.y) < 0.6) {
          float zone = (1 - smoothstep(15.0, 19.0, abs(P.x))) * smoothstep(-50.0, -36.0, P.z) ; float amt = saturate(d * 0.72 * (1 - clean) + line * 0.5 * (1 - clean)) * zone * step(abs(P.y), 0.6);
          col = mix(col, float3(0.20, 0.165, 0.12), amt * 0.90); rough = mix(rough, 0.95, amt); spec *= 1 - 0.85 * amt; if (clean > 0.5) { col = mix(col, float3(0.74, 0.80, 0.90), 0.85 * zone); rough = 0.2; }
        }
      } else if (m.kind == 4) { // perforated panel
        float2 g = fract(P.xy / 2.54) - 0.5; float d = length(g) * 2.54; if (d < 0.34) { col *= 0.12; spec = 0; } else if (d < 0.46) col *= 1.25;
      } else if (m.kind == 5) { col *= 0.93 + 0.14 * vnoise(float3(po.x * 0.7, po.y * 9.0, po.z * 0.7)); }
      if (m.kind == 6) { float g = fbm(po * m.scale * 1.7 + float(in.seed % 53) * 2.7, 4) - 0.47; col *= max(0.1, 1 + 2.4 * m.box.x * g); } // uneven color, never flat
      if (m.glow > 0) { L += thr * col * m.glow; }

      float a = max(0.03, rough * rough), nv = saturate(dot(N, V)); float3 F0 = metal ? col : float3(spec); float3 Fv = F0 + (1 - F0) * pow(1 - nv, 5.0) * (metal ? 1.0 : 1 - rough);
      float pS = metal ? 1.0 : clamp(max(Fv.x, max(Fv.y, Fv.z)), 0.06, 0.9); bool pickS = rnd(r) < pS;

      // one light, one point on it
      int li = min(LIGHTS - 1, int(rnd(r) * LIGHTS)); Quad q = lightAt(li, U.gap); float3 lp = q.o + q.a * rnd(r) + q.b * rnd(r) - P; float d2 = dot(lp, lp); float3 Ld = lp / sqrt(d2);
      float3 qn = cross(q.a, q.b); float ar = length(qn); qn /= ar; float cl = abs(dot(Ld, qn)); float pl = d2 / max(cl * ar, 1e-4) / LIGHTS; float nl = dot(N, Ld); float seen = 0;
      if (nl > 0 && dot(Ng, Ld) > 0) {
        ray s(P + Ng * 2e-3, Ld, 1e-3, sqrt(d2) * 0.999);
        if (any.intersect(s, scene, 5u).type == intersection_type::none) seen = any.intersect(s, scene, 2u).type == intersection_type::none ? 1.0 : 0.42;
      }
      if (!pickS) {
        float3 t = thr * (1 - Fv) / (1 - pS) * col;
        if (seen > 0) { float pb = nl / PI; L += t * q.e * seen * pb / pl * (pl * pl / (pl * pl + pb * pb)); }
        float3 d = cosHemi(N, r); if (dot(d, Ng) <= 0) break; lastPdf = max(1e-4, dot(N, d) / PI); thr = t; ry = ray(P + Ng * 2e-3, d, 1e-3, 1e5);
      } else {
        float3 t = thr / pS;
        if (seen > 0) { float3 H = normalize(Ld + V); float nh = saturate(dot(N, H)), vh = saturate(dot(V, H)), D = ggxD(nh, a); float3 F = F0 + (1 - F0) * pow(1 - vh, 5.0); float pb = D * nh / max(4 * vh, 1e-4); L += t * q.e * seen * F * D * smithG(nv, nl, a) / max(4 * nv, 1e-3) / pl * (pl * pl / (pl * pl + pb * pb)); }
        float u = rnd(r), ph = 2 * PI * rnd(r), ct = sqrt((1 - u) / (1 + (a * a - 1) * u)), st = sqrt(max(0.0, 1 - ct * ct)); float3 tt, bb; basis(N, tt, bb);
        float3 H = normalize(tt * st * cos(ph) + bb * st * sin(ph) + N * ct); float vh = dot(V, H); float3 d = 2 * vh * H - V; float nl2 = dot(N, d); if (nl2 <= 0 || vh <= 0 || dot(Ng, d) <= 0) break;
        float3 F = F0 + (1 - F0) * pow(1 - vh, 5.0); lastPdf = ggxD(ct, a) * ct / (4 * vh); thr = t * F * smithG(nv, nl2, a) * vh / max(nv * ct, 1e-4); ry = ray(P + Ng * 2e-3, d, 1e-3, 1e5);
      }
      if (bounce > 2) { float q2 = min(0.95, max(thr.x, max(thr.y, thr.z))); if (rnd(r) > q2) break; thr /= q2; }
    }
    float lum = max(L.x, max(L.y, L.z)); if (lum > 7) L *= 7 / lum; if (!(L.x + L.y + L.z < 1e6)) L = 0;
    total += float4(L * alpha, alpha);
  }
  accum[px.x + px.y * U.w] = total;
}
