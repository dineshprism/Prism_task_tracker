import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Sphere } from "@react-three/drei";
import { Suspense, useRef } from "react";
import type { Mesh } from "three";

function FloatingOrb({ position, color, scale = 1, speed = 0.4 }: { position: [number, number, number]; color: string; scale?: number; speed?: number }) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.x = clock.getElapsedTime() * speed * 0.4;
    ref.current.rotation.y = clock.getElapsedTime() * speed * 0.3;
  });
  return (
    <Float speed={1.2} rotationIntensity={0.6} floatIntensity={1.8}>
      <Sphere ref={ref} args={[1, 64, 64]} position={position} scale={scale}>
        <MeshDistortMaterial color={color} distort={0.45} speed={1.6} roughness={0.1} metalness={0.6} />
      </Sphere>
    </Float>
  );
}

function Stars() {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.getElapsedTime() * 0.02;
  });
  const count = 220;
  const positions: [number, number, number][] = Array.from({ length: count }, () => [
    (Math.random() - 0.5) * 40,
    (Math.random() - 0.5) * 24,
    (Math.random() - 0.5) * 24 - 6,
  ]);
  return (
    <group ref={ref as never}>
      {positions.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.018 + Math.random() * 0.025, 6, 6]} />
          <meshBasicMaterial color={i % 5 === 0 ? "#a78bfa" : "#ffffff"} />
        </mesh>
      ))}
    </group>
  );
}

export function Scene3D({ className }: { className?: string }) {
  return (
    <div className={className ?? "fixed inset-0 -z-10 pointer-events-none"}>
      <Canvas dpr={[1, 1.6]} camera={{ position: [0, 0, 7], fov: 55 }} gl={{ antialias: true, alpha: true }}>
        <Suspense fallback={null}>
          <ambientLight intensity={0.4} />
          <pointLight position={[10, 10, 10]} intensity={1.4} color="#c084fc" />
          <pointLight position={[-8, -6, 4]} intensity={1.2} color="#22d3ee" />
          <FloatingOrb position={[-4, 1.6, -2]} color="#8b5cf6" scale={1.4} />
          <FloatingOrb position={[4.2, -1.2, -3]} color="#06b6d4" scale={1.6} speed={0.6} />
          <FloatingOrb position={[0, 2.4, -5]} color="#ec4899" scale={1.0} speed={0.3} />
          <FloatingOrb position={[2, -2.6, -1]} color="#a78bfa" scale={0.7} speed={0.7} />
          <Stars />
        </Suspense>
      </Canvas>
      <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/50 to-background/85" />
    </div>
  );
}
