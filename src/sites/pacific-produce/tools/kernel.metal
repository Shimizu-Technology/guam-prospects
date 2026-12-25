// Path tracer for the tray drawings. Surfaces are procedural, apart from the scanned apples and bananas and the lettering on cartons.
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

enum { STEEL = 0, TABLE = 1, FRANK = 11, BACON = 14, PEPPER = 16, TOMATO = 17, CARROT = 19, PINE = 24, ORANGE = 26, PEACH = 27, PASTA = 29, STEM = 32, RAISIN = 33,
  CANMETAL = 40, SAUCE = 41, SYRUP = 42, OLIVE = 43, PEAR = 44, CUBE = 45, CHILI = 47, CARTON = 50, RACK = 51, WALL = 52, TAPE = 54, WRAP = 55, PANEL = 56, PLATE = 57, SCAN = 60, LABEL = 61 };

// the cut face of an orange: 0 at a membrane, 1 in the middle of a segment
inline float membrane(float2 p, float f) { float g = atan2(p.y, p.x); float a = g / 6.2831853 * 11 + 0.22 * sin(g * 2 + f); return 1 - abs(fract(a) - 0.5) * 2; }
inline float3 vesicles(float2 p, float s) { float g = atan2(p.y, p.x), l = length(p); return worley(float3(g * 7.5 + 0.25 * vnoise(float3(p * 3, s)), l * 1.35 + 0.35 * vnoise(float3(g * 5, l, s)), s * 7)); }
float bumpH(uint m, float3 p, float s, float4 tint) {
  switch (m) {
    case STEEL: return 0.0009 * vnoise(float3(p.x * 0.7, p.y * 46, 3)) + 0.0006 * vnoise(float3(p.x * 2.2, p.y * 120, 9)) + 0.010 * vnoise(float3(p.xy * 0.33, 1.5));
    case PLATE: return 0.0009 * vnoise(float3(p.x * 0.7, p.y * 46, 3));
    case FRANK: return 0.020 * fbm(p * float3(1.6, 7, 7) + s * 5, 4) + 0.006 * vnoise(p * float3(5, 26, 26));
    case BACON: return 0.05 * fbm(p * float3(1.1, 5, 5) + s * 9, 4) + 0.012 * vnoise(p * 17);
    case PEPPER: return 0.030 * fbm(p * 0.8 + s * 9, 3) + 0.0016 * vnoise(p * 24);
    case TOMATO: return 0.010 * fbm(p * 1.1 + s * 5, 3) + 0.0010 * vnoise(p * 30);
    case CARROT: { float g = atan2(p.z, p.y); float line = vnoise(float3(p.x * 8.0, g * 1.4 + s * 9, s * 30)); return 0.020 * fbm(p * float3(1.5, 5, 5) + s * 7, 4) - 0.020 * smoothstep(0.74, 0.92, line); }
    case STEM: return 0.02 * vnoise(p * float3(8, 8, 1.5));
    case PINE: { float a = atan2(p.y, p.x); return 0.05 * vnoise(float3(a * 16, length(p.xy) * 1.3, p.z * 2)) + 0.012 * vnoise(p * 14); }
    case ORANGE: {
      if (tint.y > 0.5 && p.z > -0.07 && length(p.xy) < tint.x * 0.86) { float3 v = vesicles(p.xy, s); return 0.050 * sqrt(saturate(v.y - v.x)); }
      float3 w = worley(p * 4.6 + s * 3), v = worley(p * 8.0 + s); return -0.030 * smoothstep(0.42, 0.05, w.x) - 0.012 * smoothstep(0.4, 0.1, v.x) + 0.05 * fbm(p * 0.9 + s, 3); }
    case PEACH: return 0.022 * vnoise(p * float3(3, 9, 9) + s * 4) + 0.012 * fbm(p * 5, 3);
    case PEAR: return 0.020 * fbm(p * 4 + s, 4) + 0.004 * vnoise(p * 22);
    case RAISIN: return 0.05 * abs(vnoise(p * float3(4, 9, 9) + s * 7) - 0.5) + 0.015 * vnoise(p * 16);
    case PASTA: return 0.004 * fbm(p * 12, 2) + 0.004 * vnoise(p * 21);
    case SAUCE: return 0.045 * fbm(p * 1.4 + s, 4) + 0.006 * vnoise(p * 9);
    case CHILI: return 0.12 * fbm(p * 2.8 + s, 5) + 0.02 * vnoise(p * 14);
    case SYRUP: return 0.02 * vnoise(p * 1.1);
    case OLIVE: return 0.010 * fbm(p * 3 + s * 9, 3);
    case CUBE: return 0.02 * fbm(p * 5, 3);
    case CARTON: return 0.004 * vnoise(p * float3(1, 9, 9)) + 0.02 * fbm(p * 0.7 + s * 9, 2);
    case WRAP: return 0.05 * abs(vnoise(float3(p.x * 0.35 + p.y * 0.9, p.y * 2.2 - p.x * 0.8, s * 9)) - 0.5) + 0.03 * vnoise(p * float3(0.5, 0.8, 1) + s);
    default: return 0.0;
  }
}

Mat material(uint m, float3 p, float3 n, float s, float4 tint) {
  Mat r; r.color = tint.rgb; r.rough = 0.4; r.f0 = 0.04; r.metal = float3(0); r.isMetal = false; r.mfp = 0;
  switch (m) {
    case STEEL: {
      float scr = vnoise(float3(p.x * 0.9, p.y * 60, 2)); float smudge = fbm(float3(p.xy * 0.22, 4), 3);
      r.isMetal = true; r.metal = float3(0.80, 0.805, 0.805) * (0.93 + 0.07 * scr); r.rough = 0.23 + 0.10 * smudge; break; }
    case CANMETAL: r.isMetal = true; r.metal = float3(0.82, 0.80, 0.76); r.rough = 0.27; break;
    case TABLE: r.color = float3(0.018, 0.045, 0.070); r.rough = 0.6; break;
    case FRANK: {
      float f = fbm(p * float3(0.8, 2, 2) + s * 9, 4), g = fbm(p * float3(2, 6, 6) + s * 3, 3);
      float3 c = mix(float3(0.36, 0.070, 0.028), float3(0.56, 0.155, 0.058), f * 0.8 + g * 0.3);
      // seared where the grill bars were, on the bias, and browned a little all over
      float bar = sin((p.x + 0.45 * p.y) * 3.05 + s * 6 + 0.5 * vnoise(p * 1.1)) * 0.5 + 0.5; float sear = smoothstep(0.80, 0.97, bar + 0.16 * (g - 0.5)) * smoothstep(0.25, 0.75, n.z);
      c = mix(c, float3(0.20, 0.045, 0.018), smoothstep(0.50, 0.75, fbm(p * float3(0.6, 1.4, 1.4) + s * 21, 4)) * 0.75);
      c = mix(c, float3(0.040, 0.013, 0.008), sear * 0.92); r.color = c; r.rough = 0.23 + 0.16 * g + 0.2 * sear; r.f0 = 0.045; r.mfp = 0.05; break; }
    case BACON: {
      float v = p.y + 0.30 * sin(p.x * 0.42 + s * 9) + 0.35 * (fbm(float3(p.x * 0.55, p.y * 0.8, s * 5), 3) - 0.45);
      float st = 0.62 * vnoise(float3(p.x * 0.16, v * 1.55, s * 23)) + 0.38 * vnoise(float3(p.x * 0.34, v * 3.6, s * 41)); float fat = smoothstep(0.51, 0.59, st);
      float g = fbm(p * float3(1.4, 6, 6) + s * 9, 4), e = smoothstep(1.0, 1.5, abs(p.y) + 0.25 * (g - 0.4));
      float3 lean = mix(float3(0.40, 0.060, 0.030), float3(0.20, 0.026, 0.014), g * 1.1), rind = mix(float3(0.78, 0.44, 0.20), float3(0.52, 0.20, 0.060), smoothstep(0.3, 0.7, g));
      float3 c = mix(lean, rind, fat); c = mix(c, c * float3(0.62, 0.45, 0.36), e * 0.75); r.color = c; r.rough = 0.24 + 0.22 * g; r.f0 = 0.05; r.mfp = mix(0.03, 0.09, fat); break; }
    case PEPPER: {
      float f = fbm(p * 0.55 + s * 9, 3); float3 c = mix(float3(0.035, 0.150, 0.012), float3(0.085, 0.260, 0.022), f); c = mix(c, float3(0.030, 0.110, 0.012), smoothstep(1.9, 3.0, p.z) * 0.5);
      r.color = c; r.rough = 0.19 + 0.10 * f; r.f0 = 0.045; r.mfp = 0.07; break; }
    case TOMATO: {
      float f = fbm(p * 0.8 + s * 9, 3); float3 c = mix(float3(0.58, 0.026, 0.012), float3(0.70, 0.060, 0.018), f); float up = smoothstep(1.0, 2.1, p.z) * smoothstep(1.9, 0.3, length(p.xy)); c = mix(c, float3(0.72, 0.20, 0.035), up * 0.65);
      float3 w = worley(p * 5.5 + s); c = mix(c, float3(0.80, 0.24, 0.07), smoothstep(0.13, 0.07, w.x) * 0.35); r.color = c; r.rough = 0.17 + 0.06 * f; r.f0 = 0.045; r.mfp = 0.09; break; }
    case CARROT: {
      float g = atan2(p.z, p.y); float f = fbm(p * float3(0.7, 1.5, 1.5) + s * 9, 4); float3 c = mix(float3(0.74, 0.185, 0.016), float3(0.90, 0.325, 0.040), f);
      float line = vnoise(float3(p.x * 8.0, g * 1.4 + s * 9, s * 30)); c = mix(c, float3(0.50, 0.135, 0.018), smoothstep(0.74, 0.92, line) * 0.6); c = mix(c, float3(0.93, 0.50, 0.14), smoothstep(0.62, 0.8, vnoise(float3(p.x * 5, g * 2, s * 11))) * 0.22);
      c = mix(c, float3(0.40, 0.21, 0.045), smoothstep(-4.4, -5.1, p.x) * 0.45); r.color = c; r.rough = 0.42 + 0.14 * f; r.mfp = 0.06; break; }
    case STEM: { float f = vnoise(p * float3(7, 7, 1.2)); r.color = mix(float3(0.075, 0.19, 0.030), float3(0.23, 0.38, 0.085), f * 0.7 + s * 0.4); r.rough = 0.42; r.mfp = 0.04; break; }
    case PINE: {
      float a = atan2(p.y, p.x), d = length(p.xy); float f = vnoise(float3(a * 13, d * 1.1, s * 4));
      float3 c = mix(float3(0.96, 0.52, 0.035), float3(0.98, 0.67, 0.13), f); c = mix(c, float3(0.90, 0.46, 0.03), smoothstep(2.6, 3.3, d) * 0.6);
      r.color = c; r.rough = 0.17; r.mfp = 0.14; break; }
    case ORANGE: {
      float R = tint.x, l = length(p.xy) / R; float f = fbm(p * 0.7 + s * 9, 3); float3 skin = mix(float3(0.90, 0.285, 0.008), float3(0.95, 0.40, 0.018), f);
      if (tint.y > 0.5 && p.z > -0.07 && l < 0.955) {
        float m = membrane(p.xy, tint.z); float arc = m * 0.5 / 11 * 6.2831853 * l * R; float3 v = vesicles(p.xy, s);
        float3 c = mix(float3(0.90, 0.265, 0.004), float3(0.99, 0.47, 0.035), v.z); c = mix(c * float3(0.92, 0.72, 0.6), c, smoothstep(0.0, 0.22, v.y - v.x));
        float3 pith = float3(0.94, 0.80, 0.55); float wall = smoothstep(0.018, 0.060, arc + 0.03 * (vnoise(p * 6) - 0.5)); c = mix(mix(c, pith, 0.72), c, wall);
        float wob = 0.012 * (vnoise(float3(atan2(p.y, p.x) * 4, s, 2)) - 0.5); c = mix(c, pith, smoothstep(0.845, 0.875, l + wob)); c = mix(c, pith, smoothstep(0.075, 0.045, l)); c = mix(c, skin, smoothstep(0.925, 0.94, l + wob));
        r.color = c; r.rough = mix(0.45, 0.13, wall * smoothstep(0.87, 0.84, l)); r.mfp = 0.13; break; }
      r.color = skin; r.rough = 0.33; r.f0 = 0.045; r.mfp = 0.05; break; }
    case PEACH: { float f = fbm(p * 1.4 + s * 6, 3); r.color = tint.w > 0.5 && tint.y < 0.95 ? tint.rgb * (0.88 + 0.24 * f) : mix(mix(float3(0.93, 0.29, 0.016), float3(0.97, 0.44, 0.050), f + s * 0.2), float3(0.72, 0.10, 0.028), smoothstep(-0.25, -0.75, p.y + 0.3 * f) * 0.75); r.rough = 0.12; r.mfp = 0.15; break; }
    case PEAR: { float f = fbm(p * 1.2 + s * 6, 4); float3 c = mix(float3(0.93, 0.66, 0.27), float3(0.97, 0.78, 0.42), f); r.color = mix(c, float3(0.80, 0.50, 0.16), smoothstep(0.62, 0.8, fbm(p * 2.6 + s * 11, 4)) * 0.35); r.rough = 0.13; r.mfp = 0.10; break; }
    case PASTA: {
      float f = fbm(p * 1.3 + s * 6, 3); float3 c = mix(float3(0.52, 0.285, 0.110), float3(0.70, 0.440, 0.205), f * 0.7 + s * 0.35); float3 w = worley(p * float3(4.2, 6.5, 6.5) + s * 9);
      c = mix(c, float3(0.24, 0.105, 0.036), smoothstep(0.24, 0.12, w.x) * step(0.45, w.z) * 0.8); r.rough = 0.24; r.mfp = 0.07;
      r.color = c; break; }
    case RAISIN: { float f = fbm(p * 2 + s * 9, 4); float3 c = mix(float3(0.030, 0.011, 0.012), float3(0.15, 0.048, 0.034), f * 0.8 + s * 0.35); r.color = mix(c, float3(0.24, 0.17, 0.17), smoothstep(0.5, 0.75, fbm(p * 3.1 + s * 3, 3)) * 0.35); r.rough = 0.40 + 0.25 * f; r.f0 = 0.035; r.mfp = 0.04; break; }
    case SAUCE: { float f = fbm(p * 1.8 + s, 5), g = vnoise(p * 7.5); float3 c = tint.rgb * (0.80 + 0.35 * f); c = mix(c, float3(0.68, 0.11, 0.02), smoothstep(0.70, 0.9, g) * 0.35); r.color = c; r.rough = 0.16 + 0.12 * f; r.mfp = 0.05; break; }
    case CHILI: { float f = fbm(p * 1.9 + s, 5), g = fbm(p * 5 + 4, 3); r.color = mix(tint.rgb * 0.55, mix(tint.rgb * 1.7, float3(0.55, 0.16, 0.025), g * 0.6), smoothstep(0.3, 0.7, f)); r.rough = 0.17 + 0.25 * g; r.mfp = 0.03; break; }
    case SYRUP: r.color = tint.rgb; r.rough = 0.10; break;
    case OLIVE: { float f = fbm(p * 2 + s * 9, 3); r.color = mix(float3(0.022, 0.015, 0.016), float3(0.085, 0.045, 0.038), f * 0.8 + s * 0.3); r.rough = 0.16 + 0.14 * f; r.mfp = 0.03; break; }
    case CUBE: { r.color = tint.rgb * (0.88 + 0.25 * vnoise(p * 3 + s * 5)); r.rough = 0.13; r.mfp = 0.10; break; }
    case CARTON: { float f = vnoise(p * float3(0.5, 6, 6)); r.color = tint.rgb * (0.94 + 0.08 * f); r.rough = 0.75; break; }
    case RACK: r.color = tint.rgb; r.rough = 0.35; break;
    case WALL: r.color = tint.rgb * (0.97 + 0.05 * fbm(p * 0.2, 3)); r.rough = 0.35; break;
    // cartons under stretch film: milky where it folds, shiny all over
    case WRAP: { float f = abs(vnoise(float3(p.x * 0.35 + p.y * 0.9, p.y * 2.2 - p.x * 0.8, s * 9)) - 0.5) * 2; r.color = mix(tint.rgb, float3(0.72, 0.78, 0.83), 0.25 + 0.14 * smoothstep(0.25, 0.02, f)); r.rough = 0.20; r.f0 = 0.06; break; }
    // insulated wall panels, seamed, frosted here and there
    case PANEL: { float g = fbm(p * float3(0.10, 0.16, 1), 4); float x = abs(fract(p.x / 11.4 + 0.5) - 0.5) * 11.4; r.color = tint.rgb * mix(1.0, 0.45, smoothstep(0.16, 0.05, x)); r.color = mix(r.color, float3(0.88, 0.92, 0.95), smoothstep(0.45, 0.7, g) * 0.6); r.rough = 0.35; break; }
    // the name plate: brushed steel, its letters filled with dark enamel
    case PLATE: { float e = smoothstep(0.485, 0.465, p.z); r.isMetal = e < 0.5; r.metal = float3(0.84, 0.85, 0.855) * (0.92 + 0.08 * vnoise(float3(p.x * 0.9, p.y * 60, 2))); r.color = float3(0.006, 0.016, 0.026); r.rough = e < 0.5 ? 0.27 : 0.7; r.f0 = 0.02; break; }
    case SCAN: r.mfp = 0.03; break;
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
                  texture2d_array<float> colorMap [[texture(0)]], texture2d_array<float> normalMap [[texture(1)]], texture2d_array<float> roughMap [[texture(2)]]) {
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
      // bump, in object space
      float e = m == STEEL ? 0.006 : 0.012; float b0 = bumpH(m, po, in.seed, in.tint);
      float3 g = float3(bumpH(m, po + float3(e,0,0), in.seed, in.tint), bumpH(m, po + float3(0,e,0), in.seed, in.tint), bumpH(m, po + float3(0,0,e), in.seed, in.tint)) - b0; g /= e;
      float3 nb = normalize(no - (g - no * dot(g, no)));
      if (m == SCAN || m == LABEL) {
        float2 u0 = float2(uvs[in.vertexStart + i0]), u1 = float2(uvs[in.vertexStart + i1]), u2 = float2(uvs[in.vertexStart + i2]); float2 uv = u0 * w0 + u1 * bc.x + u2 * bc.y; uint layer = uint(in.tint.x);
        mt.color = colorMap.sample(smp, uv, layer).rgb;
        if (m == SCAN) {
          mt.rough = clamp(layer == 1 ? roughMap.sample(smp, uv, layer).g : roughMap.sample(smp, uv, layer).r, 0.12, 0.9);
          float3 e1 = float3(v1.p) - float3(v0.p), e2 = float3(v2.p) - float3(v0.p); float2 d1 = u1 - u0, d2 = u2 - u0; float det = d1.x * d2.y - d2.x * d1.y;
          if (abs(det) > 1e-12) { float3 T = (e1 * d2.y - e2 * d1.y) / det; T = normalize(T - no * dot(T, no)); float3 B = (e2 * d1.x - e1 * d2.x) / det; B = normalize(B - no * dot(B, no)); float3 q = normalMap.sample(smp, uv, layer).xyz * 2 - 1; nb = normalize(T * q.x - B * q.y + no * max(q.z, 0.2)); }
        }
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
