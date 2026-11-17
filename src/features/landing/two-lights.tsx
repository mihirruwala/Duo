"use client";

import { useEffect, useRef } from "react";

/**
 * Two lights: a coral one (you) and a violet one (them). `progress` 0 → 1 moves them from far apart to
 * merged; where they overlap the colours bloom into the DUO gradient. A tiny WebGL fragment shader, no
 * libraries. Falls back to CSS (see the wrapper's background) without WebGL; draws one still frame for
 * reduced motion; pauses when off screen or in a background tab.
 */

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const FRAG = `precision highp float;
uniform vec2 res;uniform float p;uniform float t;uniform vec2 m;
vec3 coral=vec3(1.,.54,.43);vec3 rose=vec3(1.,.62,.78);vec3 violet=vec3(.65,.58,1.);
float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*res)/res.y;
  float e=p*p*(3.-2.*p);
  float aspect=res.x/res.y;
  float d=mix(min(.78*aspect,.95),.0,e);
  vec2 c1=vec2(-d*.5,0.)+vec2(sin(t*.7),cos(t*.9))*.02*(1.-e)+m*.04;
  vec2 c2=vec2(d*.5,0.)+vec2(cos(t*.6),sin(t*.8))*.02*(1.-e)-m*.02;
  float r=mix(.15,.2,e)*clamp(aspect*1.6,.55,1.);
  float f1=r*r/max(dot(uv-c1,uv-c1),1e-4);
  float f2=r*r/max(dot(uv-c2,uv-c2),1e-4);
  float f=f1+f2;
  float w=f2/(f1+f2);
  vec3 col=mix(coral,violet,smoothstep(.15,.85,w));
  col=mix(col,rose,4.*w*(1.-w)*e);
  float core=smoothstep(.85,1.25,f);
  float halo=1.-exp(-f*.55);
  float meet=min(f1,f2);
  vec3 bg=vec3(.055,.045,.075);
  vec3 c=bg+col*(halo*mix(.5,.38,e)+core*mix(.55,.3,e))+rose*smoothstep(.3,1.2,meet)*.2*e;
  c+=(h(gl_FragCoord.xy+t)-.5)*.035;
  gl_FragColor=vec4(c,1.);
}`;

type Props = {
  /** Read every frame; 0 = far apart, 1 = merged. */
  progress: React.RefObject<number>;
  className?: string;
};

export function TwoLights({ progress, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!gl) return; // CSS fallback stays visible
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "res");
    const uP = gl.getUniformLocation(prog, "p");
    const uT = gl.getUniformLocation(prog, "t");
    const uM = gl.getUniformLocation(prog, "m");
    canvas.dataset.ready = "";

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(canvas.clientWidth * dpr * 0.75);
      const h = Math.round(canvas.clientHeight * dpr * 0.75);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting));
    io.observe(canvas);

    let raf = 0;
    const start = performance.now();
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      resize();
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uP, Math.min(1, Math.max(0, progress.current ?? 0)));
      gl.uniform1f(uT, still ? 0 : (performance.now() - start) / 1000);
      gl.uniform2f(uM, still ? 0 : mouse.x, still ? 0 : mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    if (still) {
      resize();
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uP, 1);
      gl.uniform1f(uT, 0);
      gl.uniform2f(uM, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      window.addEventListener("resize", frame);
    } else frame();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", frame);
      gl.deleteProgram(prog);
      gl.deleteBuffer(buf);
    };
  }, [progress]);

  return (
    <div
      aria-hidden
      className={className}
      style={{
        background:
          "radial-gradient(40% 50% at 35% 50%, oklch(0.74 0.165 30 / 45%), transparent 70%), radial-gradient(40% 50% at 65% 50%, oklch(0.72 0.15 292 / 45%), transparent 70%), oklch(0.16 0.02 300)",
      }}
    >
      <canvas ref={ref} className="size-full opacity-0 transition-opacity duration-700 data-[ready]:opacity-100" />
    </div>
  );
}

/** Where each light sits horizontally (0..1 of the width), matching the shader, for labels that follow them. */
export function lightX(progress: number, width: number, height: number) {
  const p = Math.min(1, Math.max(0, progress));
  const e = p * p * (3 - 2 * p);
  const aspect = width / height;
  const d = (Math.min(0.78 * aspect, 0.95) * (1 - e)) / 2; // in units of height
  const toX = (u: number) => 0.5 + (u * height) / width;
  return { you: toX(-d), them: toX(d) };
}
