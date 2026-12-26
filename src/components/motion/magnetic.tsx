"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { PointerEvent, ReactNode } from "react";

const spring = { stiffness: 220, damping: 16, mass: 0.4 };

/** Attire son contenu vers le pointeur, avec une légère bascule en profondeur. Souris seulement. */
export function Magnetic({ children, strength = 0.32 }: { children: ReactNode; strength?: number }) {
  const reduced = useReducedMotion();
  const x = useSpring(useMotionValue(0), spring);
  const y = useSpring(useMotionValue(0), spring);
  const rotateX = useTransform(y, [-20, 20], [14, -14]);
  const rotateY = useTransform(x, [-40, 40], [-14, 14]);

  const move = (e: PointerEvent<HTMLSpanElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - box.left - box.width / 2) * strength);
    y.set((e.clientY - box.top - box.height / 2) * strength);
  };
  const leave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <span className="-m-3 inline-block p-3" onPointerMove={move} onPointerLeave={leave}>
      <motion.span className="inline-block" style={{ x, y, rotateX, rotateY, transformPerspective: 500 }}>
        {children}
      </motion.span>
    </span>
  );
}
