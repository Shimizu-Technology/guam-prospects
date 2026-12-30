/**
 * The shop's awning as real cloth: a mesh in front of a camera across the street, lit from the upper
 * left. It rests rolled most of the way up. Let it down and it drops over the window under its own
 * weight; let it up and it springs back. The cloth behind the bar sags when the bar moves, and each
 * scallop swings from the bar and pulls on its neighbours. Nothing is drawn once it has settled.
 */
const VERTEX = `#version 300 es
precision highp float;
in vec2 at; // stripes from the middle, then 0 to 1 down the canopy and 1 to 2 down the valance
uniform vec2 size;
uniform float stripe, pinch, eye, drop, out_, sag, val;
uniform float swing[48];
out vec2 uv; out vec3 normal;
const float FAR = 12.;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float swung(float u) {
  float i = clamp(u + 24., 0., 46.99), k = floor(i), f = i - k;
  f = f * f * (3. - 2. * f);
  return mix(swing[int(k)], swing[int(k) + 1], f);
}
vec3 place(vec2 q) {
  float reach = FAR * (1. - pinch) * out_, fall = drop * out_;
  if (q.y <= 1.) {
    float arms = .5 - .5 * cos(3.14159 * q.x), belly = sin(3.14159 * q.y);
    return vec3(q.x, -fall * q.y - (.05 + .16 * sag) * belly * arms * out_ - .05 * sag * belly, reach * q.y);
  }
  float v = q.y - 1., id = floor(q.x), angle = swung(q.x) + .05 * sin(q.x * 2.1 + 1.) * v;
  float fold = .05 * v * sin(q.x * 6.2831 + hash(id) * 6.) + .035 * v * v * sin(q.x * 13. + hash(id + 3.) * 6.);
  return vec3(q.x + .2 * v * v * angle * sin(q.x * 1.7 + 1.), -fall - val * v * cos(angle), reach + val * v * sin(angle) + fold);
}
void main() {
  vec3 p = place(at);
  float h = .02, s = at.y < .5 || (at.y > 1. && at.y < 1.5) ? 1. : -1.;
  normal = cross((place(at + vec2(0., h * s)) - p) * s, place(at + vec2(h, 0.)) - place(at - vec2(h, 0.)));
  float focus = stripe * FAR * pinch, away = FAR - p.z;
  vec2 px = vec2(size.x / 2. + focus * p.x / away, focus * (eye - p.y) / away - focus * eye / FAR);
  uv = at;
  gl_Position = vec4(px.x / size.x * 2. - 1., 1. - px.y / size.y * 2., 0., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; in vec3 normal;
uniform float out_, drop;
out vec4 color;
float hash(vec2 n) { return fract(sin(dot(n, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 x) {
  vec2 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float rumple(vec2 q) { return noise(vec2(q.x * 3., q.y * 2.5)) + .5 * noise(vec2(q.x * 9. + q.y * 4., q.y * 5.)); }
void main() {
  float c = fract(uv.x), px = fwidth(uv.x), alpha = 1.;
  float length_ = drop * out_ / 1.4;
  bool green = mod(floor(uv.x), 2.) < 1.;
  vec3 n = normalize(normalize(normal) + vec3((rumple(uv) - rumple(uv + vec2(.08, 0.))) * .55, 0., 0.));
  vec3 cloth = green ? vec3(.055, .36, .255) : vec3(.985, .955, .86), lit;
  if (uv.y <= 1.) {
    float sun = max(dot(n, normalize(vec3(-.42, .78, .62))), 0.);
    lit = cloth * (.5 + .62 * sun) + (green ? vec3(.05, .13, .09) : vec3(.04, .035, 0.)) * sun * sun;
    lit *= mix(.5, 1., smoothstep(0., .34, uv.y * length_ + .02)); // the sign's shade
    float bar = (1. - uv.y) * max(length_, .06);
    lit = lit * (1. - .22 * smoothstep(.13, .05, bar) * smoothstep(.01, .05, bar)) + .09 * smoothstep(.05, .01, bar);
  } else {
    float v = uv.y - 1., half_ = (c - .5) * 2.;
    float edge = .7 + .3 * sqrt(max(0., 1. - pow(abs(half_), 2.6))), soft = fwidth(v - edge);
    alpha = 1. - smoothstep(edge - soft, edge, v);
    if (alpha <= 0.) discard;
    float sky = .7 + .38 * max(dot(n, normalize(vec3(-.35, .35, .9))), 0.);
    lit = cloth * sky * mix(.6, 1., smoothstep(0., .15, v)) * (1. - .1 * smoothstep(.4, 0., min(c, 1. - c) * 2.));
    vec3 piping = green ? vec3(.98, .95, .86) : vec3(.06, .38, .27);
    lit = mix(lit, piping * sky, 1. - smoothstep(.05, .05 + soft, edge - v));
  }
  lit *= 1. - .3 * (1. - smoothstep(0., max(px * 1.2, .012), min(c, 1. - c)));
  color = vec4(lit * alpha, alpha);
}`;

/** Sizes in CSS pixels. The canopy's height is the one it has when it's all the way down. */
export interface Cut {
  width: number;
  height: number;
  /** One stripe, along the front bar. */
  stripe: number;
  canopy: number;
  /** How far the scallops hang, in stripes. */
  valance: number;
  /** How far down the bar rests. */
  rest: number;
}

/** The front bar on screen: how far down it is, and the size of one stripe there. */
export interface Bar {
  out: number;
  y: number;
  stripe: number;
}

const PINCH = 0.76;
const FAR = 12;
const EYE = -1.6;
const SCALLOPS = 48;

const dropOf = ({ canopy, stripe }: Cut) => canopy / stripe - EYE * (1 - PINCH);

/** The same sum the shader does, for whatever hangs from the bar. */
export function barAt(cut: Cut, out: number): Bar {
  const focus = cut.stripe * FAR * PINCH;
  const away = FAR - FAR * (1 - PINCH) * out;
  return { out, y: (focus * (EYE + dropOf(cut) * out)) / away - (focus * EYE) / FAR, stripe: focus / away };
}

/** How far out the bar is when it's this many pixels down: `barAt`, the other way round. */
export function outAt(cut: Cut, y: number): number {
  const focus = cut.stripe * FAR * PINCH;
  return (y * FAR) / (focus * dropOf(cut) + (y + (focus * EYE) / FAR) * FAR * (1 - PINCH));
}

/** The bar at 0, where it rests, to 1, all the way down. */
export function barDown(cut: Cut, down: number): Bar {
  const rest = outAt(cut, cut.rest);
  return barAt(cut, rest + (1 - rest) * down);
}

export interface Cloth {
  /** Sizes it and draws it where it is. */
  fit: (cut: Cut) => void;
  /** Puts it at 0, where it rests, or 1, all the way down. */
  rest: (down: number) => void;
  /** Lets go: the bar finds its own way to 0 or 1. */
  send: (down: number) => void;
  /** Under a finger. */
  hold: (down: number) => void;
  end: () => void;
}

/** Null where there's no WebGL 2. */
export function hangCloth(canvas: HTMLCanvasElement, first: Cut, onMove: (bar: Bar, down: number) => void): Cloth | null {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  // Ten columns to a stripe. The bar has two rows of points in the same place: the canopy ends on one and the valance starts on the other.
  const across = 280;
  const rows = [...Array.from({ length: 17 }, (_, i) => i / 16), ...Array.from({ length: 13 }, (_, i) => 1.0001 + (i / 12) * 0.9999)];
  const points = new Float32Array(rows.flatMap((v) => Array.from({ length: across + 1 }, (_, i) => [i / 10 - 14, v]).flat()));
  const faces: number[] = [];
  rows.slice(1).forEach((_, row) => {
    if (row === 16) return;
    for (let i = 0; i < across; i++) {
      const a = row * (across + 1) + i;
      const b = a + across + 1;
      faces.push(a, b, a + 1, a + 1, b, b + 1);
    }
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "at");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const spot = Object.fromEntries(["size", "stripe", "pinch", "eye", "drop", "out_", "sag", "val", "swing"].map((name) => [name, gl.getUniformLocation(program, name)]));

  let cut = first;
  /** 0 at rest, 1 all the way down. */
  let down = 0;
  let speed = 0;
  let sag = 0;
  let sagging = 0;
  let to = 0;
  let held = false;
  let frame = 0;
  let last = 0;
  const swing = new Float32Array(SCALLOPS);
  const swinging = new Float32Array(SCALLOPS);

  function draw() {
    if (!gl) return;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const bar = barDown(cut, down);
    gl.uniform2f(spot.size!, cut.width, cut.height);
    for (const [name, value] of [["stripe", cut.stripe], ["pinch", PINCH], ["eye", EYE], ["drop", dropOf(cut)], ["out_", bar.out], ["sag", sag], ["val", cut.valance]] as const) gl.uniform1f(spot[name]!, value);
    gl.uniform1fv(spot.swing!, swing);
    gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
    onMove(bar, down);
  }

  /** One small step of the springs, in seconds. */
  function step(dt: number) {
    const before = speed;
    if (held) {
      // The bar is in their hand. Its speed is still felt by the cloth.
      const next = down + (to - down) * Math.min(1, dt * 60);
      speed += ((next - down) / dt - speed) * Math.min(1, dt * 30);
      down = next;
    } else if (to) {
      // It drops, and lands with one small bounce.
      speed += 24 * dt;
      down += speed * dt;
      if (down > 1) {
        down = 1;
        speed = speed > 1 ? speed * -0.16 : 0;
      }
    } else {
      // Up at one pace, a little past where it rests, and back.
      speed = Math.max(speed + (-down * 46 - speed * 8) * dt, -2.5);
      down += speed * dt;
    }
    const push = Math.max(-40, Math.min(40, (speed - before) / dt));
    sagging += (-sag * 60 - sagging * 7 + push * 0.35) * dt;
    sag += sagging * dt;
    for (let i = 0; i < SCALLOPS; i++) {
      const left = swing[Math.max(0, i - 1)]!;
      const right = swing[Math.min(SCALLOPS - 1, i + 1)]!;
      const own = swing[i]!;
      swinging[i]! += (-own * 46 - swinging[i]! * 3.4 + (left + right - 2 * own) * 30 - push * 1.35 * (1 + 0.55 * Math.sin(i * 1.9)) - speed * 3.4) * dt;
    }
    for (let i = 0; i < SCALLOPS; i++) swing[i] = Math.max(-1.1, Math.min(1.1, swing[i]! + swinging[i]! * dt));
  }

  const quiet = () => !held && Math.abs(to - down) < 0.001 && Math.abs(speed) < 0.01 && Math.abs(sagging) < 0.02 && swinging.every((v) => Math.abs(v) < 0.02) && swing.every((v) => Math.abs(v) < 0.004);

  function tick(now: number) {
    const dt = Math.min(0.04, last ? (now - last) / 1000 : 0.016);
    last = now;
    for (let i = 0; i < 4; i++) step(dt / 4);
    if (quiet()) return set(to);
    frame = requestAnimationFrame(tick);
    draw();
  }
  function run() {
    if (frame) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  }
  function set(where: number) {
    cancelAnimationFrame(frame);
    frame = 0;
    to = down = where;
    speed = sag = sagging = 0;
    held = false;
    swing.fill(0);
    swinging.fill(0);
    draw();
  }

  return {
    fit(next) {
      cut = next;
      const dots = Math.min(3, window.devicePixelRatio || 1);
      const [w, h] = [Math.round(cut.width * dots), Math.round(cut.height * dots)];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      draw();
    },
    rest: set,
    send(where) {
      held = false;
      to = where;
      run();
    },
    hold(where) {
      held = true;
      to = where;
      run();
    },
    end() {
      cancelAnimationFrame(frame);
    },
  };
}
