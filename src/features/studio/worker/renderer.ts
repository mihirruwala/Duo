/**
 * WebGL2 compositor (runs in the worker on an OffscreenCanvas).
 *
 * Passes per frame:
 *   [blur only]  frame → quarter-res FBO → separable Gaussian (×2)
 *   composite    mix(background, frame, person mask)  → full-res FBO
 *   effect       colour/texture effect                  → canvas
 *
 * Orientation: textures uploaded from VideoFrame / ImageBitmap / mask bytes have row 0 at the top,
 * so they're sampled with a flipped v; our own FBOs are in GL orientation and sampled as-is.
 */

const VERT = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const BLUR = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uDir; uniform bool uFlip;
const float W[5] = float[](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
void main(){
  vec2 uv = uFlip ? vec2(vUv.x, 1.0 - vUv.y) : vUv;
  vec2 d = uFlip ? vec2(uDir.x, -uDir.y) : uDir;
  vec3 s = texture(uSrc, uv).rgb * W[0];
  for (int i = 1; i < 5; i++) {
    s += texture(uSrc, uv + d * float(i)).rgb * W[i];
    s += texture(uSrc, uv - d * float(i)).rgb * W[i];
  }
  o = vec4(s, 1.0);
}`;

const COMPOSITE = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uFrame, uMask, uBlur, uBg;
uniform int uMode;      // 0 none, 1 blur, 2 image
uniform vec4 uCover;    // background uv = uv * xy + zw (cover fit)
uniform bool uFlip;     // mirror the person but not the background (the shared sofa)
vec2 img(vec2 uv){ return vec2(uv.x, 1.0 - uv.y); }
void main(){
  vec2 p = uFlip ? vec2(1.0 - vUv.x, vUv.y) : vUv;
  vec3 fg = texture(uFrame, img(p)).rgb;
  if (uMode == 0) { o = vec4(fg, 1.0); return; }
  float m = smoothstep(0.35, 0.8, texture(uMask, img(p)).r);
  vec3 bg = uMode == 1 ? texture(uBlur, vUv).rgb : texture(uBg, img(vUv * uCover.xy + uCover.zw)).rgb;
  o = vec4(mix(bg, fg, m), 1.0);
}`;

const EFFECT = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform int uEffect; uniform float uTime; uniform vec2 uRes;
float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// Three layers of flakes: near ones are larger, softer and faster.
float snow(vec2 uv){
  float a = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float cells = 7.0 + k * 6.0;
    vec2 g = vec2(uv.x * uRes.x / uRes.y, uv.y) * cells;
    g.y += uTime * (1.5 + k * 0.5);
    float col = floor(g.x);
    g.y += rnd(vec2(col, k)) * 9.0;
    vec2 id = floor(g);
    vec2 at = vec2(0.5 + 0.28 * sin(uTime * (0.5 + rnd(id)) + rnd(id + 3.1) * 6.283), 0.3 + 0.4 * rnd(id + 7.7));
    float size = 0.09 + 0.07 * rnd(id + 1.3);
    a = max(a, smoothstep(size, size * (0.25 + k * 0.2), length(fract(g) - at)) * step(0.35, rnd(id + 5.0)) * (0.95 - k * 0.2));
  }
  return a;
}
// Slanted streaks on two depths.
float rain(vec2 uv){
  float a = 0.0;
  for (int i = 0; i < 2; i++) {
    float k = float(i);
    vec2 g = vec2(uv.x * uRes.x / uRes.y - uv.y * 0.12, uv.y);
    g *= vec2(34.0 + k * 26.0, 2.6 + k);
    float col = floor(g.x);
    g.y += uTime * (6.5 + 2.0 * rnd(vec2(col, k + 2.0))) + rnd(vec2(col, k)) * 10.0;
    vec2 f = fract(g);
    float on = step(0.45, rnd(vec2(col, floor(g.y) + k * 17.0)));
    a = max(a, smoothstep(0.16, 0.04, abs(f.x - 0.5)) * smoothstep(0.0, 0.1, f.y) * smoothstep(0.55, 0.1, f.y) * on * (0.55 - k * 0.2));
  }
  return a;
}
void main(){
  vec2 uv = vUv;
  if (uEffect == 5) { vec2 b = vec2(18.0) / uRes; uv = (floor(uv / b) + 0.5) * b; }
  if (uEffect == 4) { vec2 b = vec2(1.0 / 176.0, 1.0 / 99.0); uv = (floor(uv / b) + 0.5) * b; }
  vec3 c;
  if (uEffect == 3) {
    float line = floor(uv.y * 240.0);
    float jitter = (rnd(vec2(floor(uTime * 24.0), line)) - 0.5) * 0.004;
    float off = 0.004 + 0.002 * sin(uTime * 2.7);
    vec2 u2 = uv + vec2(jitter, 0.0);
    c = vec3(texture(uSrc, u2 + vec2(off, 0.0)).r, texture(uSrc, u2).g, texture(uSrc, u2 - vec2(off, 0.0)).b);
    c *= 0.82 + 0.18 * sin(uv.y * uRes.y * 1.5708);
    float band = smoothstep(0.0, 0.02, abs(fract(uv.y * 0.6 - uTime * 0.15) - 0.5));
    c *= mix(0.85, 1.0, band);
    c += (rnd(uv * uRes + uTime) - 0.5) * 0.09;
    c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))), 0.2);
  } else {
    c = texture(uSrc, uv).rgb;
  }
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  if (uEffect == 1) c = vec3(l);
  else if (uEffect == 2) {
    vec3 sepia = vec3(l) * vec3(1.08, 0.82, 0.58);
    c = mix(c, sepia, 0.8);
    c *= mix(0.55, 1.0, smoothstep(0.85, 0.25, length(vUv - 0.5)));
    c += (rnd(vUv * uRes + floor(uTime * 24.0)) - 0.5) * 0.07;
  }
  else if (uEffect == 4) { c = floor(c * 6.0 + 0.5) / 6.0; c *= vec3(0.96, 1.04, 0.92); }
  else if (uEffect == 6) {
    float g = pow(l, 0.75) * 1.7 + (rnd(vUv * uRes + uTime) - 0.5) * 0.18;
    c = vec3(0.12, 1.0, 0.25) * g * smoothstep(0.78, 0.3, length(vUv - 0.5));
  }
  else if (uEffect == 7) c = 1.0 - c;
  else if (uEffect == 8 || uEffect == 9) {
    // Two-ink print on cream paper: wine for the shadows, a dot screen of the room's colour for the mid-tones.
    vec3 ink = uEffect == 8 ? vec3(0.918, 0.353, 0.239) : vec3(0.373, 0.561, 0.780);
    vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * (vUv * uRes) / (uRes.y / 110.0);
    float dot_ = length(fract(q) - 0.5);
    float tone = smoothstep(0.02, 0.92, pow(l, 0.62));
    vec3 paper = vec3(1.0, 0.965, 0.918);
    float r = sqrt(clamp(1.0 - tone, 0.0, 1.0)) * 0.78;
    c = mix(ink, paper, smoothstep(r - 0.07, r + 0.07, dot_));
    c = mix(vec3(0.180, 0.051, 0.090), c, smoothstep(0.24, 0.42, tone + (0.35 - dot_) * 0.22));
  }
  else if (uEffect == 10) c = mix(c * vec3(0.93, 0.98, 1.05), vec3(1.0), snow(vUv));
  else if (uEffect == 11) {
    float gray = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(c, vec3(gray), 0.3) * vec3(0.80, 0.90, 0.98);
    c = mix(c, vec3(0.86, 0.93, 1.0), rain(vUv));
  }
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

type Target = { fbo: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number };

export class Renderer {
  private gl: WebGL2RenderingContext;
  private progs: { blur: WebGLProgram; composite: WebGLProgram; effect: WebGLProgram };
  private frameTex: WebGLTexture;
  private maskTex: WebGLTexture;
  private bgTex: WebGLTexture;
  private bgSize = { w: 1, h: 1 };
  private targets: { comp?: Target; blurA?: Target; blurB?: Target } = {};
  private width = 0;
  private height = 0;
  private uniforms = new Map<string, WebGLUniformLocation | null>();

  constructor(readonly canvas: OffscreenCanvas) {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) throw new Error("WebGL2 isn't available");
    this.gl = gl;
    this.progs = { blur: this.program(BLUR), composite: this.program(COMPOSITE), effect: this.program(EFFECT) };
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.frameTex = this.texture();
    this.maskTex = this.texture();
    this.bgTex = this.texture();
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  }

  private program(frag: string): WebGLProgram {
    const gl = this.gl;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`shader: ${gl.getShaderInfoLog(s)}`);
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(p, 0, "aPos");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`link: ${gl.getProgramInfoLog(p)}`);
    return p;
  }

  private u(p: WebGLProgram, name: string) {
    const key = `${this.progName(p)}:${name}`;
    if (!this.uniforms.has(key)) this.uniforms.set(key, this.gl.getUniformLocation(p, name));
    return this.uniforms.get(key)!;
  }
  private progName(p: WebGLProgram) {
    return p === this.progs.blur ? "b" : p === this.progs.composite ? "c" : "e";
  }

  private texture() {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  private target(w: number, h: number): Target {
    const gl = this.gl;
    const tex = this.texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fbo, tex, w, h };
  }

  private resize(w: number, h: number) {
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.canvas.width = w;
    this.canvas.height = h;
    const gl = this.gl;
    for (const t of Object.values(this.targets)) {
      if (!t) continue;
      gl.deleteFramebuffer(t.fbo);
      gl.deleteTexture(t.tex);
    }
    const bw = Math.max(1, Math.round(w / 4));
    const bh = Math.max(1, Math.round(h / 4));
    this.targets = { comp: this.target(w, h), blurA: this.target(bw, bh), blurB: this.target(bw, bh) };
  }

  setBackground(bitmap: ImageBitmap | null) {
    if (!bitmap) return;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.bgTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    this.bgSize = { w: bitmap.width, h: bitmap.height };
  }

  /** Person-confidence mask (0..255, row 0 = top). */
  setMask(bytes: Uint8Array, w: number, h: number) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
  }

  private draw(p: WebGLProgram, target: Target | null) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.fbo ?? null);
    gl.viewport(0, 0, target?.w ?? this.width, target?.h ?? this.height);
    gl.useProgram(p);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private bind(unit: number, tex: WebGLTexture, p: WebGLProgram, name: string) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(this.u(p, name), unit);
  }

  render(
    frame: VideoFrame,
    opts: { mode: 0 | 1 | 2; blurStrength: number; effect: number; time: number; sofa: boolean; flip: boolean },
  ) {
    const gl = this.gl;
    const w = frame.displayWidth;
    const h = frame.displayHeight;
    this.resize(w, h);
    gl.bindTexture(gl.TEXTURE_2D, this.frameTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame);

    const { comp, blurA, blurB } = this.targets as Required<typeof this.targets>;
    if (opts.mode === 1) {
      const b = this.progs.blur;
      const k = 1 + opts.blurStrength * 3.5;
      const passes: [WebGLTexture, Target, [number, number], boolean][] = [
        [this.frameTex, blurA, [k / blurA.w, 0], true],
        [blurA.tex, blurB, [0, k / blurA.h], false],
        [blurB.tex, blurA, [k / blurA.w, 0], false],
        [blurA.tex, blurB, [0, k / blurA.h], false],
      ];
      for (const [src, dst, dir, flip] of passes) {
        gl.useProgram(b);
        this.bind(0, src, b, "uSrc");
        gl.uniform2f(this.u(b, "uDir"), dir[0], dir[1]);
        gl.uniform1i(this.u(b, "uFlip"), flip ? 1 : 0);
        this.draw(b, dst);
      }
    }

    const c = this.progs.composite;
    gl.useProgram(c);
    this.bind(0, this.frameTex, c, "uFrame");
    this.bind(1, this.maskTex, c, "uMask");
    this.bind(2, blurB.tex, c, "uBlur");
    this.bind(3, this.bgTex, c, "uBg");
    gl.uniform1i(this.u(c, "uMode"), opts.mode);
    // Cover-fit the background image into the frame.
    const fa = w / h;
    const ba = this.bgSize.w / this.bgSize.h;
    let sx = fa < ba ? fa / ba : 1;
    let sy = fa < ba ? 1 : ba / fa;
    // On the sofa, tiles show the middle 8:9 of the frame. A frame taller than that is cropped top and bottom
    // instead of at the sides, so fit the same part of the picture to what will be visible.
    if (opts.sofa && fa < 8 / 9) {
      sx = 0.5;
      sy = 8 / 9 / fa;
    }
    gl.uniform1i(this.u(c, "uFlip"), opts.flip ? 1 : 0);
    gl.uniform4f(this.u(c, "uCover"), sx, sy, (1 - sx) / 2, (1 - sy) / 2);
    this.draw(c, comp);

    const e = this.progs.effect;
    gl.useProgram(e);
    this.bind(0, comp.tex, e, "uSrc");
    gl.uniform1i(this.u(e, "uEffect"), opts.effect);
    gl.uniform1f(this.u(e, "uTime"), opts.time);
    gl.uniform2f(this.u(e, "uRes"), w, h);
    this.draw(e, null);
  }
}
