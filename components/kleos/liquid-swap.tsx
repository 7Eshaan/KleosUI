"use client";
import { useRef, useEffect, useState } from "react";
import { Renderer, Triangle, Program, Mesh, Texture } from "ogl";

export interface LiquidSwapProps {
  images: readonly { src: string; alt: string }[];
  height?: number;
  duration?: number;
  refraction?: number;
  ripple?: number;
  glow?: number;
  dispersion?: number;
  startAtCursor?: boolean;
  autoplay?: boolean;
  interval?: number;
  grayscale?: boolean;
  onChange?: (index: number) => void;
  className?: string;
}
const fragment = `
 precision highp float;
 varying vec2 vUv;
 uniform sampler2D uFrom,uTo;
 uniform vec2 uOrigin,uPointer;
 uniform float uAspect,uA,uB,uProgress,uRefract,uRipple,uGlow,uChroma,uStir;
 vec2 cover(vec2 p,float aspect){
 return .5+(p-.5)*min(vec2(1.),vec2(uAspect/aspect,aspect/uAspect));
 }
 void main(){
 vec2 size=vec2(uAspect,1.);
 vec2 delta=(vUv-uOrigin)*size;
 float dist=length(delta);
 vec2 normal=delta/max(.001,dist);
 float t=uProgress;
 float angle=atan(delta.y,delta.x);
 float stir=uStir*exp(-6.*length((vUv-uPointer)*size));
 float radius=length(max(uOrigin,1.-uOrigin)*size)*t*1.16;
 float phase=dist*32.-t*26.+2.*sin(angle*3.+t*10.);
 radius*=1.+sin(t*3.14159)*(.038*sin(5.*angle+t*7.)+.042*cos(angle*3.-t*6.)+stir*.1);
 float edge=dist-radius;
 float ring=exp(-abs(edge)*14.);
 float bend=ring*.084*uRefract+.016*uRipple*sin(phase+stir*5.)*sin(3.14159*t)*(1.+stir*2.);
 vec2 uv=vUv-normal*bend/size;
 vec3 before=texture2D(uFrom,cover(vUv+normal*ring*.019/size,uA)).rgb;
 vec3 after=texture2D(uTo,cover(uv,uB)).rgb;
 vec2 split=normal*uChroma*ring*.021;
 after.r=texture2D(uTo,cover(uv+split,uB)).r;
 after.b=texture2D(uTo,cover(uv-split,uB)).b;
 vec3 col=mix(after,before,smoothstep(-.002,.002,edge));
 col*=1.-.25*ring;
 col+=uGlow*(.66*exp(-abs(edge)*250.)+.24*exp(-abs(edge+.022)*56.))*(.62+.38*normal.y);
 gl_FragColor=vec4(col,1.);
 }`;
export function LiquidSwap({
  images,
  height = 440,
  duration = 2.5,
  refraction = 1,
  ripple = 1,
  glow = 1,
  dispersion = 0,
  startAtCursor = false,
  autoplay = false,
  interval = 3000,
  grayscale = false,
  onChange,
  className,
}: LiquidSwapProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [index, setIndex] = useState(0);
  const current = useRef(0),
    callback = useRef(onChange);
  useEffect(() => {
    callback.current = onChange;
  }, [onChange]);
  useEffect(() => {
    const canvas = ref.current!,
      button = canvas.parentElement!;
    if (images.length < 2) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const renderer = canvas.getContext("webgl2")
      ? new Renderer({ canvas, dpr: Math.min(2, devicePixelRatio) })
      : null;
    const gl = renderer?.gl;
    const textures = images.map(({ src }) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = src;
      return {
        img,
        tex: gl
          ? new Texture(gl, {
              image: img,
              generateMipmaps: false,
              minFilter: gl.LINEAR,
            })
          : null,
      };
    });
    const uniforms = {
      uFrom: { value: textures[0].tex },
      uTo: { value: textures[1].tex },
      uA: { value: 1 },
      uB: { value: 1 },
      uAspect: { value: 1 },
      uProgress: { value: 0 },
      uOrigin: { value: [0.5, 0.5] },
      uPointer: { value: [0.5, 0.5] },
      uRefract: { value: refraction },
      uRipple: { value: ripple },
      uGlow: { value: glow },
      uChroma: { value: dispersion },
      uStir: { value: 0 },
    };
    const mesh = gl
      ? new Mesh(gl, {
          geometry: new Triangle(gl),
          program: new Program(gl, {
            uniforms,
            fragment,
            vertex: `attribute vec2 position;varying vec2 vUv;void main(){vUv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`,
          }),
        })
      : null;
    let visible = false,
      busy = false,
      disposed = false,
      frame = 0,
      timer = 0;
    const resize = new ResizeObserver(() => {
      if (renderer && button.clientWidth) {
        renderer.setSize(button.clientWidth, button.clientHeight);
        uniforms.uAspect.value = button.clientWidth / button.clientHeight;
      }
    });
    function schedule() {
      clearTimeout(timer);
      if (autoplay && visible && !busy && !reduced.matches)
        timer = window.setTimeout(() => advance(), Math.max(500, interval));
    }
    const observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      schedule();
    });
    function coords(e: MouseEvent) {
      const r = button.getBoundingClientRect();
      return [
        (e.clientX - r.left) / r.width,
        1 - (e.clientY - r.top) / r.height,
      ];
    }
    function stir(e: PointerEvent) {
      if (busy) {
        uniforms.uPointer.value = coords(e);
        uniforms.uStir.value = 1;
      }
    }
    async function advance(e?: MouseEvent) {
      if (busy) return;
      busy = true;
      clearTimeout(timer);
      const i = current.current % images.length,
        j = (i + 1) % images.length;
      const a = textures[i],
        b = textures[j];
      function finish() {
        current.current = j;
        setIndex(j);
        callback.current?.(j);
        busy = false;
        schedule();
      }
      uniforms.uOrigin.value =
        startAtCursor && e?.detail ? coords(e) : [0.5, 0.5];
      if (!renderer || !mesh || reduced.matches) {
        finish();
        return;
      }
      try {
        await Promise.all([a.img.decode(), b.img.decode()]);
      } catch {
        if (!disposed) finish();
        return;
      }
      if (disposed) return;
      uniforms.uFrom.value = a.tex;
      uniforms.uTo.value = b.tex;
      uniforms.uA.value = a.img.naturalWidth / a.img.naturalHeight;
      uniforms.uB.value = b.img.naturalWidth / b.img.naturalHeight;
      uniforms.uStir.value = 0;
      const start = performance.now();
      canvas.style.opacity = "1";
      function tick(now: number) {
        const t = Math.min(
          1,
          Math.max(0, (now - start) / Math.max(1, duration * 1000)),
        );
        uniforms.uProgress.value = t * t * (3 - 2 * t);
        uniforms.uStir.value *= 0.94;
        renderer!.render({ scene: mesh! });
        if (t < 1) frame = requestAnimationFrame(tick);
        else {
          finish();
          frame = requestAnimationFrame(() => {
            canvas.style.opacity = "0";
          });
        }
      }
      frame = requestAnimationFrame(tick);
    }
    resize.observe(button);
    observer.observe(button);
    reduced.addEventListener("change", schedule);
    button.addEventListener("click", advance);
    button.addEventListener("pointermove", stir);
    return () => {
      disposed = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      reduced.removeEventListener("change", schedule);
      button.removeEventListener("click", advance);
      button.removeEventListener("pointermove", stir);
      canvas.style.opacity = "0";
      mesh?.geometry.remove();
      mesh?.program.remove();
      textures.forEach(({ tex }) => {
        if (tex) gl?.deleteTexture(tex.texture);
      });
    };
  }, [
    images,
    duration,
    refraction,
    ripple,
    glow,
    dispersion,
    startAtCursor,
    autoplay,
    interval,
  ]);
  const photo = images[index % images.length];
  return (
    <button
      className={className}
      type="button"
      disabled={images.length < 2}
      aria-label={"Show next image. " + (photo?.alt ?? "")}
      style={{
        position: "relative",
        display: "block",
        width: "100%",
        height,
        overflow: "hidden",
        padding: 0,
        border: 0,
        background: "#111",
        cursor: "pointer",
        filter: grayscale ? "grayscale(1)" : "none",
      }}
    >
      {photo && (
        <img
          src={photo.src}
          alt={photo.alt}
          draggable={false}
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      )}
      <canvas
        ref={ref}
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0,
          pointerEvents: "none",
        }}
      />
    </button>
  );
}
