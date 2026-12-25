/**
 * The bread, drawn from scratch: every crust, crumb and shadow below is computed, no photo or
 * texture file is involved. One loaf height is one unit. x runs along the loaf, y is up, +z faces us.
 */

/** Kinds of surface, shared with the vertex data. */
export const KIND = { crumb: 0, crust: 1, wood: 2, grain: 3, ground: 4, bun: 5, seed: 6, focaccia: 7, /** and the five after it, one per side */ cube: 10 } as const;

export const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in float aKind;
layout(location=3) in vec3 iPos;
layout(location=4) in vec4 iQuat;
layout(location=5) in vec3 iScale;
layout(location=6) in vec4 iHome;   // where this piece sat in the uncut loaf, and a seed
layout(location=7) in vec4 iLook;   // toast, own shadow, cube (1, plus the crusted side), wheat, long or heap
uniform mat4 uViewProj;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vHome;
out vec3 vLocalN;
out vec3 vCell;
flat out float vKind;
flat out float vSeed;
flat out vec4 vLook;
flat out float vAxis;

vec3 turn(vec4 q, vec3 v){ return v + 2.0*cross(q.xyz, cross(q.xyz, v) + q.w*v); }

void main(){
  vec3 p = aPos * iScale;
  vec3 n = normalize(aNormal / iScale);
  float kind = aKind;
  vec3 an = abs(aNormal);
  vAxis = an.x > 0.5 ? 0.0 : an.y > 0.5 ? 1.0 : 2.0;
  if (kind == 5.0) {
    // No two buns rise the same way.
    float s = iHome.w*40.0, k = smoothstep(0.17, 0.40, aPos.y)*(iLook.w > 0.5 ? 0.45 : 1.0);
    vec2 a = vec2(5.3*p.x/iScale.x + s, 4.6*p.z/iScale.z + s*1.7), b = vec2(2.6*aPos.z + s*2.3, 3.1*aPos.x - s);
    float h = 0.010*sin(a.x)*cos(a.y) + 0.008*sin(b.x + b.y);
    vec2 g = vec2(0.010*5.3*cos(a.x)*cos(a.y) + 0.008*3.1*cos(b.x + b.y), -0.010*4.6*sin(a.x)*sin(a.y) + 0.008*2.6*cos(b.x + b.y));
    p.y += h*k*iScale.y;
    if (iLook.w < 0.5) p.xz *= 1.0 + 0.012*sin(atan(aPos.z, aPos.x + 1e-4)*2.0 + s);
    n = normalize(n - vec3(g.x, 0.0, g.y)*k*0.9);
  }
  if (kind > 9.5) {
    // Croutons: cut by hand, so out of true, and torn a little.
    float face = kind - 10.0, s = iHome.w*50.0;
    vAxis = floor(face*0.5);
    kind = face == iLook.z - 2.0 ? 1.0 : 0.0;
    p.x *= 1.0 - 0.11*(0.5 + 0.5*sin(s))*(0.5 + aPos.y);
    p.z *= 1.0 - 0.13*(0.5 + 0.5*cos(s*1.7))*(0.5 - aPos.x);
    p -= n*iScale*0.045*(0.5 + 0.5*sin(aPos.x*9.0 + s)*sin(aPos.y*8.0 + s*2.0)*sin(aPos.z*9.0 - s));
  }
  vec3 home = iHome.xyz + p;
  if (iLook.z > 0.5) {
    // A cube from the outside of the loaf keeps its crust, and the loaf's rounded corners.
    vec2 q = vec2(home.z, home.y - 0.5);
    if (abs(n.x) < 0.5) {
      bool outer = (abs(n.z) > 0.5 && abs(q.x) > 0.49 && sign(q.x) == sign(n.z)) || (abs(n.y) > 0.5 && abs(q.y) > 0.49 && sign(q.y) == sign(n.y));
      kind = outer ? 1.0 : 0.0;
    }
    vec2 c = abs(q) - vec2(0.39);
    if (c.x > 0.0 && c.y > 0.0) {
      vec2 r = normalize(c) * min(length(c), 0.108);
      vec2 nq = sign(q) * (vec2(0.39) + r);
      p.zy += nq - q;
      if (kind == 1.0) n = normalize(vec3(0.0, sign(q.y)*r.y, sign(q.x)*r.x));
      home = iHome.xyz + p;
    }
  }
  if (kind == 7.0) {
    // A tray-baked sheet: soft at its outside edges, square where it's been cut.
    vec2 e = vec2(1.2, 0.8) - abs(home.xz);
    float fall = smoothstep(0.0, 0.17, min(e.x, e.y));
    if (p.y > 0.0) p.y *= 0.52 + 0.48*sqrt(fall);
    p.xz += sign(home.xz)*(1.0 - smoothstep(0.0, 0.17, e.yx))*-0.03*step(e, vec2(0.17));
  }
  vec3 w = turn(iQuat, p) + iPos;
  vWorld = w;
  vNormal = turn(iQuat, n);
  vLocalN = n;
  vCell = aPos;
  vHome = home;
  vKind = kind;
  vSeed = iHome.w;
  vLook = iLook;
  gl_Position = uViewProj * vec4(w, 1.0);
}`;

export const FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vHome;
in vec3 vLocalN;
in vec3 vCell;
flat in float vKind;
flat in float vSeed;
flat in vec4 vLook;
flat in float vAxis;
uniform vec3 uEye;
uniform sampler2D uOcc;
uniform int uOccCount;
uniform vec3 uLight;
out vec4 outColor;

float hash1(vec2 p){ vec3 q = fract(vec3(p.xyx)*0.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash2(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973)); q += dot(q, q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash1(i), hash1(i+vec2(1,0)), f.x), mix(hash1(i+vec2(0,1)), hash1(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<4;i++){ s += a*noise(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 7.3; a *= 0.5; } return s; }

// One layer of air pockets: deep in the middle, with a soft lip.
float pores(vec2 p, float fill, float lo, float hi){
  vec2 i = floor(p), f = fract(p);
  float d = 0.0;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g = vec2(x,y);
    vec2 h = hash2(i+g+vSeed*17.0);
    if (h.x*0.7+h.y*0.3 > fill) continue;
    vec2 o = g + 0.2 + 0.6*hash2(i+g+vSeed*17.0+91.7) - f;
    float a = h.y*3.1416;
    o = mat2(cos(a),-sin(a),sin(a),cos(a))*o;
    o.x *= mix(1.0, 1.9, h.x);
    float r = mix(lo, hi, h.y*h.y);
    d = max(d, smoothstep(r, r*0.35, length(o))*mix(0.55,1.0,h.x));
  }
  return d;
}

float crumbHeight(vec2 p, float px){
  vec2 q = p + 0.05*vec2(noise(p*4.0+vSeed), noise(p*4.0+31.0+vSeed));
  float fine = 1.0 - smoothstep(0.006, 0.02, px);
  float mid = 1.0 - smoothstep(0.012, 0.045, px);
  float h = 0.35*fbm(q*34.0+vSeed);
  float loose = smoothstep(0.30, 0.72, fbm(p*2.6+vSeed*5.0));
  h -= mid*1.0*pores(q*12.0, 0.16+0.22*loose, 0.18, 0.46);
  h -= mid*0.72*pores(q*24.0+4.0, 0.46+0.14*loose, 0.18, 0.46);
  h -= fine*0.55*pores(q*47.0+9.0, 0.70, 0.22, 0.5);
  return h;
}

// Crust close up. x: the broad swell of the skin, y: its grain.
vec2 crustRelief(vec2 p){ return vec2(noise(p*4.0+3.0)*0.7 + noise(p*9.0)*0.3, fbm(p*27.0)); }
float crustCrease(vec2 p){
  vec2 q = p*vec2(3.4, 4.2) + 0.55*vec2(noise(p*7.0), noise(p*7.0+40.0));
  float a = abs(noise(q) - 0.5), b = abs(noise(q*1.9+17.0) - 0.5);
  float where = smoothstep(0.36, 0.60, fbm(p*1.7+60.0));
  return max(smoothstep(0.05, 0.0, a), 0.6*smoothstep(0.05, 0.0, b))*where*smoothstep(0.35, 0.65, noise(p*6.0+80.0));
}

float roundBox(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return min(max(q.x,q.y),0.0)+length(max(q,0.0))-r; }

vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }

// Light and shade from every other piece on the board. x: sun, y: sky.
vec2 occlude(vec3 p, vec3 n){
  float sun = 1.0, sky = 1.0;
  vec3 a = p + n*0.09;
  for(int i=0;i<uOccCount;i++){
    vec4 A = texelFetch(uOcc, ivec2(0,i), 0);
    vec4 B = texelFetch(uOcc, ivec2(1,i), 0);
    if (abs(float(i)-vLook.y) < 0.5) continue;
    vec3 q = p - A.xyz, qa = a - A.xyz, l = uLight;
    q.xy = vec2(A.w*q.x + B.w*q.y, -B.w*q.x + A.w*q.y);
    qa.xy = vec2(A.w*qa.x + B.w*qa.y, -B.w*qa.x + A.w*qa.y);
    l.xy = vec2(A.w*l.x + B.w*l.y, -B.w*l.x + A.w*l.y);
    vec4 T = texelFetch(uOcc, ivec2(2,i), 0);
    if (T.x > 1.5 && vKind > 2.5 && vKind < 3.5) continue;
    if (T.x > 0.5) {
      // Round pieces, squashed to a unit ball.
      q /= B.xyz; qa /= B.xyz; vec3 ls = normalize(l / B.xyz);
      float b = dot(q, ls);
      float m = length(q - ls*min(b, 0.0));
      if (b < 0.0) sun *= mix(1.0, smoothstep(0.62, 1.22, m), smoothstep(0.0, 0.35, -b));
      float d = length(qa) - 1.0;
      sky *= clamp(0.35 + 0.9*d*0.9, 0.0, 1.0) * 0.9 + 0.1;
      continue;
    }
    vec3 m = 1.0/(l + vec3(1e-4)), k = abs(m)*B.xyz, c = -m*q;
    float tn = max(max(c.x-k.x, c.y-k.y), c.z-k.z);
    float tf = min(min(c.x+k.x, c.y+k.y), c.z+k.z);
    float t0 = max(tn, 0.0);
    sun *= 1.0 - clamp((tf - t0)/(0.035 + 0.42*t0), 0.0, 1.0)*step(0.004, tf);
    vec3 e = abs(qa) - B.xyz;
    float d = length(max(e, 0.0)) + min(max(e.x, max(e.y, e.z)), 0.0);
    sky *= vKind > 1.5 && vKind < 2.5 ? mix(0.50, 1.0, smoothstep(-0.02, 0.20, d)) : clamp(0.30 + 0.7*d/0.09, 0.0, 1.0)*0.62 + 0.38;
  }
  return vec2(sun, sky);
}

void main(){
  vec3 N = normalize(vNormal);
  float wheat = vKind < 1.5 ? vLook.w : 0.0;
  bool cube = vLook.z > 0.5;
  vec3 V = normalize(uEye - vWorld);
  vec3 base; float gloss = 0.0; float wrap = 0.15; float cavity = 1.0;
  int kind = int(vKind + 0.5);

  if (kind == 4) {
    // Paper under the board: shadow only.
    vec2 q = vec2(vWorld.x, vWorld.z);
    float s = smoothstep(0.62, 0.0, vWorld.z-1.25)*0.42;
    outColor = vec4(0.22,0.10,0.03,1.0)*s*smoothstep(-0.2,0.15,vWorld.z-1.0);
    return;
  }

  bool cutSide = kind == 7 && abs(vLocalN.y) < 0.5 && (abs(vLocalN.x) > 0.5 ? abs(vHome.x) < 1.17 : abs(vHome.z) < 0.77);
  if (kind == 0 || cutSide) {
    vec2 p = vAxis < 0.5 ? vec2(vHome.z, vHome.y) : vAxis < 1.5 ? vec2(vHome.x, vHome.z+3.0) : vec2(vHome.x+7.0, vHome.y);
    float px = length(fwidth(p));
    float h = crumbHeight(p, px);
    float e = 0.0035;
    float hx = crumbHeight(p+vec2(e,0), px), hy = crumbHeight(p+vec2(0,e), px);
    vec2 g = vec2(hx-h, hy-h)/e*0.017;
    vec3 T1 = abs(N.y) < 0.9 ? normalize(cross(vec3(0,1,0), N)) : vec3(1,0,0);
    vec3 T2 = cross(N, T1);
    float flip = vLocalN.x < -0.5 ? 1.0 : -1.0;
    N = normalize(N - (T1*g.x*flip + T2*g.y));
    cavity = 1.0 - (cube ? 0.40 : 0.62)*clamp(-h, 0.0, 1.0);
    vec3 white = lin(vec3(0.962,0.914,0.842)), deep = lin(vec3(0.86,0.68,0.45));
    white = mix(white, lin(vec3(0.80,0.60,0.40)), wheat);
    deep = mix(deep, lin(vec3(0.52,0.33,0.18)), wheat);
    base = mix(white, deep, clamp(-h*(cube ? 0.42 : 0.62), 0.0, 1.0));
    base *= mix(0.95, 1.03, fbm(p*3.0+vSeed));
    // The baked edge, a little uneven, going from gold to brown at the skin.
    float d = -roundBox(vec2(vHome.z, vHome.y-0.5), vec2(0.5), 0.11);
    d += (noise(vec2(vHome.z,vHome.y)*22.0+vSeed)-0.5)*0.016;
    if (!cube && !cutSide) {
      float gold = smoothstep(0.085, 0.012, d), brown = smoothstep(0.030, 0.006, d);
      base = mix(base, lin(vec3(0.93,0.71,0.40)), gold*0.62);
      base = mix(base, lin(vec3(0.60,0.32,0.12)), brown*0.92);
    }
    if (cutSide) base = mix(base, lin(vec3(0.72,0.44,0.18)), smoothstep(0.055, 0.0, 0.25 - vHome.y)*0.9);
    if (cube) {
      // Dried in the oven: still pale, catching a little color on the high edges.
      vec3 c = abs(vCell);
      float rim = max(max(min(c.x,c.y), min(c.y,c.z)), min(c.x,c.z));
      float t = 0.30*fbm(p*6.0+vSeed*3.0) + 0.34*smoothstep(0.30, 0.47, rim + 0.16*(noise(p*26.0)-0.5)) + 0.62*(hash1(vec2(vSeed*77.0,2.0))-0.30);
      base = mix(base, lin(vec3(0.945,0.83,0.65)), 0.62);
      base = mix(base, lin(vec3(0.88,0.69,0.44)), smoothstep(0.18,0.75,t)*0.85);
    }
    wrap = 0.42;
  } else if (kind == 1) {
    // Crust: baked against the pan on every side, darkest at the corners and across the top.
    float end = smoothstep(0.45, 0.85, abs(vLocalN.x));
    float around = vHome.y + 0.5 - vHome.z;
    vec2 p = vec2(vHome.x, around), pe = vec2(vHome.z*1.1 + 11.0, vHome.y + floor(vHome.x));
    float px = length(fwidth(p));
    float fine = 1.0 - smoothstep(0.01, 0.05, px), mid = 1.0 - smoothstep(0.02, 0.09, px);
    vec2 h0 = crustRelief(p), h1 = crustRelief(pe);
    vec2 h = mix(h0, h1, end);
    float blot = mix(fbm(p*vec2(2.1,3.2)+2.0), fbm(pe*2.6), end);
    float cx = min(abs(abs(vHome.z)-0.5), 1.0), cy = min(abs(vHome.y-1.0), abs(vHome.y));
    float edge = cube ? 0.0 : smoothstep(0.24, 0.02, mix(max(cx, cy), min(cx, cy) + 0.02, end));
    float t = 0.20 + 0.78*(blot-0.34) + 0.30*edge*(0.6+0.8*blot) + 0.20*(h.y-0.5);
    t += 0.34*smoothstep(0.15, 0.95, vLocalN.y) + 0.14*smoothstep(0.40, 0.0, vHome.y);
    // Fine creases, paler where the skin has pulled apart.
    float crease = mix(crustCrease(p), crustCrease(pe), end)*mid*(1.0-0.75*smoothstep(0.2,0.9,vLocalN.y));
    t -= 0.17*crease;
    if (cube) t = 0.66 + 1.3*(fbm(p*7.0) - 0.5) + 0.7*(h.y-0.5);
    vec3 c0 = lin(vec3(0.945,0.775,0.505)), c1 = lin(vec3(0.835,0.575,0.295)), c2 = lin(vec3(0.475,0.245,0.105));
    base = t < 0.5 ? mix(c0, c1, smoothstep(-0.05,0.5,t)) : mix(c1, c2, smoothstep(0.5,1.08,t));
    base = mix(base, base*vec3(0.72,0.60,0.52), wheat);
    base *= (0.93 + 0.14*h.y)*(1.0 - 0.10*crease);
    float e = 0.006;
    vec2 q = end > 0.5 ? pe : p;
    vec2 k = end > 0.5 ? h1 : h0;
    vec2 gx = crustRelief(q+vec2(e,0)) - k, gy = crustRelief(q+vec2(0,e)) - k;
    float crx = 0.0, cry = 0.0;
    if (crease > 0.01) { crx = (crustCrease(q+vec2(e,0)) - crustCrease(q))*0.0016/e; cry = (crustCrease(q+vec2(0,e)) - crustCrease(q))*0.0016/e; }
    vec2 g = (vec2(gx.x, gy.x)*0.016*mid + vec2(gx.y, gy.y)*0.0046*fine)/e - vec2(crx, cry)*mid;
    vec3 T1 = end > 0.5 ? vec3(0,0,1) : vec3(1,0,0), T2 = normalize(cross(N, T1));
    N = normalize(N - T1*g.x - T2*g.y);
    gloss = 0.10;
  } else if (kind == 2) {
    // The board: one plank, heart on the inside and pale at the edge.
    vec2 p = vec2(vWorld.x, vWorld.z + (abs(N.z) > 0.5 ? vWorld.y*0.9 : 0.0));
    float bend = fbm(vec2(p.x*0.32, p.y*1.1))*1.3;
    float ring = p.y*5.2 + bend*4.2;
    float line = pow(0.5+0.5*sin(ring*6.2831), 3.0);
    float fibre = fbm(vec2(p.x*3.0, p.y*90.0));
    float pore = smoothstep(0.70, 0.86, noise(vec2(p.x*9.0, p.y*150.0)));
    base = mix(lin(vec3(0.56,0.385,0.255)), lin(vec3(0.34,0.205,0.125)), clamp(0.55*line + 0.55*(fibre-0.2) + 0.35*(bend-0.6), 0.0, 1.0));
    base *= 1.0 - 0.35*pore;
    base = mix(base, lin(vec3(0.83,0.66,0.45)), smoothstep(1.24, 1.42, p.y + 0.10*fbm(vec2(p.x*1.3,1.0)))*0.65);
    gloss = 0.10;
  } else if (kind == 3) {
    float r = hash1(vec2(vSeed*91.0, 3.0));
    base = mix(lin(vec3(0.95,0.82,0.60)), lin(vec3(0.78,0.52,0.26)), smoothstep(0.45, 1.0, r)*0.8);
    if (vLook.w > 1.5) {
      // One loose crumb, lit by where it lies on the heap.
      base = mix(lin(vec3(0.93,0.79,0.56)), lin(vec3(0.80,0.58,0.32)), smoothstep(0.25, 1.0, r));
      base *= mix(0.62, 1.06, smoothstep(0.25, 0.95, vLook.x))*(0.86 + 0.28*hash1(vec2(vSeed*53.0, 8.0)));
    } else if (vLook.w > 0.5) {
      // The body of the heap, under the loose crumbs.
      vec2 p = vWorld.xz;
      float a = pores(p*17.0, 0.95, 0.24, 0.62), b = pores(p*33.0+3.0, 0.95, 0.24, 0.62);
      base = mix(lin(vec3(0.95,0.81,0.59)), lin(vec3(0.80,0.57,0.32)), fbm(p*21.0));
      base *= 0.56 + 0.40*max(a, b*0.8);
      float e = 0.006;
      float ax = pores((p+vec2(e,0))*17.0, 0.95, 0.24, 0.62), ay = pores((p+vec2(0,e))*17.0, 0.95, 0.24, 0.62);
      N = normalize(N - vec3(ax-a, 0.0, ay-a)/e*0.022);
    } else base *= 0.84 + 0.3*noise(vCell.xy*9.0+vSeed*50.0);
    wrap = 0.4;
  } else if (kind == 5) {
    // Bun: deep gold crown, pale where it touched its neighbour or the pan.
    vec2 p = vHome.xz + vSeed*9.0 + vCell.y*vec2(0.83,-0.61);
    float blot = fbm(p*2.6), grainy = fbm(p*34.0), rise = vCell.y + 0.09*(blot-0.45);
    float t = smoothstep(0.17, 0.45, rise)*0.80 + 0.52*(blot-0.5) + 0.12*(grainy-0.5) + 0.24*smoothstep(0.05, 0.0, vCell.y);
    base = t < 0.45 ? mix(lin(vec3(0.95,0.80,0.55)), lin(vec3(0.84,0.56,0.27)), smoothstep(0.0,0.45,t)) : mix(lin(vec3(0.84,0.56,0.27)), lin(vec3(0.60,0.32,0.13)), smoothstep(0.45,1.05,t));
    // The slicer's line.
    base *= 1.0 - 0.34*smoothstep(0.008, 0.001, abs(vCell.y-0.161));
    base = mix(base, base*vec3(0.74,0.62,0.52), vLook.x);
    float e = 0.004;
    vec2 g = vec2(fbm((p+vec2(e,0))*34.0)-grainy, fbm((p+vec2(0,e))*34.0)-grainy)/e*0.0028;
    N = normalize(N - vec3(g.x, 0.0, g.y));
    gloss = 0.11; wrap = 0.28;
  } else if (kind == 7) {
    // Focaccia: pressed with fingertips, browner on the hills than in the dimples.
    bool top = vLocalN.y > 0.5;
    vec2 at = top ? vHome.xz : vec2(vHome.x + vHome.z, vHome.y*2.2 + 5.0);
    vec2 p = at*3.0 + 0.4*vec2(noise(at*3.0), noise(at.yx*3.0+9.0));
    float e = 0.05, d0 = top ? pores(p, 0.96, 0.34, 0.52) : 0.0;
    vec2 g = top ? vec2(pores(p+vec2(e,0), 0.96, 0.34, 0.52)-d0, pores(p+vec2(0,e), 0.96, 0.34, 0.52)-d0)/e : vec2(0);
    float blot = fbm(at*3.4+4.0), grainy = fbm(at*34.0);
    float t = 0.50 + 0.9*(blot-0.45) + 0.35*(grainy-0.5) + 0.12*d0 - (top ? 0.0 : 0.16);
    base = t < 0.4 ? mix(lin(vec3(0.95,0.79,0.50)), lin(vec3(0.86,0.60,0.30)), smoothstep(0.0,0.4,t)) : mix(lin(vec3(0.86,0.60,0.30)), lin(vec3(0.58,0.31,0.12)), smoothstep(0.4,0.95,t));
    if (top) {
      vec2 f = vec2(fbm((at+vec2(0.004,0))*34.0)-grainy, fbm((at+vec2(0,0.004))*34.0)-grainy)/0.004*0.004;
      N = normalize(N + vec3(g.x - f.x, 0.0, g.y - f.y)*vec3(0.10,0.0,0.10));
      cavity = 1.0 - 0.1*d0;
    }
    gloss = 0.26; wrap = 0.25;
  } else {
    base = mix(lin(vec3(0.98,0.91,0.74)), lin(vec3(0.93,0.78,0.52)), hash1(vec2(vSeed*31.0, 1.0)));
    gloss = 0.2; wrap = 0.3;
  }

  vec2 occ = occlude(vWorld, normalize(vNormal));
  float ndl = (dot(N, uLight) + wrap)/(1.0 + wrap);
  float sun = max(ndl, 0.0)*mix(occ.x, 1.0, kind == 0 ? 0.10 : 0.04);
  float floorBounce = 0.5 - 0.5*N.y;
  float nearBoard = kind == 2 ? 1.0 : mix(0.55, 1.0, smoothstep(0.0, 0.20, vWorld.y));
  vec3 sky = mix(vec3(0.60,0.58,0.60), vec3(0.62,0.43,0.28), floorBounce)*occ.y*nearBoard*cavity;
  // Light that has bounced about between slices comes out warm, not gray.
  sky = mix(sky*vec3(0.80,0.52,0.34), sky, smoothstep(0.40, 0.95, occ.y));
  if (kind == 0) sky *= mix(vec3(1.02,0.80,0.56), vec3(1.0), occ.x);
  vec3 col = base*(sun*vec3(1.04,0.965,0.885)*mix(1.0, cavity, 0.7) + sky*0.62);
  // Light soaking a little way into the crumb.
  if (kind == 0 || kind == 3) col += base*vec3(0.13,0.07,0.03)*(1.0-sun)*occ.y;
  vec3 H = normalize(uLight + V);
  col += gloss*pow(max(dot(N,H),0.0), kind == 5 ? 13.0 : 18.0)*occ.x*vec3(1.0,0.90,0.74)*0.75;
  col += gloss*0.22*pow(1.0-max(dot(N,V),0.0), 4.0)*occ.y;
  col = col/(1.0 + max(max(col.r,col.g),col.b)*0.10)*1.05;
  outColor = vec4(pow(clamp(col,0.0,1.0), vec3(1.0/2.2)), 1.0);
}`;
