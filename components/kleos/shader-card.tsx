"use client";
import { useRef, useEffect, type ReactNode } from "react";
import { Renderer, Triangle, Program, Mesh, Color } from "ogl";

export interface ShaderCardProps {
  title?: string;
  description?: string;
  features?: readonly string[];
  action?: string;
  href?: string;
  children?: ReactNode;
  color?: string;
  background?: string;
  speed?: number;
  tilt?: number;
  rise?: number;
  intensity?: number;
  scale?: number;
  corner?: number;
  interactive?: boolean;
  paused?: boolean;
  className?: string;
}
export function ShaderCard({
  title,
  description,
  features,
  action,
  href,
  children,
  color = "#00cce8",
  background = "#040708",
  speed = 0.5,
  tilt = 8,
  rise = 0.17,
  intensity = 1,
  scale = 3.4,
  corner = 24,
  interactive = true,
  paused = false,
  className,
}: ShaderCardProps) {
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
      uScale: { value: scale },
      uRise: { value: rise },
      uIntensity: { value: intensity },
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
 uniform float uScale,uRise,uIntensity;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
 float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);
 b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
}
float clouds(vec2 p){
 float s=0.;
 float amp=.55;
 for(int i=0;i<5;i++){
 s+=amp*noise(p);
 p=mat2(1.68,1.21,-1.21,1.68)*p+3.83;
 amp*=.49;
 }
 return s;
}
void main(){
 float t=uTime;
 vec2 p=vUv+(uMouse.xy-.5)*.10;
 vec2 uv=p*uScale-vec2(t*.56,t*.95);
 float curl=clouds(uv*.74+vec2(t*.34,0.));
 float n=clouds(uv+vec2(curl*1.42,curl*.72));
 float h=.34+uMouse.z*uRise-p.y+(n-.47)*.37+.12*sin(p.x*4.4+t+curl*2.);
 float rim=exp(-abs(h)*17.);
 float mask=smoothstep(-.04,.05,h);
 float flame=mask*(.62+.43*n)+.23*rim+.1*exp(-abs(h)*5.);
 vec3 col=mix(uBase,uColor,clamp(flame*uIntensity,0.,1.));
 col+=vec3(.42,.22,.14)*rim*uIntensity+vec3(.25)*smoothstep(.52,.84,n)*mask;
 col+=(hash(gl_FragCoord.xy)-.5)*.038;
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
      host.style.transform =
        running && interactive
          ? "perspective(850px) rotateX(" +
            (mouse[1] - 0.5) * tilt * 2 +
            "deg) rotateY(" +
            (mouse[0] - 0.5) * tilt * 2 +
            "deg)"
          : "";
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
    tilt,
    scale,
    rise,
    intensity,
  ]);
  return (
    <article
      className={className}
      style={{
        position: "relative",
        width: "100%",
        minHeight: 400,
        borderRadius: corner,
        overflow: "hidden",
        background: "linear-gradient(" + background + " 50%," + color + ")",
        color: "white",
        boxShadow: "0 12px 38px #0002",
        isolation: "isolate",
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
          filter: "blur(2px)",
          transform: "scale(1.03)",
        }}
      />
      <div
        style={{
          position: "relative",
          minHeight: "inherit",
          padding: 24,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          background: "linear-gradient(#0001,#0004 53%,transparent 80%)",
          boxShadow: "inset 0 0 0 1px #ffffff20",
          borderRadius: corner,
        }}
      >
        {children ?? (
          <>
            <h3
              style={{
                margin: 0,
                fontSize: 26,
                fontWeight: 600,
                letterSpacing: "-.04em",
              }}
            >
              {title}
            </h3>
            <p
              style={{
                fontSize: 14,
                lineHeight: 1.45,
                opacity: 0.72,
                margin: "4px 0 25px",
              }}
            >
              {description}
            </p>
            {features?.map((line, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  fontSize: 13,
                  marginBottom: 11,
                  textShadow: "0 1px 4px #001b26",
                }}
              >
                <svg
                  viewBox="0 0 20 20"
                  width="16"
                  height="16"
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="1.6"
                  aria-hidden="true"
                >
                  <path
                    d={
                      [
                        "M11 1 3 11h6l-1 8 9-11h-6Z",
                        "M2 6l8-4 8 4-8 4ZM2 10l8 4 8-4M2 14l8 4 8-4",
                        "M2 4h16v11H2ZM7 18h6",
                        "M5 10l4 4 7-8",
                      ][i % 4]
                    }
                  />
                </svg>
                {line}
              </div>
            ))}
            {href && action && (
              <a
                href={href}
                style={{
                  display: "block",
                  textAlign: "center",
                  marginTop: "auto",
                  fontSize: 14,
                  padding: "11px 16px",
                  fontWeight: 550,
                  color: "#050909",
                  background: "white",
                  borderRadius: 15,
                  textDecoration: "none",
                }}
              >
                {action}
              </a>
            )}
          </>
        )}
      </div>
    </article>
  );
}
