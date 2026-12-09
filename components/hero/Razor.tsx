"use client";

/**
 * Procedural straight razor (no model file): extruded 2D profiles for the
 * blade and the two handle scales, plus pins and a wedge. ~0 KB of assets.
 * Units: the blade is ~2.8 long; pivot pin at the origin.
 */
import * as THREE from "three";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Float } from "@react-three/drei";

function bladeShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.18, -0.05);
  s.lineTo(0.3, -0.05);
  s.quadraticCurveTo(0.42, -0.06, 0.48, -0.26); // shoulder drops to the heel
  s.lineTo(0.55, -0.3);
  s.quadraticCurveTo(1.6, -0.36, 2.55, -0.27); // cutting edge, slight smile
  s.quadraticCurveTo(2.78, -0.24, 2.78, 0.02); // round toe
  s.quadraticCurveTo(2.78, 0.26, 2.55, 0.28);
  s.lineTo(0.55, 0.28); // spine
  s.quadraticCurveTo(0.4, 0.28, 0.32, 0.17);
  s.lineTo(0.0, 0.14); // tang
  s.lineTo(-0.18, 0.12);
  s.quadraticCurveTo(-0.3, 0.04, -0.18, -0.05);
  return s;
}

function scaleShape() {
  const s = new THREE.Shape();
  s.moveTo(0.22, 0);
  s.quadraticCurveTo(0.22, 0.2, 0, 0.2);
  s.bezierCurveTo(-1.0, 0.25, -2.2, 0.22, -2.85, 0.15);
  s.quadraticCurveTo(-3.05, 0.12, -3.05, 0);
  s.quadraticCurveTo(-3.05, -0.12, -2.85, -0.15);
  s.bezierCurveTo(-2.2, -0.22, -1.0, -0.25, 0, -0.2);
  s.quadraticCurveTo(0.22, -0.2, 0.22, 0);
  return s;
}

/** Shared pointer / gyroscope input, normalized to -1…1. */
function useTiltInput() {
  const target = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      target.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      target.current.x = THREE.MathUtils.clamp(e.gamma / 30, -1, 1);
      target.current.y = THREE.MathUtils.clamp((e.beta - 45) / 30, -1, 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, []);
  return target;
}

export function Razor() {
  const spin = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const input = useTiltInput();
  const { viewport } = useThree();

  const { blade, scale } = useMemo(() => {
    const blade = new THREE.ExtrudeGeometry(bladeShape(), {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 32,
    });
    blade.translate(0, 0, -0.0175);
    const scale = new THREE.ExtrudeGeometry(scaleShape(), {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.028,
      bevelSegments: 6,
      curveSegments: 40,
    });
    return { blade, scale };
  }, []);

  const chrome = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: "#ffffff", metalness: 1, roughness: 0.07, envMapIntensity: 1.25 }),
    [],
  );
  const satin = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: "#d9dde4", metalness: 1, roughness: 0.28 }),
    [],
  );
  const lacquer = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#080808",
        metalness: 0.2,
        roughness: 0.32,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
      }),
    [],
  );

  useEffect(() => () => [blade, scale, chrome, satin, lacquer].forEach((d) => d.dispose()), [blade, scale, chrome, satin, lacquer]);

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    if (spin.current) spin.current.rotation.y += d * 0.32;
    if (tilt.current) {
      const t = input.current;
      tilt.current.rotation.x = THREE.MathUtils.damp(tilt.current.rotation.x, 0.25 + t.y * 0.35, 3, d);
      tilt.current.rotation.z = THREE.MathUtils.damp(tilt.current.rotation.z, -0.08 - t.x * 0.22, 3, d);
    }
  });

  const s = THREE.MathUtils.clamp(viewport.width / 7.2, 0.36, 1);

  return (
    <Float speed={1.3} rotationIntensity={0.15} floatIntensity={0.5} floatingRange={[-0.08, 0.08]}>
      <group ref={tilt} scale={s} position={[0, viewport.width < 5 ? 0.25 : 0, 0]}>
        <group ref={spin}>
          {/* Center the razor around the spin axis */}
          <group position={[0.18, 0.15, 0]}>
            <mesh geometry={blade} material={chrome} />
            {/* hone wear line along the edge */}
            <mesh material={satin} position={[1.62, -0.29, 0]} rotation={[0, 0, -0.02]}>
              <boxGeometry args={[2.1, 0.035, 0.066]} />
            </mesh>

            {/* Handle opened ~165°, pivoting on the pin */}
            <group rotation={[0, 0, 0.27]}>
              <mesh geometry={scale} material={lacquer} position={[0, 0, 0.07]} />
              <mesh geometry={scale} material={lacquer} position={[0, 0, -0.12]} />
              <mesh material={lacquer} position={[-2.86, 0, 0]}>
                <boxGeometry args={[0.24, 0.2, 0.09]} />
              </mesh>
              <mesh material={chrome} position={[-2.86, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 0.27, 20]} />
              </mesh>
            </group>

            {/* Pivot pin + collars */}
            <mesh material={chrome} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 0.27, 24]} />
            </mesh>
            {[0.137, -0.137].map((z) => (
              <mesh key={z} material={chrome} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.08, 0.08, 0.012, 32]} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </Float>
  );
}
