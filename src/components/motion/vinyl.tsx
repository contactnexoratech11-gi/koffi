"use client";

import { useEffect, useRef } from "react";

const vertex = /* glsl */ `
  varying vec2 vPos; varying vec3 vWorld; varying vec3 vNormalW;
  void main() {
    vPos = position.xy;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0));
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

// Reflet anisotrope des sillons (Kajiya-Kay) : c'est lui qui dessine les faisceaux d'un vrai disque.
const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uLabel; uniform mat3 uModel; uniform vec2 uPointer; uniform float uSpin;
  varying vec2 vPos; varying vec3 vWorld; varying vec3 vNormalW;
  float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
  vec3 streak(vec3 T, vec3 N, vec3 V, vec3 L, vec3 tint, float sharp) {
    vec3 H = normalize(normalize(L) + V);
    float th = dot(T, H);
    return tint * pow(sqrt(max(0.0, 1.0 - th * th)), sharp) * smoothstep(-0.15, 0.5, dot(N, normalize(L)));
  }
  void main() {
    float r = length(vPos);
    float edge = fwidth(r);
    float alpha = (1.0 - smoothstep(1.0 - edge, 1.0, r)) * smoothstep(0.022, 0.022 + edge, r);
    if (alpha < 0.01) discard;
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 N = normalize(vNormalW);
    if (dot(N, V) < 0.0) N = -N;
    vec3 T = normalize(uModel * vec3(-vPos.y, vPos.x, 0.0));
    vec3 color;
    if (r < 0.36) {
      float a = -uSpin; vec2 p = mat2(cos(a), -sin(a), sin(a), cos(a)) * vPos;
      vec3 label = texture2D(uLabel, p / 0.72 + 0.5).rgb;
      vec3 H = normalize(normalize(vec3(uPointer.x * 2.0 - 1.0, uPointer.y * 2.0 + 2.0, 3.0)) + V);
      color = label * (0.62 + 0.55 * max(dot(N, normalize(vec3(-1.0, 2.0, 3.0))), 0.0)) + vec3(0.75, 1.0, 0.85) * pow(max(dot(N, H), 0.0), 60.0) * 0.35;
      color *= smoothstep(0.36, 0.352, r) * 0.6 + 0.4;
    } else {
      float groove = hash(floor(r * 260.0));
      float fine = 0.5 + 0.5 * sin(r * 1500.0);
      fine = mix(fine, 0.5, clamp(edge * 260.0, 0.0, 1.0));
      float gap = 1.0;
      gap -= smoothstep(0.004, 0.0, abs(r - 0.52)) + smoothstep(0.004, 0.0, abs(r - 0.655)) + smoothstep(0.004, 0.0, abs(r - 0.80));
      float land = smoothstep(0.385, 0.395, r) * (1.0 - smoothstep(0.965, 0.975, r));
      float k = land * gap * (0.55 + 0.45 * groove) * (0.7 + 0.3 * fine);
      vec3 leaf = vec3(0.16, 0.74, 0.42); vec3 pale = vec3(0.80, 1.0, 0.88);
      color = vec3(0.006, 0.0055, 0.005);
      color += k * streak(T, N, V, vec3(uPointer.x * 3.0 - 2.0, 3.0 + uPointer.y * 2.0, 2.4), pale, 110.0) * 0.72;
      color += k * streak(T, N, V, vec3(3.4, -1.0 + uPointer.y, 1.8), leaf, 42.0) * 0.42;
      color += k * streak(T, N, V, vec3(-3.0, -2.2, 1.6), leaf, 160.0) * 0.5;
      color += (1.0 - land) * vec3(0.025, 0.05, 0.036);
      color += smoothstep(0.985, 0.997, r) * vec3(0.14, 0.52, 0.31) * (0.35 + 0.65 * max(0.0, dot(normalize(uModel * vec3(vPos, 0.0)), normalize(vec3(-0.6, 1.0, 0.4)))));
    }
    gl_FragColor = vec4(pow(color, vec3(1.0 / 2.0)), alpha);
  }`;

function drawLabel(font: string) {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#1c8a52";
  c.fillRect(0, 0, size, size);
  c.fillStyle = c.strokeStyle = "#04120b";
  c.textAlign = "center";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(512, 512, 470, 0, 7);
  c.stroke();
  c.font = `800 140px ${font}`;
  c.fillText("Koffi", 512, 350);
  c.font = `italic 800 122px ${font}`;
  c.fillText("Olomidé", 512, 730);
  c.font = `400 44px ${font}`;
  c.fillText("Kinshasa", 235, 530);
  c.fillText("Paris", 790, 530);
  c.fillText("Quartier Latin", 512, 830);
  return canvas;
}

export function Vinyl({ className = "" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const [T] = await Promise.all([import("three"), document.fonts.ready]);
      if (disposed) return;
      let renderer: InstanceType<typeof T.WebGLRenderer>;
      try {
        renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      } catch {
        return; // Sans WebGL, le titre reste seul en scène.
      }
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      renderer.outputColorSpace = T.LinearSRGBColorSpace;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
      el.append(renderer.domElement);

      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(32, 1, 0.1, 20);
      camera.position.z = 4.1;
      const family = getComputedStyle(document.documentElement).getPropertyValue("--font-roboto") || "serif";
      const label = new T.CanvasTexture(drawLabel(family));
      label.anisotropy = 8;
      const uniforms = { uLabel: { value: label }, uModel: { value: new T.Matrix3() }, uPointer: { value: new T.Vector2() }, uSpin: { value: 0 } };
      const geometry = new T.PlaneGeometry(2.02, 2.02);
      const material = new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, transparent: true, side: T.DoubleSide });
      const disc = new T.Mesh(geometry, material);
      scene.add(disc);

      const target = { x: 0, y: 0 };
      const point = (e: PointerEvent) => {
        target.x = (e.clientX / innerWidth) * 2 - 1;
        target.y = -((e.clientY / innerHeight) * 2 - 1);
      };
      const resize = () => {
        const { width, height } = el.getBoundingClientRect();
        renderer.setSize(width, height);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        if (still) draw(0);
      };
      let last = 0;
      const draw = (now: number) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        const p = uniforms.uPointer.value;
        const ease = 1 - Math.exp(-dt * 3.5);
        p.x += (target.x - p.x) * ease;
        p.y += (target.y - p.y) * ease;
        const scroll = Math.min(scrollY / innerHeight, 1.2);
        uniforms.uSpin.value -= dt * 0.7;
        disc.rotation.set(-0.5 - p.y * 0.22 - scroll * 0.75, 0.42 + p.x * 0.3, 0.12);
        disc.updateMatrixWorld();
        uniforms.uModel.value.setFromMatrix4(disc.matrixWorld);
        renderer.render(scene, camera);
      };
      const observer = new ResizeObserver(resize);
      observer.observe(el);
      resize();
      // Hors de l'écran, le rendu s'arrête : aucune dépense de batterie inutile.
      const visible = new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry?.isIntersecting && !still ? draw : null));
      visible.observe(el);
      if (!still) addEventListener("pointermove", point, { passive: true });

      cleanup = () => {
        observer.disconnect();
        visible.disconnect();
        removeEventListener("pointermove", point);
        renderer.setAnimationLoop(null);
        geometry.dispose();
        material.dispose();
        label.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <div ref={host} aria-hidden className={`[&>canvas]:block ${className}`} />;
}
