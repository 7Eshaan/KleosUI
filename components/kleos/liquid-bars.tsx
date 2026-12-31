"use client";
import { useRef, useEffect, type ReactNode } from "react";
import { Renderer, Triangle, Program, Mesh, Color } from "ogl";

export interface LiquidBarsProps {
  height?: number;
  color?: string;
  background?: string;
  bars?: number;
  speed?: number;
  refraction?: number;
  contrast?: number;
  amplitude?: number;
  horizontal?: boolean;
  interactive?: boolean;
  paused?: boolean;
  children?: ReactNode;
  className?: string;
}
export function LiquidBars({
  height = 440,
  color = "#00d7ef",
  background = "#010609",
  bars = 6,
  speed = 1,
  refraction = 1,
  contrast = 2,
  amplitude = 0.6,
  horizontal = false,
  interactive = true,
  paused = false,
  children,
  className,
}: LiquidBarsProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      host = canvas.parentElement!;
    if (!canvas.getContext("webgl2", { alpha: false })) return;
    const renderer = new Renderer({
      canvas,
      dpr: Math.min(2, devicePixelRatio),
      alpha: false,
    });
    const gl = renderer.gl;
    const geometry = new Triangle(gl);
    const uniforms = {
      uTime: { value: 0 },
      uMouse: { value: [0.5, 0.5, 0] },
      uColor: { value: new Color(color) },
      uBase: { value: new Color(background) },
      uBars: { value: bars },
      uRefract: { value: refraction },
      uContrast: { value: contrast },
      uWave: { value: amplitude },
      uHorizontal: { value: Number(horizontal) },
    };
    const program = new Program(gl, {
      uniforms,
      vertex: `attribute vec2 position;
 varying vec2 vUv;
 void main(){vUv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`,
      fragment: `
 precision highp float;
 varying vec2 vUv;
 uniform vec3 uMouse,uColor,uBase;
 uniform float uTime;
 uniform float uBars,uRefract,uContrast,uWave,uHorizontal;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
 void main(){
 vec2 p=mix(vUv,vUv.yx,uHorizontal);
 float t=uTime*.62;
 float x=p.x*uBars;
 float column=floor(x);
 float local=fract(x)*2.-1.;
 float y=p.y;
 float edge=abs(local);
 float lens=local/(.24+sqrt(max(.001,1.-local*local)));
 float bend=lens*(.47+.16*sin(y*6.+column+t))*uRefract;
 vec2 q=vec2(x+bend,y*3.);
 float cursor=exp(-14.*dot(vUv-uMouse.xy,vUv-uMouse.xy))*uMouse.z;
 q.y+=uWave*(.6*sin(q.x*1.8+t)+.41*cos(q.x*2.5+q.y-t*.8)+.15*sin(q.y*2.+q.x*3.+t));
 q.x+=.36*sin(q.y*1.84+t+column*2.);
 float wave=sin(3.8*q.y+q.x*1.64+t+sin(q.x*2.2-t)+cursor*3.);
 float reflection=.5+.5*cos(wave*2.3+sin(q.x*.9+t)*2.5+q.y*1.2-t*.8);
 float light=pow(reflection,uContrast)*(.62+.38*cos(q.x*2.1+t+q.y));
 light+=.16*pow(1.-reflection,8.)+.12*cursor;
 float rim=exp(-pow((edge-.91)*19.,2.))*(.4+.5*sin(y*8.+t+column));
 light=clamp(light+rim+.11*pow(edge,3.),0.,1.3)*(1.-smoothstep(.94,1.,edge));
 vec3 col=mix(uBase,uColor,vec3(pow(light,1.6),pow(light,1.34),pow(light,.94)));
 col+=vec3(.65,.22,.21)*pow(light,4.)+.019*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(col,1.);
}
 `,
    });
    const mesh = new Mesh(gl, { geometry, program });
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const target = [0.5, 0.5, 0];
    let last = 0,
      visible = false,
      frame = 0;
    function draw(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const running = !paused && !reduced.matches;
      if (running) uniforms.uTime.value += dt * speed;
      const mouse = uniforms.uMouse.value;
      for (let i = 0; i < 3; i++) mouse[i] += (target[i] - mouse[i]) * dt * 7;

      renderer.render({ scene: mesh });
      if (visible && running) frame = requestAnimationFrame(draw);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      draw(performance.now());
    }
    function move(e: PointerEvent) {
      const r = host.getBoundingClientRect();
      target[0] = (e.clientX - r.left) / r.width;
      target[1] = 1 - (e.clientY - r.top) / r.height;
      target[2] = 1;
    }
    function leave() {
      target[0] = target[1] = 0.5;
      target[2] = 0;
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    const resize = new ResizeObserver(() => {
      if (host.clientWidth) {
        renderer.setSize(host.clientWidth, host.clientHeight);
        refresh();
      }
    });
    observer.observe(host);
    resize.observe(host);
    reduced.addEventListener("change", refresh);
    if (interactive) host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", refresh);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      host.style.transform = "";
      geometry.remove();
      program.remove();
    };
  }, [
    speed,
    color,
    background,
    paused,
    interactive,
    bars,
    refraction,
    contrast,
    amplitude,
    horizontal,
  ]);
  return (
    <div
      className={className}
      style={{
        height,
        width: "100%",
        position: "relative",
        background:
          "linear-gradient(125deg," +
          background +
          "," +
          color +
          "," +
          background +
          ")",
        overflow: "hidden",
      }}
    >
      <canvas
        ref={ref}
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
        }}
      />
      {children && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  );
}
