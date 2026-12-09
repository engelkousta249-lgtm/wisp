"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useRef } from "react";
import { Razor } from "./Razor";

/**
 * Reports the first rendered frame, then samples real FPS for 2.5s. A device
 * that can't hold ~20fps (software GL, weak GPU) gets the static fallback.
 */
function FrameWatch({ onReady, onSlow }: { onReady: () => void; onSlow: () => void }) {
  const t = useRef({ start: 0, frames: 0, done: false });
  useFrame(() => {
    const s = t.current;
    if (s.done) return;
    const now = performance.now();
    if (!s.start) {
      s.start = now;
      onReady();
      return;
    }
    s.frames++;
    const elapsed = now - s.start;
    if (elapsed > 2500) {
      s.done = true;
      if ((s.frames / elapsed) * 1000 < 20) onSlow();
    }
  });
  return null;
}

/**
 * Studio: reflections come from local Lightformers (no HDR download):
 * long thin ceiling strips echo the shop's linear LED lights.
 */
export default function RazorCanvas({
  active,
  onReady,
  onSlow,
}: {
  active: boolean;
  onReady: () => void;
  onSlow: () => void;
}) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 10], fov: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.15} />
      <directionalLight position={[3, 4, 5]} intensity={1.2} color="#eef3ff" />
      <Environment resolution={128} frames={1}>
        {/* Dim base so no reflection is pure black, plus a big soft key in
            front: flat chrome faces mostly mirror what's behind the camera. */}
        <color attach="background" args={["#121317"]} />
        {/* Lightformers are one-sided planes facing +z: rotate so each faces the origin. */}
        <Lightformer form="rect" intensity={1.6} color="#f2f5ff" position={[0, 0.5, 10]} rotation-y={Math.PI} scale={[18, 5, 1]} />
        <Lightformer form="rect" intensity={2.8} color="#ffffff" position={[0, 6, 6]} rotation-x={(3 * Math.PI) / 4} scale={[14, 1.2, 1]} />
        {[-4.5, -2.2, 0, 2.2, 4.5].map((x) => (
          <Lightformer key={x} form="rect" intensity={3.2} color="#e8efff" position={[x, 5, -1]} rotation-x={Math.PI / 2} scale={[0.12, 14, 1]} />
        ))}
        <Lightformer form="rect" intensity={2.2} position={[-7, 1, 2]} rotation-y={Math.PI / 2} scale={[10, 2.5, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[7, -1, 1]} rotation-y={-Math.PI / 2} scale={[8, 1.2, 1]} />
        <Lightformer form="ring" intensity={1.6} color="#dfe9ff" position={[0, 2, 9]} rotation-y={Math.PI} scale={4} />
      </Environment>
      <Razor />
      <FrameWatch onReady={onReady} onSlow={onSlow} />
    </Canvas>
  );
}
