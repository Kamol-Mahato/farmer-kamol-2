"use client";
import { useEffect, useRef, useState } from "react";

// ছবির ওপর জলের ঢেউ: মাউস/আঙুল নাড়ালে বা ট্যাপ করলে গোল ঢেউ ওঠে।
// পেজ লোডে প্রথম ৬০ সেকেন্ড টাচ-লেভেল অটো ঢেউ, তারপর হালকা অটো।
const POS_X = 0.72;
const BOOST_MS = 60_000; // ১ মিনিট
const VS = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const FS = `precision mediump float;varying vec2 v;uniform sampler2D tex;uniform vec4 map;uniform float ca;uniform float t;uniform vec3 r[8];uniform float act;
void main(){
  vec2 uv=vec2(v.x,1.-v.y);vec2 d=vec2(0.);
  for(int i=0;i<8;i++){
    vec2 dd=(uv-r[i].xy)*vec2(ca,1.);
    float age=t-r[i].z;
    float delta=length(dd)-age*.32;
    float amp=exp(-age*2.2)*exp(-delta*delta*140.);
    d+=normalize(dd+vec2(1e-5))*sin(delta*46.)*amp*.014;
  }
  d+=(.00028+.0032*act)*vec2(sin(uv.y*16.+t*.35),cos(uv.x*12.+t*.3));
  vec2 u=clamp(uv+d,0.,1.);
  gl_FragColor=texture2D(tex,vec2(map.x+u.x*map.z,map.y+u.y*map.w));
}`;

export default function HeroPhoto({ src, alt }: { src: string; alt: string }) {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const cur = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    // হিরো ছবি এন্ট্রি অ্যানিমেশন
    const t = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(t);
  }, []);

  useEffect(() => {
    const el = box.current, canvas = cv.current;
    if (!el || !canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = canvas.getContext("webgl", { antialias: false });
    if (!gl) return;
    const sh = (type: number, code: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const [uMap, uCa, uT, uR, uAct] = [U("map"), U("ca"), U("t"), U("r"), U("act")];

    const t0 = performance.now(), rip = new Float32Array(24);
    for (let i = 0; i < 8; i++) rip[i * 3 + 2] = -100;
    let ri = 0, ia = 1, ca = 1, tex = false, visible = true, alive = true, raf = 0, last = 0, act = 0;
    const boostUntil = performance.now() + BOOST_MS;
    let lastAutoRipple = 0;

    const add = (x: number, y: number) => {
      rip.set([x, y, (performance.now() - t0) / 1000], ri * 3);
      ri = (ri + 1) % 8;
    };

    // লোডে কয়েকটা শুরুর রিপল
    add(0.55, 0.45);
    add(0.72, 0.55);
    add(0.40, 0.60);

    const size = () => {
      const r = el.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      ca = r.width / Math.max(r.height, 1);
    };

    const draw = () => {
      if (!alive) return;
      raf = requestAnimationFrame(draw);
      if (!visible || !tex) return;
      const now = performance.now();
      const boosting = now < boostUntil;

      // ১ মিনিট: টাচ-লেভেল অ্যাক্টিভিটি ধরে রাখা + মাঝে মাঝে অটো রিপল
      if (boosting) {
        act = Math.max(act, 0.9);
        if (now - lastAutoRipple > 900) {
          lastAutoRipple = now;
          add(0.3 + Math.random() * 0.5, 0.25 + Math.random() * 0.5);
        }
      } else {
        act *= 0.988;
      }

      const wide = ca > ia, fx = wide ? 1 : ca / ia, fy = wide ? ia / ca : 1;
      gl.uniform4f(uMap, wide ? 0 : (1 - fx) * POS_X, wide ? (1 - fy) / 2 : 0, fx, fy);
      gl.uniform1f(uCa, ca);
      gl.uniform1f(uT, (now - t0) / 1000);
      gl.uniform1f(uAct, act);
      gl.uniform3fv(uR, rip);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const img = new Image();
    img.onload = () => {
      const tx = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      }
      ia = img.naturalWidth / img.naturalHeight;
      tex = true;
      setReady(true);
    };
    img.src = src;

    const onPtr = (e: PointerEvent, force: boolean) => {
      const now = performance.now();
      if (!force && now - last < 90) return;
      last = now;
      act = 1;
      const r = el.getBoundingClientRect();
      add((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    };
    const c = cur.current;
    const show = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !c) return;
      const r = el.getBoundingClientRect();
      c.style.transform = `translate(${e.clientX - r.left}px,${e.clientY - r.top}px)`;
      c.style.opacity = "1";
      el.style.cursor = "none";
    };
    const hide = () => { if (c) c.style.opacity = "0"; el.style.cursor = ""; };
    const move = (e: PointerEvent) => { show(e); onPtr(e, false); };
    const down = (e: PointerEvent) => { show(e); onPtr(e, true); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerleave", hide);
    const ro = new ResizeObserver(size); ro.observe(el); size();
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }); io.observe(el);
    draw();
    return () => {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerleave", hide);
    };
  }, [src]);

  return (
    <div
      ref={box}
      className={`absolute inset-0 transition-all duration-700 ease-out ${
        entered ? "opacity-100 scale-100" : "opacity-0 scale-[1.03]"
      }`}
      style={{ touchAction: "pan-y" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="eager"
        decoding="async"
        className="h-full w-full object-cover"
        style={{ objectPosition: `${POS_X * 100}% center` }}
      />
      <canvas
        ref={cv}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
      />
      <div
        ref={cur}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-10 opacity-0 transition-opacity duration-200"
        style={{ willChange: "transform" }}
      >
        <div className="-ml-5 -mt-5 flex h-10 w-10 items-center justify-center rounded-full border border-emerald-300/70 bg-emerald-300/10 shadow-[0_0_18px_rgba(110,231,183,0.45)]">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-200" />
        </div>
      </div>
    </div>
  );
}
