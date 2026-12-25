// Path tracer for the tray drawings. Every surface here is procedural: no photo or texture is read.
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
inline float3 h33(int3 p) { return float3(h3(p), h3(p + int3(113, 7, 41)), h3(p + int3(17, 191, 73))); }
float vnoise(float3 p) {
  int3 i = int3(floor(p)); float3 f = fract(p); f = f * f * f * (f * (f * 6 - 15) + 10);
  return mix(mix(mix(h3(i), h3(i + int3(1,0,0)), f.x), mix(h3(i + int3(0,1,0)), h3(i + int3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + int3(0,0,1)), h3(i + int3(1,0,1)), f.x), mix(h3(i + int3(0,1,1)), h3(i + int3(1,1,1)), f.x), f.y), f.z);
}
float fbm(float3 p, int o) { float a = 0.5, s = 0; for (int i = 0; i < o; i++) { s += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }
// x: nearest distance, y: second nearest, z: cell id
float3 worley(float3 p) {
  int3 i = int3(floor(p)); float3 f = fract(p); float a = 9, b = 9, id = 0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    int3 g = int3(x, y, z); float3 r = float3(g) + h33(i + g) - f; float d = dot(r, r);
    if (d < a) { b = a; a = d; id = h3(i + g + 7); } else if (d < b) b = d;
  }
  return float3(sqrt(a), sqrt(b), id);
}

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
inline float3 sphereDir(thread Rng &r) { float z = 1 - 2 * rnd(r), p = 6.2831853 * rnd(r), s = sqrt(max(0.0, 1 - z * z)); return float3(s * cos(p), s * sin(p), z); }
inline float ggxD(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1) + 1; return a2 / (3.14159265 * d * d); }
inline float smithG(float nv, float nl, float a) {
  float a2 = a * a; float gv = nl * sqrt(nv * nv * (1 - a2) + a2), gl = nv * sqrt(nl * nl * (1 - a2) + a2);
  return 2 * nl * nv / max(gv + gl, 1e-6);
}

// ---------- materials ----------
struct Mat { float3 color; float rough; float f0; float3 metal; bool isMetal; float mfp; /* 0 = opaque */ };

enum { STEEL = 0, TABLE = 1, PATTY = 10, FRANK = 11, FISH = 12, HAM = 13, CHICKEN = 15, BROCCOLI = 16, PEA = 17, CORN = 18, CARROT = 19, BEAN = 20,
  MELON = 21, SEED = 22, GRAPE = 23, PINE = 24, KIWI = 25, ORANGE = 26, PEACH = 27, RICE = 28, PASTA = 29, POTATO = 30, HERB = 31, STEM = 32, RAISIN = 33,
  CANMETAL = 40, SAUCE = 41, SYRUP = 42, OLIVE = 43, CUBE = 45, CHILI = 47, CARTON = 50, RACK = 51, WALL = 52, SACK = 53, TAPE = 54 };

float bumpH(uint m, float3 p, float s) {
  switch (m) {
    case STEEL: return 0.0009 * vnoise(float3(p.x * 0.7, p.y * 46, 3)) + 0.0006 * vnoise(float3(p.x * 2.2, p.y * 120, 9)) + 0.010 * vnoise(float3(p.xy * 0.33, 1.5));
    case PATTY: { float3 q = p + 0.16 * float3(vnoise(p * 3.1 + s), vnoise(p * 3.1 + 9 + s), vnoise(p * 3.1 + 17)); float3 w = worley(q * 3.3 + s * 9), v = worley(q * 6.8 + s * 4); return 0.055 * sqrt(saturate(w.y - w.x)) + 0.030 * sqrt(saturate(v.y - v.x)) + 0.13 * fbm(p * 1.9 + s, 5); }
    case FRANK: return 0.010 * fbm(p * float3(3, 9, 9), 3) ;
    case FISH: { float3 q = p + 0.08 * float3(vnoise(p * 6 + s), vnoise(p * 6 + 5), vnoise(p * 6 + 9)); float3 w = worley(q * 8.5 + s * 5), v = worley(q * 19 + s * 3); return 0.055 * (1 - smoothstep(0.0, 0.8, w.x)) * (0.3 + w.z) + 0.022 * (1 - v.x) + 0.05 * fbm(p * 3, 3); }
    case HAM: return 0.006 * fbm(p * 5 + s, 3);
    case CHICKEN: { float3 w = worley(p * 4.2 + s); return 0.06 * fbm(p * 2.4 + s * 3, 5) + 0.012 * smoothstep(0.45, 0.05, w.x) + 0.05 * abs(vnoise(p * float3(2.4, 6.5, 3) + s) - 0.5); }
    case BROCCOLI: { float3 w = worley(p * 9.0 + s), v = worley(p * 19.0); return 0.075 * (1 - w.x) + 0.018 * (1 - v.x); }
    case STEM: return 0.02 * vnoise(p * float3(8, 8, 1.5));
    case PEA: return 0.010 * fbm(p * 5 + s * 31, 3);
    case CORN: return 0.008 * fbm(p * 6 + s * 13, 2);
    case CARROT: return 0.010 * fbm(p * 9 + s * 5, 3);
    case BEAN: return 0.012 * vnoise(p * float3(2, 14, 14)) + 0.006 * vnoise(p * 9);
    case MELON: return 0.030 * fbm(p * 6 + s, 4) + 0.010 * vnoise(p * 30);
    case PINE: { float a = atan2(p.y, p.x); return 0.05 * vnoise(float3(a * 16, length(p.xy) * 1.3, p.z * 2)) + 0.012 * vnoise(p * 14); }
    case KIWI: { float a = atan2(p.y, p.x); return 0.022 * vnoise(float3(a * 12, length(p.xy) * 1.2, 0)) + 0.010 * vnoise(p * 12); }
    case ORANGE: { float a = atan2(p.y, p.x); float r = length(p.xy); return 0.035 * vnoise(float3(a * 13, r * 2.0, s)) + 0.02 * vnoise(p * 9); }
    case PEACH: return 0.012 * fbm(p * 5, 3);
    case POTATO: return 0.05 * fbm(p * 3 + s * 7, 4) + 0.012 * vnoise(p * 15);
    case RAISIN: return 0.03 * fbm(p * 6 + s * 5, 3) + 0.10 * abs(vnoise(p * float3(2.6, 7, 7) + s * 7) - 0.5);
    case RICE: return 0.007 * vnoise(p * float3(2, 16, 16));
    case PASTA: return 0.004 * fbm(p * 12, 2);
    case SAUCE: return 0.05 * fbm(p * 1.6 + s, 4) + 0.012 * vnoise(p * 9);
    case CHILI: return 0.12 * fbm(p * 2.8 + s, 5) + 0.02 * vnoise(p * 14);
    case SYRUP: return 0.02 * vnoise(p * 1.1);
    case CUBE: return 0.02 * fbm(p * 5, 3);
    case SACK: return 0.012 * vnoise(p * float3(30, 3, 30)) + 0.012 * vnoise(p * float3(3, 30, 30)) + 0.10 * fbm(p * 0.6 + s, 3);
    case CARTON: return 0.004 * vnoise(p * float3(1, 9, 9));
    case TABLE: return 0.0;
    default: return 0.0;
  }
}

Mat material(uint m, float3 p, float3 n, float s, float4 tint) {
  Mat r; r.color = tint.rgb; r.rough = 0.4; r.f0 = 0.04; r.metal = float3(0); r.isMetal = false; r.mfp = 0;
  switch (m) {
    case STEEL: {
      float scr = vnoise(float3(p.x * 0.9, p.y * 60, 2)); float smudge = fbm(float3(p.xy * 0.22, 4), 3);
      r.isMetal = true; r.metal = float3(0.80, 0.805, 0.805) * (0.93 + 0.07 * scr); r.rough = 0.23 + 0.10 * smudge; break; }
    case CANMETAL: r.isMetal = true; r.metal = float3(0.82, 0.80, 0.76); r.rough = 0.2; break;
    case TABLE: r.color = float3(0.42, 0.60, 0.74); r.rough = 0.6; break;
    case PATTY: {
      float3 q = p + 0.16 * float3(vnoise(p * 3.1 + s), vnoise(p * 3.1 + 9 + s), vnoise(p * 3.1 + 17)); float3 w = worley(q * 3.3 + s * 9); float g = smoothstep(0.0, 0.35, w.y - w.x) * (0.55 + 0.6 * w.z); float f = fbm(p * 1.7 + s * 4, 4);
      float3 c = mix(float3(0.075, 0.030, 0.016), float3(0.34, 0.145, 0.060), g * 0.55 + f * 0.6);
      float top = smoothstep(0.55, 0.9, n.z);
      float bar = smoothstep(0.62, 0.85, sin(p.y * 3.9 + 0.3 * vnoise(p * 1.5)) * 0.5 + 0.5) * (0.75 + 0.5 * vnoise(p * 3.0));
      c = mix(c, float3(0.022, 0.011, 0.008), clamp(bar, 0.0, 1.0) * top * 0.88);
      r.color = c * (0.86 + 0.3 * vnoise(p * 14)); r.rough = mix(0.24, 0.6, smoothstep(0.35, 0.65, fbm(p * 2.4 + 7, 3))); r.f0 = 0.05; break; }
    case FRANK: {
      float f = fbm(p * float3(0.8, 2, 2) + s * 9, 4);
      float3 c = mix(float3(0.44, 0.085, 0.030), float3(0.66, 0.19, 0.065), f);
      float spot = smoothstep(0.52, 0.70, fbm(p * float3(1.0, 1.9, 1.9) + s * 21, 4)) * smoothstep(0.0, 0.8, n.z);
      r.color = mix(c, float3(0.12, 0.030, 0.014), spot * 0.9); r.rough = 0.22 + 0.15 * spot; r.f0 = 0.05; r.mfp = 0.05; break; }
    case FISH: {
      float3 q = p + 0.08 * float3(vnoise(p * 6 + s), vnoise(p * 6 + 5), vnoise(p * 6 + 9)); float3 w = worley(q * 8.5 + s * 5), v = worley(q * 19 + s * 3); float f = fbm(p * 0.9 + s * 3, 4);
      float3 c = mix(float3(0.88, 0.47, 0.105), float3(0.60, 0.215, 0.035), smoothstep(0.34, 0.70, f + (w.z - 0.5) * 0.30));
      c = mix(c, float3(0.95, 0.66, 0.27), smoothstep(0.80, 0.95, v.z) * 0.6); c *= mix(0.78, 1.06, smoothstep(0.8, 0.2, w.x));
      r.color = c; r.rough = 0.5; r.mfp = 0.03; break; }
    case HAM: {
      float f = fbm(p * float3(0.55, 0.55, 2) + s * 3, 4), g = fbm(p * float3(1.9, 1.3, 2) + s * 11, 4);
      float3 c = mix(float3(0.78, 0.27, 0.235), float3(0.90, 0.45, 0.38), smoothstep(0.28, 0.66, f));
      c = mix(c, float3(0.96, 0.68, 0.58), smoothstep(0.52, 0.70, g) * 0.55);
      float2 q = abs(p.xy); float edge = smoothstep(0.36, 0.0, tint.x - max(q.x, q.y * 1.045)); c = mix(c, float3(0.62, 0.27, 0.12), edge * 0.8);
      r.color = c; r.rough = 0.25 + 0.12 * f; r.mfp = 0.06; break; }
    case CHICKEN: {
      float f = fbm(p * 0.42 + s * 5, 3), g = fbm(p * 1.5 + s * 8, 5);
      float3 c = mix(float3(0.74, 0.34, 0.080), float3(0.44, 0.13, 0.022), smoothstep(0.30, 0.58, f * 0.65 + g * 0.35));
      c = mix(c, float3(0.11, 0.030, 0.010), smoothstep(0.50, 0.70, g * 0.55 + f * 0.5));
      float pep = worley(p * 5.5 + 3).x; float pid = worley(p * 5.5 + 3).z;
      c = mix(c, float3(0.045, 0.028, 0.018), smoothstep(0.17, 0.11, pep) * step(0.62, pid) * 0.85);
      c = mix(c, c * float3(0.62, 0.45, 0.36), smoothstep(0.55, 0.1, n.z)); r.color = c; r.rough = 0.17 + 0.22 * g; r.f0 = 0.06; r.mfp = 0.045; break; }
    case BROCCOLI: {
      float3 w = worley(p * 9.0 + s); float f = fbm(p * 0.9 + s * 3, 3);
      float3 c = mix(float3(0.060, 0.17, 0.018), float3(0.22, 0.40, 0.050), smoothstep(0.75, 0.1, w.x));
      c *= mix(0.8, 1.35, f); c = mix(c, float3(0.40, 0.52, 0.12), step(0.88, w.z) * 0.6);
      r.color = c; r.rough = 0.42; r.mfp = 0.035; break; }
    case STEM: { float f = vnoise(p * float3(7, 7, 1.2)); r.color = mix(float3(0.42, 0.58, 0.14), float3(0.60, 0.71, 0.27), f); r.rough = 0.35; r.mfp = 0.09; break; }
    case PEA: { float f = fbm(p * 2 + s * 40, 3); r.color = mix(float3(0.17, 0.40, 0.035), float3(0.31, 0.55, 0.075), s) * (0.85 + 0.35 * f); r.rough = 0.24; r.mfp = 0.08; break; }
    case CORN: { float tip = smoothstep(-0.10, -0.42, p.y); r.color = mix(mix(float3(0.97, 0.52, 0.022), float3(0.98, 0.63, 0.055), s), float3(0.96, 0.80, 0.42), tip); r.rough = 0.22; r.mfp = 0.09; break; }
    case CARROT: {
      float d = length(p.xy) / 1.25; float core = smoothstep(0.50, 0.44, d + 0.05 * vnoise(p * 3)); float ang = atan2(p.y, p.x);
      float3 c = mix(float3(0.95, 0.34, 0.025), float3(0.98, 0.50, 0.08), core * 0.8);
      c = mix(c, float3(0.99, 0.60, 0.16), smoothstep(0.65, 0.95, vnoise(float3(ang * 6, d * 2, s))) * 0.35 * (1 - core));
      r.color = c * (0.92 + 0.12 * s); r.rough = 0.26; r.mfp = 0.08; break; }
    case BEAN: { float f = fbm(p * float3(1, 4, 4) + s * 9, 3); bool cut = abs(n.x) > 0.8; r.color = cut ? float3(0.62, 0.76, 0.36) : mix(float3(0.13, 0.33, 0.045), float3(0.27, 0.50, 0.09), f * 0.7 + s * 0.35); r.rough = 0.28; r.mfp = 0.05; break; }
    case MELON: {
      // p.y runs from the rind (0) to the point
      float y = p.y + 0.10 * vnoise(p * 2.0); float f = fbm(p * 1.5 + s * 6, 4);
      float3 c = mix(float3(0.90, 0.085, 0.075), float3(0.96, 0.20, 0.15), f);
      c = mix(float3(0.93, 0.55, 0.42), c, smoothstep(0.75, 1.25, y)); c = mix(float3(0.90, 0.92, 0.70), c, smoothstep(0.55, 0.85, y));
      c = mix(float3(0.42, 0.62, 0.22), c, smoothstep(0.16, 0.42, y));
      float st = smoothstep(0.42, 0.58, vnoise(float3(p.x * 1.6, p.z * 0.8, 3 + s)));
      c = mix(mix(float3(0.035, 0.14, 0.03), float3(0.14, 0.34, 0.075), st), c, smoothstep(0.08, 0.2, y));
      r.color = c; r.rough = 0.24 + 0.15 * f; r.mfp = 0.07; break; }
    case SEED: r.color = mix(float3(0.022, 0.012, 0.010), float3(0.06, 0.03, 0.018), vnoise(p * 12)); r.rough = 0.22; r.f0 = 0.055; break;
    case GRAPE: {
      float f = fbm(p * 1.3 + s * 17, 4); float bloom = smoothstep(0.42, 0.72, f) * 0.35;
      float3 c = mix(float3(0.42, 0.028, 0.055), float3(0.24, 0.012, 0.050), s); c = mix(c, float3(0.62, 0.14, 0.12), smoothstep(0.5, 0.95, p.x * 0.7 + f * 0.7) * 0.7);
      c = mix(c, float3(0.46, 0.33, 0.42), bloom); r.color = c; r.rough = 0.13 + 0.45 * bloom; r.f0 = 0.045; r.mfp = 0.10; break; }
    case PINE: {
      float a = atan2(p.y, p.x), d = length(p.xy); float f = vnoise(float3(a * 13, d * 1.1, s * 4));
      float3 c = mix(float3(0.96, 0.56, 0.045), float3(0.98, 0.70, 0.15), f); c = mix(c, float3(0.90, 0.46, 0.03), smoothstep(2.6, 3.3, d) * 0.6);
      r.color = c; r.rough = 0.17; r.mfp = 0.10; break; }
    case KIWI: {
      float a = atan2(p.y, p.x), d = length(p.xy) / 2.35; float wob = 0.05 * (vnoise(float3(a * 3 + s * 9, s, 1)) - 0.5); d += wob;
      float ray = vnoise(float3(a * 9.5, s * 5, 0.5)) * 0.6 + vnoise(float3(a * 21, s * 3, 2)) * 0.4;
      float3 flesh = mix(float3(0.28, 0.50, 0.030), float3(0.52, 0.70, 0.12), ray * smoothstep(0.20, 0.5, d));
      flesh = mix(flesh, float3(0.62, 0.76, 0.22), smoothstep(0.42, 0.30, d) * 0.6);
      float3 core = float3(0.90, 0.90, 0.62); float coreR = 0.235 + 0.05 * (ray - 0.5);
      float3 c = mix(core, flesh, smoothstep(coreR, coreR + 0.06, d));
      c = mix(c, float3(0.36, 0.52, 0.05), smoothstep(0.80, 0.95, d) * 0.5);
      // seeds in a ring round the core
      float k = 34; float ai = a / 6.2831853 * k; float id = floor(ai); float jx = h3(int3(int(id), int(s * 977), 5)), jr = h3(int3(int(id), int(s * 977), 9));
      float2 q = float2((fract(ai) - 0.35 - 0.3 * jx) * 6.2831853 / k * d * 2.35, (d - (0.36 + 0.13 * jr)) * 2.35);
      float sd = length(q * float2(1.0, 0.52)); if (abs(n.z) > 0.5) c = mix(float3(0.018, 0.012, 0.010), c, smoothstep(0.055, 0.075, sd));
      bool skin = abs(n.z) < 0.55 && d > 0.9; r.color = skin ? float3(0.33, 0.24, 0.10) : c; r.rough = skin ? 0.7 : 0.18; r.mfp = skin ? 0 : 0.09; break; }
    case ORANGE: {
      float a = atan2(p.y, p.x), d = length(p.xy) / 3.4; float k = 10; float seg = abs(fract(a / 6.2831853 * k + 0.12 * (vnoise(float3(a * 1.2, s, 0)) - .5)) - 0.5) * 2; // 1 at membrane
      float wall = smoothstep(0.0, 1.0, (1 - seg) * d * 3.4 * 3.14159 / k / 0.055);
      float pulp = vnoise(float3(a * 13, d * 7.0, s * 3)); float3 c = mix(float3(0.96, 0.36, 0.015), float3(0.99, 0.56, 0.07), pulp);
      float3 pith = float3(0.98, 0.86, 0.62); c = mix(pith, c, wall * smoothstep(0.09, 0.15, d)); c = mix(c, pith, smoothstep(0.865, 0.90, d)); c = mix(c, float3(0.95, 0.36, 0.01), smoothstep(0.945, 0.965, d));
      bool skin = abs(n.z) < 0.5 && d > 0.9; r.color = skin ? float3(0.95, 0.36, 0.01) : c; r.rough = 0.22; r.mfp = 0.09; break; }
    case PEACH: { float f = fbm(p * 1.4 + s * 6, 3); r.color = tint.w > 0.5 && tint.y < 0.95 ? tint.rgb * (0.88 + 0.24 * f) : mix(mix(float3(0.97, 0.37, 0.022), float3(0.98, 0.52, 0.075), f + s * 0.2), float3(0.80, 0.13, 0.03), smoothstep(-0.35, -0.75, p.y) * 0.55); r.rough = 0.11; r.mfp = 0.12; break; }
    case RICE: { float f = fbm(p * float3(1.4, 4, 4) + s * 21, 3); r.color = mix(float3(0.36, 0.185, 0.072), float3(0.63, 0.40, 0.20), clamp(s * 0.75 + f * 0.45, 0.0, 1.0)); r.rough = 0.30; r.mfp = 0.06; break; }
    case PASTA: { float f = fbm(p * 1.3 + s * 6, 3); r.color = mix(float3(0.91, 0.52, 0.145), float3(0.96, 0.655, 0.26), f * 0.7 + s * 0.35); r.rough = 0.22; r.mfp = 0.08; break; }
    case POTATO: {
      float f = fbm(p * 0.9 + s * 7, 4), g = fbm(p * 3.2 + s * 5, 4); bool skin = p.z < 0.15 && length(p.xy / float2(1.95, 1.45)) + max(0.0, -p.z) * 0.2 > 0.86;
      float3 c = mix(float3(0.93, 0.62, 0.17), float3(0.80, 0.38, 0.065), smoothstep(0.34, 0.62, f * 0.6 + g * 0.4)); c = mix(c, float3(0.34, 0.12, 0.022), smoothstep(0.54, 0.72, g * 0.6 + f * 0.4));
      if (skin) c = mix(float3(0.46, 0.22, 0.075), float3(0.62, 0.34, 0.12), g); r.color = c; r.rough = 0.24 + 0.2 * g; r.mfp = skin ? 0.03 : 0.07; break; }
    case RAISIN: { float f = fbm(p * 2 + s * 9, 4); r.color = mix(float3(0.030, 0.010, 0.016), float3(0.15, 0.040, 0.034), f * 0.8 + s * 0.3); r.rough = 0.42 + 0.25 * f; r.f0 = 0.035; r.mfp = 0.03; break; }
    case HERB: r.color = mix(float3(0.06, 0.20, 0.03), float3(0.16, 0.36, 0.06), s); r.rough = 0.4; break;
    case SAUCE: { float f = fbm(p * 1.8 + s, 4); r.color = tint.rgb * (0.75 + 0.5 * f); r.rough = 0.16; r.mfp = 0.05; break; }
    case CHILI: { float f = fbm(p * 1.9 + s, 5), g = fbm(p * 5 + 4, 3); r.color = mix(tint.rgb * 0.55, mix(tint.rgb * 1.7, float3(0.55, 0.16, 0.025), g * 0.6), smoothstep(0.3, 0.7, f)); r.rough = 0.17 + 0.25 * g; r.mfp = 0.03; break; }
    case SYRUP: r.color = tint.rgb; r.rough = 0.10; break;
    case OLIVE: { r.color = mix(float3(0.030, 0.018, 0.022), float3(0.09, 0.045, 0.045), vnoise(p * 2 + s * 9)); r.rough = 0.13; break; }
    case CUBE: { r.color = tint.rgb * (0.88 + 0.25 * vnoise(p * 3 + s * 5)); r.rough = 0.13; r.mfp = 0.10; break; }
    case CARTON: { float f = vnoise(p * float3(0.5, 6, 6)); r.color = tint.rgb * (0.94 + 0.08 * f); r.rough = 0.75; break; }
    case SACK: { float f = vnoise(p * float3(14, 14, 2)); r.color = tint.rgb * (0.88 + 0.16 * f); r.rough = 0.7; break; }
    case RACK: r.color = tint.rgb; r.rough = 0.35; break;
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
                  constant uint &firstRow [[buffer(6)]]) {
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
    float2 at = float2(px) + 0.5 + float2(jx < .5 ? sqrt(2 * jx) - 1 : 1 - sqrt(2 - 2 * jx), jy < .5 ? sqrt(2 * jy) - 1 : 1 - sqrt(2 - 2 * jy)) * 0.75;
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
      Mat mt = material(m, po, no, in.seed, in.tint);
      // bump, in object space
      float e = m == STEEL ? 0.006 : 0.012; float b0 = bumpH(m, po, in.seed);
      float3 g = float3(bumpH(m, po + float3(e,0,0), in.seed), bumpH(m, po + float3(0,e,0), in.seed), bumpH(m, po + float3(0,0,e), in.seed)) - b0; g /= e;
      float3 nb = normalize(no - (g - no * dot(g, no)));
      float3 N = normalize(float3(dot(in.n0.xyz, nb), dot(in.n1.xyz, nb), dot(in.n2.xyz, nb)));
      float3 Ng = normalize(float3(dot(in.n0.xyz, go), dot(in.n1.xyz, go), dot(in.n2.xyz, go)));
      float3 V = -ry.direction; if (dot(Ng, V) < 0) { Ng = -Ng; N = -N; }
      if (dot(N, V) < 0.02) N = normalize(N + V * (0.03 - dot(N, V)));
      float3 P = ry.origin + ry.direction * h.distance;
      float a = max(0.02, mt.rough * mt.rough); float nv = saturate(dot(N, V));
      float3 F0 = mt.isMetal ? mt.metal : float3(mt.f0); float3 Fv = F0 + (1 - F0) * pow(1 - nv, 5.0);
      float pSpec = mt.isMetal ? 1.0 : clamp(max(Fv.x, max(Fv.y, Fv.z)), 0.08, 0.95);

      bool diffuseExit = false; float3 dN = N; float3 dThr = 0; float3 dP = P;
      bool pickSpec = rnd(r) < pSpec;
      if (!pickSpec) {
        dThr = thr * (1 - Fv) / (1 - pSpec);
        if (mt.mfp <= 0) { dThr *= mt.color; dP = P + Ng * 1e-3; dN = N; diffuseExit = true; }
        else {
          // random walk under the skin
          float3 A = mt.color; float3 alb = 1 - exp(-5.09406 * A + 2.61188 * A * A - 4.31805 * A * A * A);
          float3 pos = P - Ng * 2e-3; float3 dir = -cosHemi(Ng, r); bool out = false; float3 w = 1;
          for (int k = 0; k < 90; k++) {
            float t = -log(max(1e-6, 1 - rnd(r))) * mt.mfp;
            ray q(pos, dir, 1e-4, t); auto hh = isect.intersect(q, scene, 0xff);
            if (hh.type != intersection_type::none) {
              device const Inst &jn = insts[hh.instance_id];
              uint a0 = idx[jn.indexStart + hh.primitive_id * 3], a1 = idx[jn.indexStart + hh.primitive_id * 3 + 1], a2 = idx[jn.indexStart + hh.primitive_id * 3 + 2];
              float3 e0 = float3(verts[jn.vertexStart + a0].p), e1 = float3(verts[jn.vertexStart + a1].p), e2 = float3(verts[jn.vertexStart + a2].p);
              float3 gg = cross(e1 - e0, e2 - e0); float3 wn = normalize(float3(dot(jn.n0.xyz, gg), dot(jn.n1.xyz, gg), dot(jn.n2.xyz, gg)));
              if (dot(wn, dir) < 0) wn = -wn;
              dP = pos + dir * hh.distance + wn * 1.5e-3; dN = wn; out = true; break;
            }
            pos += dir * t; w *= alb; dir = sphereDir(r);
            float mx = max(w.x, max(w.y, w.z)); if (k > 4) { if (rnd(r) > mx) break; w /= mx; }
          }
          if (!out) break;
          // short walks keep the bumped normal so fine texture survives
          if (distance(dP, P) < mt.mfp * 2.5) dN = normalize(mix(dN, N, 0.8));
          dThr *= w; diffuseExit = true;
        }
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
