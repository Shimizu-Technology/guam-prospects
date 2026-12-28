// Path tracer for the drawings. Surfaces are procedural, apart from the lettering on cartons.
#include <metal_stdlib>
#include <metal_raytracing>
using namespace metal;
using namespace raytracing;

struct Uniforms {
  float4 cam;      // xyz eye, w unused
  float4 window;   // left, top, cm per pixel, plane z the picture is measured on
  uint width, height, sample, spp;
  uint alphaTable; uint seed; float exposure; uint ortho;
  float4 lightDir; // xyz, w = cos of the cone
};
struct Inst {
  float4 n0, n1, n2;       // normal matrix rows
  uint vertexStart, indexStart, material; float seed;
  float4 tint;
};
struct Vert { packed_float3 p; packed_float3 n; };

// ---------- random ----------
struct Rng { uint s; };
inline float rnd(thread Rng &r) {
  r.s = r.s * 747796405u + 2891336453u;
  uint w = ((r.s >> ((r.s >> 28u) + 4u)) ^ r.s) * 277803737u;
  w = (w >> 22u) ^ w;
  return float(w >> 8) * (1.0 / 16777216.0);
}
inline uint hashU(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }

// ---------- noise ----------
inline float h3(int3 p) { uint n = hashU(uint(p.x) * 73856093u ^ uint(p.y) * 19349663u ^ uint(p.z) * 83492791u); return float(n) * (1.0 / 4294967296.0); }
float vnoise(float3 p) {
  int3 i = int3(floor(p)); float3 f = fract(p); f = f * f * f * (f * (f * 6 - 15) + 10);
  return mix(mix(mix(h3(i), h3(i + int3(1,0,0)), f.x), mix(h3(i + int3(0,1,0)), h3(i + int3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + int3(0,0,1)), h3(i + int3(1,0,1)), f.x), mix(h3(i + int3(0,1,1)), h3(i + int3(1,1,1)), f.x), f.y), f.z);
}
float fbm(float3 p, int o) { float a = 0.5, s = 0; for (int i = 0; i < o; i++) { s += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }

// ---------- light: one warm window up and to the left, a pale room ----------
float3 room(float3 d) {
  float up = d.z * 0.5 + 0.5;
  float3 c = mix(float3(0.16, 0.18, 0.21), float3(0.60, 0.64, 0.70), smoothstep(0.3, 1.0, up));
  float w = dot(d, normalize(float3(-0.5, 0.62, 0.8)));
  c += float3(0.80, 0.80, 0.79) * smoothstep(0.72, 1.0, w);
  // a dimmer strip on the right keeps the shadow side of round things readable
  float s = dot(d, normalize(float3(0.95, -0.15, 0.42)));
  c += float3(0.62, 0.72, 0.86) * smoothstep(0.88, 0.97, s) * 1.6;
  // dark ceiling band: gives the pressed edges a line to reflect
  c *= 1.0 - 0.55 * smoothstep(0.10, 0.0, abs(d.y + 0.34 + 0.12 * d.x)) * smoothstep(0.2, 0.6, d.z);
  return c;
}
constant float3 KEY = float3(14.6, 13.3, 11.4);
inline float keyMask(float3 d, float4 L) { return smoothstep(L.w, L.w + (1 - L.w) * 0.35, dot(d, L.xyz)); }

inline void basis(float3 n, thread float3 &t, thread float3 &b) {
  float s = n.z >= 0 ? 1.0 : -1.0; float a = -1.0 / (s + n.z); float c = n.x * n.y * a;
  t = float3(1 + s * n.x * n.x * a, s * c, -s * n.x); b = float3(c, s + n.y * n.y * a, -n.y);
}
inline float3 cosHemi(float3 n, thread Rng &r) {
  float u = rnd(r), p = 6.2831853 * rnd(r); float q = sqrt(u); float3 t, b; basis(n, t, b);
  return normalize(t * q * cos(p) + b * q * sin(p) + n * sqrt(max(0.0, 1 - u)));
}
inline float ggxD(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1) + 1; return a2 / (3.14159265 * d * d); }
inline float smithG(float nv, float nl, float a) {
  float a2 = a * a; float gv = nl * sqrt(nv * nv * (1 - a2) + a2), gl = nv * sqrt(nl * nl * (1 - a2) + a2);
  return 2 * nl * nv / max(gv + gl, 1e-6);
}

// ---------- materials ----------
struct Mat { float3 color; float rough; float f0; float3 metal; bool isMetal; };

enum { STEEL = 0, TABLE = 1, CANMETAL = 40, CARTON = 50, RACK = 51, WALL = 52, TAPE = 54, WRAP = 55, PANEL = 56, PLATE = 57, LABEL = 61 };

float bumpH(uint m, float3 p, float s, float4 tint) {
  switch (m) {
    case STEEL: return 0.0009 * vnoise(float3(p.x * 0.7, p.y * 46, 3)) + 0.0006 * vnoise(float3(p.x * 2.2, p.y * 120, 9)) + 0.010 * vnoise(float3(p.xy * 0.33, 1.5));
    case PLATE: return 0.0009 * vnoise(float3(p.x * 0.7, p.y * 46, 3));
    case CARTON: return 0.004 * vnoise(p * float3(1, 9, 9)) + 0.02 * fbm(p * 0.7 + s * 9, 2);
    case WRAP: return 0.05 * abs(vnoise(float3(p.x * 0.35 + p.y * 0.9, p.y * 2.2 - p.x * 0.8, s * 9)) - 0.5) + 0.03 * vnoise(p * float3(0.5, 0.8, 1) + s);
    default: return 0.0;
  }
}

Mat material(uint m, float3 p, float3 n, float s, float4 tint) {
  Mat r; r.color = tint.rgb; r.rough = 0.4; r.f0 = 0.04; r.metal = float3(0); r.isMetal = false;
  switch (m) {
    case STEEL: {
      float scr = vnoise(float3(p.x * 0.9, p.y * 60, 2)); float smudge = fbm(float3(p.xy * 0.22, 4), 3);
      r.isMetal = true; r.metal = float3(0.80, 0.805, 0.805) * (0.93 + 0.07 * scr); r.rough = 0.23 + 0.10 * smudge;
break; }
    case CANMETAL: r.isMetal = true; r.metal = float3(0.82, 0.80, 0.76); r.rough = 0.27; break;
    case TABLE: r.color = float3(0.018, 0.045, 0.070); r.rough = 0.6; break;
    case CARTON: { float f = vnoise(p * float3(0.5, 6, 6)); r.color = tint.rgb * (0.94 + 0.08 * f); r.rough = 0.75; break; }
    case RACK: r.color = tint.rgb; r.rough = 0.35; break;
    case WALL: r.color = tint.rgb * (0.97 + 0.05 * fbm(p * 0.2, 3)); r.rough = 0.35; break;
    // cartons under stretch film: milky where it folds, shiny all over
    case WRAP: { float f = abs(vnoise(float3(p.x * 0.35 + p.y * 0.9, p.y * 2.2 - p.x * 0.8, s * 9)) - 0.5) * 2; r.color = mix(tint.rgb, float3(0.72, 0.78, 0.83), 0.25 + 0.14 * smoothstep(0.25, 0.02, f)); r.rough = 0.20; r.f0 = 0.06; break; }
    // insulated wall panels, seamed, frosted here and there
    case PANEL: { float g = fbm(p * float3(0.10, 0.16, 1), 4); float x = abs(fract(p.x / 11.4 + 0.5) - 0.5) * 11.4; r.color = tint.rgb * mix(1.0, 0.45, smoothstep(0.16, 0.05, x)); r.color = mix(r.color, float3(0.88, 0.92, 0.95), smoothstep(0.45, 0.7, g) * 0.6); r.rough = 0.35; break; }
    // the name plate: brushed steel, its letters filled with dark enamel
    case PLATE: { float e = smoothstep(0.485, 0.465, p.z); r.isMetal = e < 0.5; r.metal = float3(0.84, 0.85, 0.855) * (0.92 + 0.08 * vnoise(float3(p.x * 0.9, p.y * 60, 2))); r.color = float3(0.006, 0.016, 0.026); r.rough = e < 0.5 ? 0.27 : 0.7; r.f0 = 0.02; break; }
    case LABEL: r.rough = 0.55; break;
    default: r.rough = 0.6; break;
  }
  return r;
}

kernel void trace(uint2 grid [[thread_position_in_grid]],
                  constant Uniforms &U [[buffer(0)]],
                  instance_acceleration_structure scene [[buffer(1)]],
                  device const Inst *insts [[buffer(2)]],
                  device const Vert *verts [[buffer(3)]],
                  device const uint *idx [[buffer(4)]],
                  device float4 *accum [[buffer(5)]],
                  constant uint &firstRow [[buffer(6)]],
                  device const packed_float2 *uvs [[buffer(7)]],
                  texture2d_array<float> colorMap [[texture(0)]]) {
  constexpr sampler smp(filter::linear, address::repeat);
  uint2 px = grid + uint2(0, firstRow);
  if (px.x >= U.width || px.y >= U.height) return;
  intersector<triangle_data, instancing> isect; isect.assume_geometry_type(geometry_type::triangle);
  intersector<triangle_data, instancing> any; any.assume_geometry_type(geometry_type::triangle); any.accept_any_intersection(true);
  float4 total = 0;
  float3 K = U.lightDir.xyz; float cosK = U.lightDir.w; float keyPdf = 1.0 / (6.2831853 * (1 - cosK)); float3 kt, kb; basis(K, kt, kb);

  for (uint sp = 0; sp < U.spp; sp++) {
    Rng r; r.s = hashU(px.x + px.y * 8191u + hashU((U.sample + sp) * 9781u + U.seed));
    // tent filter
    float jx = rnd(r), jy = rnd(r);
    float2 at = float2(px) + 0.5 + float2(jx < .5 ? sqrt(2 * jx) - 1 : 1 - sqrt(2 - 2 * jx), jy < .5 ? sqrt(2 * jy) - 1 : 1 - sqrt(2 - 2 * jy)) * 0.62;
    float3 target = float3(U.window.x + at.x * U.window.z, U.window.y - at.y * U.window.z, U.window.w);
    ray ry;
    if (U.ortho == 1) { ry = ray(float3(target.xy, U.cam.z), float3(0, 0, -1), 0.0, 1e5); }
    else ry = ray(U.cam.xyz, normalize(target - U.cam.xyz), 0.0, 1e5);
    float3 thr = 1, L = 0; float alpha = 1; float lastPdf = -1; float fill = 1; // <0: count the key light in full
    for (int bounce = 0; bounce < 9; bounce++) {
      auto h = isect.intersect(ry, scene, 0xff);
      if (h.type == intersection_type::none) {
        L += thr * room(ry.direction) * fill;
        float km = keyMask(ry.direction, U.lightDir);
        if (km > 0) { float w = lastPdf < 0 ? 1.0 : lastPdf * lastPdf / (lastPdf * lastPdf + keyPdf * keyPdf); L += thr * KEY * km * w; }
        if (bounce == 0) alpha = 0;
        break;
      }
      device const Inst &in = insts[h.instance_id];
      uint i0 = idx[in.indexStart + h.primitive_id * 3], i1 = idx[in.indexStart + h.primitive_id * 3 + 1], i2 = idx[in.indexStart + h.primitive_id * 3 + 2];
      Vert v0 = verts[in.vertexStart + i0], v1 = verts[in.vertexStart + i1], v2 = verts[in.vertexStart + i2];
      float2 bc = h.triangle_barycentric_coord; float w0 = 1 - bc.x - bc.y;
      float3 po = float3(v0.p) * w0 + float3(v1.p) * bc.x + float3(v2.p) * bc.y;
      float3 no = normalize(float3(v0.n) * w0 + float3(v1.n) * bc.x + float3(v2.n) * bc.y);
      float3 go = cross(float3(v1.p) - float3(v0.p), float3(v2.p) - float3(v0.p)); if (dot(go, no) < 0) go = -go;
      uint m = in.material;
      if (bounce == 0 && m == TABLE && U.alphaTable == 1) { alpha = 0; }
      float3 P = ry.origin + ry.direction * h.distance;
      Mat mt = material(m, po, no, in.seed, in.tint);
      // letters pressed into a tray are filled with dark enamel, so they read at any size
      if (m == STEEL) { float w0 = 1 - bc.x - bc.y; float ink = uvs[in.vertexStart + i0][0] * w0 + uvs[in.vertexStart + i1][0] * bc.x + uvs[in.vertexStart + i2][0] * bc.y; mt.metal *= mix(float3(1), float3(0.035, 0.05, 0.065), smoothstep(0.35, 0.65, ink)); mt.rough = mix(mt.rough, 0.5, ink); }
      // bump, in object space
      float e = m == STEEL ? 0.006 : 0.012; float b0 = bumpH(m, po, in.seed, in.tint);
      float3 g = float3(bumpH(m, po + float3(e,0,0), in.seed, in.tint), bumpH(m, po + float3(0,e,0), in.seed, in.tint), bumpH(m, po + float3(0,0,e), in.seed, in.tint)) - b0; g /= e;
      float3 nb = normalize(no - (g - no * dot(g, no)));
      if (m == LABEL) {
        float2 u0 = float2(uvs[in.vertexStart + i0]), u1 = float2(uvs[in.vertexStart + i1]), u2 = float2(uvs[in.vertexStart + i2]); float2 uv = u0 * w0 + u1 * bc.x + u2 * bc.y; uint layer = uint(in.tint.x);
        // tint.y is how light this carton's board is, with a little scuffing toward its edges
        float2 edge = min(uv, 1 - uv); float worn = fbm(float3(uv * float2(7, 5), in.seed * 40), 3);
        mt.color = colorMap.sample(smp, uv, layer).rgb * in.tint.y * (0.93 + 0.12 * worn) * mix(0.90, 1.0, smoothstep(0.0, 0.05, min(edge.x, edge.y)));
      }
      float3 N = normalize(float3(dot(in.n0.xyz, nb), dot(in.n1.xyz, nb), dot(in.n2.xyz, nb)));
      float3 Ng = normalize(float3(dot(in.n0.xyz, go), dot(in.n1.xyz, go), dot(in.n2.xyz, go)));
      float3 V = -ry.direction; if (dot(Ng, V) < 0) { Ng = -Ng; N = -N; }
      if (dot(N, V) < 0.02) N = normalize(N + V * (0.03 - dot(N, V)));
      float a = max(0.02, mt.rough * mt.rough); float nv = saturate(dot(N, V));
      float3 F0 = mt.isMetal ? mt.metal : float3(mt.f0); float3 Fv = F0 + (1 - F0) * pow(1 - nv, 5.0);
      float pSpec = mt.isMetal ? 1.0 : clamp(max(Fv.x, max(Fv.y, Fv.z)), 0.08, 0.95);

      bool diffuseExit = false; float3 dN = N; float3 dThr = 0; float3 dP = P;
      bool pickSpec = rnd(r) < pSpec;
      if (!pickSpec) {
        dThr = thr * (1 - Fv) / (1 - pSpec);
        dThr *= mt.color; dP = P + Ng * 1e-3; dN = N; diffuseExit = true;
      }
      // key light, sampled over its cone
      float ku = 1 - rnd(r) * (1 - cosK), kp = 6.2831853 * rnd(r), ks = sqrt(max(0.0, 1 - ku * ku));
      float3 Ld = normalize(kt * ks * cos(kp) + kb * ks * sin(kp) + K * ku); float km = keyMask(Ld, U.lightDir);
      if (diffuseExit) {
        float nl = dot(dN, Ld);
        if (nl > 0 && km > 0) {
          ray s(dP, Ld, 1e-3, 1e5);
          if (any.intersect(s, scene, 0xff).type == intersection_type::none) { float pb = nl / 3.14159265; float wm = keyPdf * keyPdf / (keyPdf * keyPdf + pb * pb); L += dThr * KEY * km * pb / keyPdf * wm; }
        }
        fill = 0.62; float3 d = cosHemi(dN, r); lastPdf = max(1e-4, dot(dN, d) / 3.14159265); thr = dThr; ry = ray(dP, d, 1e-3, 1e5);
      } else {
        float nl = dot(N, Ld); float3 sThr = thr / pSpec;
        if (nl > 0 && km > 0) {
          ray s(P + Ng * 1.5e-3, Ld, 1e-3, 1e5);
          if (any.intersect(s, scene, 0xff).type == intersection_type::none) {
            float3 H = normalize(Ld + V); float nh = saturate(dot(N, H)), vh = saturate(dot(V, H)); float D = ggxD(nh, a); float3 F = F0 + (1 - F0) * pow(1 - vh, 5.0);
            float pb = D * nh / max(4 * vh, 1e-4); float wm = keyPdf * keyPdf / (keyPdf * keyPdf + pb * pb);
            L += sThr * KEY * km * F * D * smithG(nv, nl, a) / max(4 * nv, 1e-3) / keyPdf * wm;
          }
        }
        float u = rnd(r), ph = 6.2831853 * rnd(r); float ct = sqrt((1 - u) / (1 + (a * a - 1) * u)), st = sqrt(max(0.0, 1 - ct * ct)); float3 t, b; basis(N, t, b);
        float3 H = normalize(t * st * cos(ph) + b * st * sin(ph) + N * ct); float vh = dot(V, H); float3 d = 2 * vh * H - V; float nl2 = dot(N, d);
        if (nl2 <= 0 || vh <= 0 || dot(Ng, d) <= 0) break;
        float3 F = F0 + (1 - F0) * pow(1 - vh, 5.0); float D = ggxD(ct, a); lastPdf = D * ct / (4 * vh);
        thr = sThr * F * smithG(nv, nl2, a) * vh / max(nv * ct, 1e-4); ry = ray(P + Ng * 1.5e-3, d, 1e-3, 1e5);
      }
      if (bounce > 2) { float q = min(0.95, max(thr.x, max(thr.y, thr.z))); if (rnd(r) > q) break; thr /= q; }
    }
    // tame fireflies
    float lum = max(L.x, max(L.y, L.z)); if (lum > 12) L *= 12 / lum;
    if (!(L.x + L.y + L.z < 1e6)) L = 0;
    total += float4(L * alpha, alpha);
  }
  accum[px.x + px.y * U.width] = total;
}
