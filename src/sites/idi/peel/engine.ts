/**
 * The sticker as a real sheet: a small WebGL mesh that rolls around a cylinder as it is pulled.
 * Everything is in sticker widths, with the sticker's center at 0,0 and y pointing down.
 * It draws only while something moves.
 */

/** The canvas is this many stickers wide, so the curl has room to follow a finger. */
export const ROOM = 1.9;
/** Empty space kept around the art, so a blurred shadow never meets the edge of its own picture. */
const PAD = 1.25;

const VERT = `
attribute vec2 q;
uniform vec2 dir; uniform float start, line, radius, pass;
varying vec2 uv; varying float turned, u; varying vec2 lit;
const float PI = 3.14159265;
void main() {
  /* the strips run along the fold, so its edge is one straight line at any angle */
  vec2 p = dir * q.y + vec2(-dir.y, dir.x) * q.x;
  float t = q.y - start;
  u = line - t;
  float to = t, z = 0.0;
  turned = 0.0;
  if (u > 0.0) {
    turned = u / radius;
    if (turned < PI) { to = line - radius * sin(turned); z = radius * (1.0 - cos(turned)); }
    else {
      float over = u - PI * radius;
      to = line + over * (1.0 - 0.10 * over);
      z = 2.0 * radius + 0.22 * over * over;
      turned = PI - 0.44 * over;
    }
  }
  vec2 at = p + dir * (to - t);
  uv = p / ${PAD} + 0.5; lit = p;
  if (pass < 0.5) at += vec2(0.006, 0.012);
  else if (pass < 2.5 && pass > 1.5) at += vec2(0.30, 0.52) * z + vec2(0.004, 0.008);
  else at *= 1.0 + 0.22 * z;
  gl_Position = vec4(at.x * 2.0 / ${ROOM.toFixed(1)}, -at.y * 2.0 / ${ROOM.toFixed(1)}, 0.0, 1.0);
}`;

/* Passes: 0 contact shadow, 1 the part still stuck, 2 shadow of the lifted part, 3 the curl's face, 4 its paper back. */
const FRAG = `
precision highp float;
uniform sampler2D art, light;
uniform vec2 dir; uniform float pass, hasLight, line, radius;
varying vec2 uv; varying float turned, u; varying vec2 lit;
float hash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
float fibre(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
/* the sticker's outline out of focus: a ring of soft samples, wider the higher the sheet is */
float blur(float level, float wide) {
  float sum = texture2D(art, uv, level).a * 2.0;
  for (int i = 0; i < 8; i++) {
    float t = float(i) * 0.7854 + 0.35;
    sum += texture2D(art, uv + vec2(cos(t), sin(t)) * wide * (i / 2 * 2 == i ? 1.0 : 0.55), level).a;
  }
  return sum * 0.1;
}
/* white vinyl under this surface's light, so darker print keeps its color and picks up the shine */
vec3 lay(vec3 color) {
  vec3 fall = hasLight > 0.5 ? texture2D(light, lit / 1.16 + 0.5).rgb : vec3(0.80 + 0.10 * (-lit.x - lit.y));
  float grey = dot(fall, vec3(0.3333));
  return color * min(mix(vec3(grey), fall, 0.55) * 1.13, vec3(1.0)) + vec3(max(grey - 0.84, 0.0) * 0.45);
}
void main() {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
  if (pass < 1.5 && u > 0.005) discard;
  if (pass > 1.5 && u <= 0.0) discard;
  if (pass < 0.5) { gl_FragColor = vec4(0.05, 0.0, 0.0, 1.0) * blur(2.2, 0.006) * 0.42; return; }
  if (pass > 1.5 && pass < 2.5) {
    /* the near half of the roll hides behind the far half; drawing both would darken twice */
    if (turned < 1.5708) discard;
    float lift = clamp(u * 2.2, 0.0, 1.0);
    gl_FragColor = vec4(0.06, 0.01, 0.0, 1.0) * blur(2.4 + 1.4 * lift, 0.010 + 0.042 * lift) * mix(0.38, 0.27, lift) * smoothstep(1.5708 * radius, 4.6 * radius, u); return;
  }
  vec4 ink = texture2D(art, uv);
  float a = ink.a;
  if (a < 0.004) discard;
  vec3 color = ink.rgb / a;
  vec3 L = normalize(vec3(-0.50, -0.62, 0.72));
  if (pass < 1.5) {
    color = lay(color);
    /* where the sheet starts to lift it catches the light */
    color += 0.10 * smoothstep(0.10, 0.0, -u) * step(0.02, line);
    /* never brighter than its own edge is solid, or some screens show it as black specks */
    gl_FragColor = vec4(min(color, 1.0), 1.0) * a; return;
  }
  vec3 n = vec3(-dir * sin(turned), cos(turned));
  if (pass < 3.5) {
    if (turned > 1.5708) discard;
    float d = max(dot(n, L), 0.0) / 0.72;
    float shine = pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.0), 38.0);
    /* it leaves the surface in the surface's light and turns into its own */
    vec3 off = color * (0.62 + 0.36 * d) + shine * 0.55;
    gl_FragColor = vec4(min(mix(lay(color) + 0.10 * step(0.02, line), off, smoothstep(0.0, 0.9, turned)), 1.0), 1.0) * a; return;
  }
  if (turned <= 1.5708) discard;
  n = -n;
  float d = max(dot(n, L), 0.0) / 0.72;
  float g = fibre(uv * vec2(240.0, 90.0)) * 0.5 + fibre(uv * 420.0) * 0.5;
  vec3 paper = vec3(0.985, 0.970, 0.930) - 0.045 * g;
  paper = mix(paper, paper * (0.55 + 0.45 * color), 0.17);
  gl_FragColor = vec4(min(paper * (mix(0.66, 0.44, smoothstep(0.14, 0.36, line)) * (1.0 - min(d, 1.0)) + min(d, 1.08)), 1.0), 1.0) * a;
}`;

/** Strips across the pull, and how far they reach: the corner of the picture, whichever way it turns. */
const STRIPS = 320;
const FAR = PAD * 0.7072;
/** How a sticker waits: with one corner already up. */
export interface Rest {
  x: number;
  y: number;
  line: number;
}
const REST: Rest = { x: -0.74, y: 0.67, line: 0.13 };

/** Seconds: the sheet comes up, then leaves. A flick skips the slow start. */
const PULL = 0.36;
const FLICK = 0.17;
const FLY = 0.4;
/** This far into leaving, whatever is underneath can be used. */
const LOOSE = 0.08;
/** Sticker widths a second that count as a flick, and the least distance one covers. */
const FLICK_SPEED = 1.2;
const FLICK_MIN = 0.07;
/** A slower pull this far, in stickers, comes loose. Anything less settles back. */
const LET_GO = 0.34;
/** However far the hand goes, the sheet stays on by this much until it's let go. */
const HELD = 0.57;

type Phase = "rest" | "drag" | "pull" | "back" | "fly" | "gone";

export interface PeelHooks {
  /** The sheet is off its spot, so what's under it can be used. */
  onLoose: () => void;
  /** It has left the picture. */
  onGone: () => void;
  onDrawn?: () => void;
  /** The browser took the graphics away. */
  onLost?: () => void;
}

const image = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

export class PeelEngine {
  private gl: WebGLRenderingContext;
  private at: Record<string, WebGLUniformLocation | null> = {};
  private art: WebGLTexture | null = null;
  private light: WebGLTexture | null = null;
  /** Points around the sticker's edge, to find where a pull in any direction starts. */
  private rim: [number, number][] = [];
  private phase: Phase = "gone";
  private rest = REST;
  private dir = { x: REST.x, y: REST.y };
  private line = REST.line;
  private want = REST.line;
  private grab = { x: 0, y: 0 };
  private hand = { x: 0, y: 0 };
  /** The last moments of the finger's path, to judge how fast it was going when it let go. */
  private trail: { x: number; y: number; at: number }[] = [];
  private flick = false;
  private loose = false;
  private clock = 0;
  private since = 0;
  private from = 0;
  private frame = 0;
  private load = 0;
  private ready: Promise<void>;
  private dead = false;
  private canvas: HTMLCanvasElement;
  /** Who is using it now. One engine and one canvas serve all seven stickers. */
  hooks: PeelHooks;

  static create(canvas: HTMLCanvasElement, hooks: PeelHooks): PeelEngine | null {
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, depth: false, powerPreference: "low-power" });
    if (!gl) return null;
    try {
      return new PeelEngine(canvas, gl, hooks);
    } catch {
      return null;
    }
  }

  private constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext, hooks: PeelHooks) {
    this.canvas = canvas;
    this.gl = gl;
    this.hooks = hooks;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("no shader");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    this.ready = this.built(program).then(() => this.prepare(program));
    canvas.addEventListener("webglcontextlost", () => {
      this.dead = true;
      cancelAnimationFrame(this.frame);
      this.hooks.onLost?.();
    });
  }

  get lost(): boolean {
    return this.dead;
  }

  /** Between two stickers: nothing drawn, nothing moving, and nobody told about the last one. */
  idle(): void {
    this.load += 1;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.phase = "gone";
    this.hooks = { onLoose: () => {}, onGone: () => {} };
    if (!this.dead) this.clear();
  }

  /** Asking for the result too early would freeze the page for the whole compile, so wait until it says it's done. */
  private built(program: WebGLProgram): Promise<void> {
    const later = this.gl.getExtension("KHR_parallel_shader_compile");
    return new Promise((resolve) => {
      const look = () => {
        if (this.dead || !later || this.gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) resolve();
        else setTimeout(look, 24);
      };
      look();
    });
  }

  private prepare(program: WebGLProgram): void {
    const { gl } = this;
    if (this.dead) return;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("link");
    gl.useProgram(program);
    for (const name of ["dir", "start", "line", "radius", "pass", "art", "light", "hasLight"]) this.at[name] = gl.getUniformLocation(program, name);

    const points: number[] = [];
    for (let i = 0; i <= STRIPS; i += 1) for (const x of [-FAR, FAR]) points.push(x, ((2 * i) / STRIPS - 1) * FAR);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "q");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(this.at.art ?? null, 0);
    gl.uniform1i(this.at.light ?? null, 1);
  }

  /** Put a new sticker down. */
  async show(artSrc: string, lightSrc: string | null, rest: Rest = REST): Promise<void> {
    const load = (this.load += 1);
    const [art, light] = await Promise.all([image(artSrc), lightSrc ? image(lightSrc).catch(() => null) : null, this.ready]);
    if (this.dead || load !== this.load) return;
    const size = 1024;
    const flat = document.createElement("canvas");
    flat.width = flat.height = size;
    // Kept off the graphics card: finding the sticker's edge would otherwise wait on it.
    const ctx = flat.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const wide = size / PAD;
    ctx.drawImage(art, (size - wide) / 2, (size - wide) / 2, wide, wide);
    this.rim = this.findRim(flat);
    this.art = this.texture(this.art, 0, flat, true);
    if (light) this.light = this.texture(this.light, 1, light, false);
    this.gl.uniform1f(this.at.hasLight ?? null, light ? 1 : 0);
    this.canvas.style.transform = "";
    this.canvas.style.opacity = "";
    this.phase = "rest";
    this.loose = this.flick = false;
    this.rest = rest;
    this.dir = { x: rest.x, y: rest.y };
    // Drawn flat, exactly over the flat picture it takes over from. Then the corner comes up by itself, which says it peels.
    this.line = 0;
    this.want = rest.line;
    this.draw();
    this.settle("back");
    this.hooks.onDrawn?.();
  }

  private texture(old: WebGLTexture | null, unit: number, source: TexImageSource, mip: boolean): WebGLTexture | null {
    const { gl } = this;
    if (old) gl.deleteTexture(old);
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, mip);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mip) {
      gl.generateMipmap(gl.TEXTURE_2D);
      // Seen nearly edge-on, the lifted rim would otherwise blur until the label showed through it.
      const sharp = gl.getExtension("EXT_texture_filter_anisotropic") ?? gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number));
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    return tex;
  }

  private findRim(source: HTMLCanvasElement): [number, number][] {
    const n = 64;
    const small = document.createElement("canvas");
    small.width = small.height = n;
    const ctx = small.getContext("2d", { willReadFrequently: true });
    if (!ctx) return [];
    ctx.drawImage(source, 0, 0, n, n);
    const { data } = ctx.getImageData(0, 0, n, n);
    const rim: [number, number][] = [];
    for (let y = 0; y < n; y += 1) {
      const row = Array.from({ length: n }, (_, x) => (data[(y * n + x) * 4 + 3] ?? 0) > 100);
      const left = row.indexOf(true);
      if (left < 0) continue;
      const at = ((y + 0.5) / n - 0.5) * PAD;
      rim.push([(left / n - 0.5) * PAD, at], [((row.lastIndexOf(true) + 1) / n - 0.5) * PAD, at]);
    }
    return rim;
  }

  /** Where the sticker begins and how far it runs along the current pull. */
  private span(): { start: number; reach: number } {
    let lo = Infinity;
    let hi = -Infinity;
    for (const [x, y] of this.rim) {
      const t = x * this.dir.x + y * this.dir.y;
      if (t < lo) lo = t;
      if (t > hi) hi = t;
    }
    return { start: lo, reach: hi - lo };
  }

  get busy(): boolean {
    return this.phase === "pull" || this.phase === "fly";
  }

  down(x: number, y: number, at: number): void {
    if (this.phase !== "rest" && this.phase !== "back") return;
    this.grab = { x, y };
    this.hand = { x, y };
    this.trail = [{ x, y, at }];
    this.phase = "drag";
    this.wake();
  }

  move(x: number, y: number, at: number): void {
    if (this.phase !== "drag") return;
    this.hand = { x, y };
    this.trail.push({ x, y, at });
    while (this.trail.length > 2 && at - (this.trail[0]?.at ?? at) > 90) this.trail.shift();
  }

  /** The page took the finger over to scroll, so the sheet lies back down. */
  cancel(): void {
    if (this.phase === "drag") this.settle("back");
  }

  up(at: number): void {
    if (this.phase !== "drag") return;
    const { reach } = this.span();
    const mx = this.hand.x - this.grab.x;
    const my = this.hand.y - this.grab.y;
    const far = Math.hypot(mx, my);
    const from = this.trail[0];
    const last = this.trail[this.trail.length - 1];
    // A hand that stopped before letting go isn't flicking.
    const moving = from && last && at - last.at < 70;
    const speed = moving ? Math.hypot(last.x - from.x, last.y - from.y) / Math.max((last.at - from.at) / 1000, 0.016) : 0;
    // Flicked away from where it was taken hold of. Coming back fast is putting it back.
    const away = from && last ? (last.x - from.x) * mx + (last.y - from.y) * my > 0 : false;
    const flick = away && far > FLICK_MIN && speed > FLICK_SPEED;
    // Judged by the hand alone. The curl trails it by more on a slow screen, and the same pull should end the same way.
    if (!flick && far < LET_GO) return this.settle("back");
    if (flick) this.dir = { x: mx / far, y: my / far };
    // Past the hard part it keeps coming by itself, from where the hand let go.
    this.settle("pull");
    this.flick = flick;
    if (flick) return;
    this.since = PULL * 0.28;
    this.from = (this.line - 0.1 * reach * 0.72) / 0.9;
  }

  /** The same pull, done for you: tap, Enter or Space. */
  pull(): void {
    if (this.phase === "gone" || this.busy) return;
    this.settle("pull");
  }

  private settle(phase: Phase): void {
    this.phase = phase;
    if (phase !== "fly") this.flick = false;
    this.since = 0;
    this.from = this.line;
    this.wake();
  }

  private wake(): void {
    if (this.frame || this.dead) return;
    this.clock = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    this.frame = 0;
    // A dropped frame should cost a step, not slow the whole pull down.
    const dt = Math.min(now - this.clock, 120) / 1000;
    this.clock = now;
    this.since += dt;
    const { reach } = this.span();
    const radius = this.radius();

    if (this.phase === "drag") {
      const mx = this.hand.x - this.grab.x;
      const my = this.hand.y - this.grab.y;
      const far = Math.hypot(mx, my);
      if (far > 0.03) {
        const turn = 1 - Math.exp(-dt * 14);
        const x = this.dir.x + (mx / far - this.dir.x) * turn;
        const y = this.dir.y + (my / far - this.dir.y) * turn;
        const n = Math.hypot(x, y) || 1;
        // Opposite pulls would pass through zero; step around it.
        this.dir = n < 0.05 ? { x: -this.dir.y, y: this.dir.x } : { x: x / n, y: y / n };
      }
      const depth = Math.max(0, this.grab.x * this.dir.x + this.grab.y * this.dir.y - this.span().start);
      // The first bit of a pull only strains against the glue.
      const free = Math.max(0, far - 0.05);
      const ease = Math.min(1, free / 0.4);
      this.want = this.rest.line * (1 - ease) + far * 0.35 * (1 - ease) + ease * ((far + Math.PI * radius) / 2 + Math.min(depth, 0.45) * ease);
      // Glue lets go in small catches rather than smoothly.
      const phase = (this.line * 7) % 1;
      const grip = 0.55 + 0.45 * Math.abs(phase * 2 - 1);
      this.line += (this.want - this.line) * (1 - Math.exp(-dt * 26 * grip));
      // Still in the hand, so they can still change their mind.
      this.line = Math.min(this.line, reach * HELD);
    } else if (this.phase === "pull") {
      const k = Math.min(1, this.since / (this.flick ? FLICK : PULL));
      // A held breath, then it goes. A flick is already going.
      const e = this.flick ? k : k < 0.28 ? 0.10 * Math.sin((k / 0.28) * (Math.PI / 2)) : 0.10 + 0.90 * ((k - 0.28) / 0.72) ** 1.7;
      this.line = this.from + (reach * 0.72 - this.from) * e;
      if (k >= 1) this.settle("fly");
    } else if (this.phase === "back") {
      const e = 1 - Math.exp(-this.since * 11);
      this.line = this.from + (this.rest.line - this.from) * e;
      const turn = 1 - Math.exp(-dt * 7);
      const x = this.dir.x + (this.rest.x - this.dir.x) * turn;
      const y = this.dir.y + (this.rest.y - this.dir.y) * turn;
      const n = Math.hypot(x, y) || 1;
      this.dir = { x: x / n, y: y / n };
      if (this.since > 0.7) {
        this.phase = "rest";
        this.line = this.rest.line;
        this.dir = { x: this.rest.x, y: this.rest.y };
      }
    } else if (this.phase === "fly") {
      const k = Math.min(1, this.since / FLY);
      if (!this.loose && this.since > LOOSE) {
        this.loose = true;
        this.hooks.onLoose();
        if (this.dead) return;
      }
      this.line = this.from + (reach * 1.18 - this.from) * (1 - (1 - Math.min(1, k * 2.4)) ** 2);
      // Off it comes: along the pull, then down.
      const w = this.canvas.clientWidth / ROOM;
      const x = this.dir.x * w * 0.75 * k;
      const y = (this.dir.y * 0.45 * k + 1.5 * k * k) * w;
      this.canvas.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(this.dir.x * 38 * k * k).toFixed(2)}deg)`;
      this.canvas.style.opacity = String(k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
      if (k >= 1) {
        this.phase = "gone";
        this.clear();
        this.hooks.onGone();
        return;
      }
    }
    this.draw();
    if (this.phase !== "rest" && this.phase !== "gone") this.frame = requestAnimationFrame(this.tick);
  };

  private radius(): number {
    const k = Math.min(1, this.line / 0.55);
    return 0.038 + 0.062 * k * k * (3 - 2 * k);
  }

  resize(): void {
    const px = Math.round(this.canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
    if (px && this.canvas.width !== px) {
      this.canvas.width = this.canvas.height = px;
      this.gl.viewport(0, 0, px, px);
    }
    if (this.phase !== "gone") this.draw();
  }

  private clear(): void {
    this.gl.clearColor(0, 0, 0, 0);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }

  private draw(): void {
    const { gl } = this;
    if (!this.art) return;
    this.clear();
    gl.uniform2f(this.at.dir ?? null, this.dir.x, this.dir.y);
    gl.uniform1f(this.at.start ?? null, this.span().start);
    gl.uniform1f(this.at.line ?? null, this.line);
    gl.uniform1f(this.at.radius ?? null, this.radius());
    for (let pass = 0; pass < 5; pass += 1) {
      gl.uniform1f(this.at.pass ?? null, pass);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (STRIPS + 1) * 2);
    }
  }

  destroy(): void {
    this.dead = true;
    cancelAnimationFrame(this.frame);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
