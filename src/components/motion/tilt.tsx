"use client";

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { PointerEvent, ReactNode } from "react";

const spring = { stiffness: 180, damping: 20, mass: 0.6 };

/** Objet posé dans l'espace : il s'incline sous le pointeur et accroche un reflet doré. */
export function Tilt({ children, max = 11, className = "" }: { children: ReactNode; max?: number; className?: string }) {
  const reduced = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const lift = useSpring(0, spring);
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), spring);
  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), spring);
  const gx = useTransform(px, (v) => `${v * 100}%`);
  const gy = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(255 236 190 / 0.28), transparent 55%)`;
  const z = useTransform(lift, [0, 1], [0, 28]);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - box.left) / box.width);
    py.set((e.clientY - box.top) / box.height);
    lift.set(1);
  };
  const leave = () => {
    px.set(0.5);
    py.set(0.5);
    lift.set(0);
  };

  return (
    <div className={className} onPointerMove={move} onPointerLeave={leave} style={{ perspective: 1000 }}>
      <motion.div className="relative h-full" style={{ rotateX, rotateY, z, transformStyle: "preserve-3d" }}>
        {children}
        <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: glare, opacity: lift }} />
      </motion.div>
    </div>
  );
}
