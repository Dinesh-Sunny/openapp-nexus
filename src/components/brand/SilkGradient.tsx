"use client";

// Our own flowing "silk" gradient (after affectUI's Apricot Gradient), in the
// Openapp palette: near-black plum with ribbons of hot pink, soft pink and
// door blue folding through it. A tiny WebGL shader drawn at low resolution and softened
// with blur, so it is cheap. Pauses off screen; one still frame for reduced
// motion; a plain CSS gradient if WebGL is unavailable.
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `precision mediump float;
uniform vec2 r;uniform float t;
void main(){
  vec2 uv=gl_FragCoord.xy/r;
  vec2 p=(uv-.5)*vec2(r.x/r.y,1.)*2.2;
  float s=t*.11;
  for(float i=1.;i<6.;i++){
    p.x+=.55/i*sin(i*p.y*1.1+s+i*1.7);
    p.y+=.45/i*cos(i*p.x*.9+s*1.3+i);
  }
  float a=.5+.5*sin(p.x*1.2+p.y*.6);
  float b=.5+.5*cos(p.y*1.4-p.x*.4+s);
  vec3 deep=vec3(.05,.04,.045);
  vec3 ink=vec3(.157,0.,.086);
  vec3 hot=vec3(.878,.067,.498);
  vec3 pink=vec3(1.,.753,.906);
  vec3 blue=vec3(0.,.4,1.);
  vec3 c=mix(deep,ink,uv.y*.8);
  c=mix(c,hot,smoothstep(.55,.95,a)*.8);
  c=mix(c,pink,smoothstep(.88,1.,a)*.55);
  c=mix(c,blue,smoothstep(.72,1.,b)*smoothstep(.45,.05,a)*.75);
  gl_FragColor=vec4(c,1.);
}`;

/** Render at this fraction of the element size; blur hides the pixels. */
const SCALE = 0.35;

export function SilkGradient({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) {
      setFallback(true);
      return;
    }
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = shader(gl.VERTEX_SHADER, VERT);
    const fs = shader(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      setFallback(true);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL call, not a React hook
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(prog, "r");
    const uT = gl.getUniformLocation(prog, "t");

    const resize = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * SCALE));
      const h = Math.max(1, Math.round(canvas.clientHeight * SCALE));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uR, w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting;
    });
    io.observe(canvas);

    let raf = 0;
    const start = performance.now();
    const draw = (now: number) => {
      if (visible) {
        gl.uniform1f(uT, reduced ? 8 : (now - start) / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!reduced) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return fallback ? (
    <div aria-hidden className={cn("silk-fallback", className)} />
  ) : (
    <canvas ref={ref} aria-hidden className={cn("silk-canvas", className)} />
  );
}
