import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function lathe(points: [number, number][], segments = 64) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
}

function makeGlowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CocktailProps {
  reducedMotion?: boolean;
}

function CocktailModel({ reducedMotion = false }: CocktailProps) {
  const group = useRef<THREE.Group>(null);
  const glowTexture = useMemo(() => makeGlowTexture(), []);

  const geo = useMemo(() => {
    const bowl = lathe([
      [0.025, 0.98],
      [0.13, 1.0],
      [0.31, 1.09],
      [0.53, 1.29],
      [0.7, 1.52],
      [0.78, 1.66],
    ]);
    const liquid = lathe([
      [0.02, 1.0],
      [0.12, 1.02],
      [0.3, 1.1],
      [0.49, 1.27],
      [0.61, 1.42],
      [0.655, 1.5],
    ]);
    const stem = new THREE.CylinderGeometry(0.034, 0.055, 0.8, 24);
    const foot = lathe([
      [0.03, 0.17],
      [0.2, 0.17],
      [0.4, 0.19],
      [0.43, 0.21],
      [0.43, 0.225],
      [0.02, 0.225],
    ], 48);
    const base = new THREE.CylinderGeometry(1.55, 1.62, 0.08, 72);
    const rim = new THREE.TorusGeometry(0.78, 0.014, 12, 96);
    const footRing = new THREE.TorusGeometry(0.432, 0.012, 10, 72);
    const stageRing = new THREE.TorusGeometry(1.5, 0.012, 10, 96);
    const stageRing2 = new THREE.TorusGeometry(1.72, 0.007, 8, 96);
    const pick = new THREE.CylinderGeometry(0.012, 0.012, 0.86, 12);
    const pearl = new THREE.SphereGeometry(0.085, 24, 20);
    const pearl2 = new THREE.SphereGeometry(0.05, 20, 16);
    const flakes = Array.from({ length: 9 }).map((_, i) => {
      const a = (i / 9) * Math.PI * 2 + 0.4;
      const r = 0.18 + (i % 3) * 0.12;
      return { pos: [Math.cos(a) * r, 1.12 + (i % 4) * 0.085, Math.sin(a) * r] as [number, number, number], s: 0.022 + (i % 3) * 0.008 };
    });
    return { bowl, liquid, stem, foot, base, rim, footRing, stageRing, stageRing2, pick, pearl, pearl2, flakes };
  }, []);

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    if (reducedMotion) {
      g.rotation.y = 0.42;
      g.rotation.x = 0.02;
      g.position.y = -0.12;
      return;
    }
    const k = 0.045;
    g.rotation.y += (Math.sin(t * 0.32) * 0.32 + state.pointer.x * 0.55 - g.rotation.y) * k;
    g.rotation.x += (-state.pointer.y * 0.12 + 0.02 - g.rotation.x) * k;
    g.position.y = -0.12 + Math.sin(t * 0.6) * 0.03;
  });

  return (
    <>
      <sprite position={[0, 1.0, -2.6]} scale={[5.5, 5.5, 1]}>
        <spriteMaterial map={glowTexture} color="#E61E1E" transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </sprite>
      <sprite position={[0.8, 1.6, -2.2]} scale={[2.8, 2.8, 1]}>
        <spriteMaterial map={glowTexture} color="#E8B86A" transparent opacity={0.24} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </sprite>

      <group ref={group} position={[0, -0.12, 0]}>
        {/* Подиум */}
        <mesh geometry={geo.base} position={[0, 0.13, 0]}>
          <meshStandardMaterial color="#0C0C0C" metalness={0.85} roughness={0.28} envMapIntensity={1.1} />
        </mesh>
        <mesh geometry={geo.stageRing} position={[0, 0.175, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial color="#D9D9D9" metalness={1} roughness={0.2} envMapIntensity={1.4} />
        </mesh>
        <mesh geometry={geo.stageRing2} position={[0, 0.175, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <meshBasicMaterial color="#D9D9D9" transparent opacity={0.28} toneMapped={false} />
        </mesh>

        {/* Ножка и основание бокала */}
        <mesh geometry={geo.foot} position={[0, 0, 0]}>
          <meshPhysicalMaterial color="#fff8ee" transparent opacity={0.2} roughness={0.03} metalness={0} clearcoat={1} clearcoatRoughness={0.02} envMapIntensity={1.9} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh geometry={geo.footRing} position={[0, 0.225, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial color="#D9D9D9" metalness={1} roughness={0.16} envMapIntensity={1.5} />
        </mesh>
        <mesh geometry={geo.stem} position={[0, 0.6, 0]}>
          <meshPhysicalMaterial color="#fff8ee" transparent opacity={0.22} roughness={0.03} metalness={0} clearcoat={1} clearcoatRoughness={0.02} envMapIntensity={1.9} depthWrite={false} />
        </mesh>

        {/* Напиток */}
        <mesh geometry={geo.liquid} position={[0, 0, 0]} renderOrder={1}>
          <meshPhysicalMaterial color="#8f0016" emissive="#3a0008" emissiveIntensity={0.55} roughness={0.12} metalness={0.08} clearcoat={1} clearcoatRoughness={0.06} envMapIntensity={1.25} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 1.5, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
          <circleGeometry args={[0.655, 64]} />
          <meshPhysicalMaterial color="#b8001d" emissive="#4a000c" emissiveIntensity={0.5} roughness={0.08} metalness={0.15} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.5} />
        </mesh>

        {/* Золотые хлопья в напитке */}
        {geo.flakes.map((f, i) => (
          <mesh key={i} position={f.pos} rotation={[i * 0.7, i * 1.1, i * 0.3]}>
            <octahedronGeometry args={[f.s, 0]} />
            <meshStandardMaterial color="#E8C27A" metalness={1} roughness={0.18} envMapIntensity={1.7} emissive="#3a2708" emissiveIntensity={0.4} />
          </mesh>
        ))}

        {/* Стекло */}
        <mesh geometry={geo.bowl} renderOrder={3}>
          <meshPhysicalMaterial color="#fff8ee" transparent opacity={0.2} roughness={0.025} metalness={0} clearcoat={1} clearcoatRoughness={0.015} envMapIntensity={2.1} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh geometry={geo.rim} position={[0, 1.66, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
          <meshStandardMaterial color="#E2BE79" metalness={1} roughness={0.14} envMapIntensity={1.6} />
        </mesh>

        {/* Шпажка с золотой «жемчужиной» */}
        <group position={[0.3, 1.86, 0.08]} rotation={[0, 0, -0.72]}>
          <mesh geometry={geo.pick}>
            <meshStandardMaterial color="#D9B46C" metalness={1} roughness={0.18} envMapIntensity={1.5} />
          </mesh>
          <mesh geometry={geo.pearl} position={[0, 0.45, 0]}>
            <meshStandardMaterial color="#F0D49A" metalness={1} roughness={0.1} envMapIntensity={1.8} />
          </mesh>
          <mesh geometry={geo.pearl2} position={[0.02, 0.6, 0]}>
            <meshStandardMaterial color="#D9D9D9" metalness={1} roughness={0.16} envMapIntensity={1.6} />
          </mesh>
        </group>
      </group>

      <Sparkles count={22} scale={[3.6, 3.2, 2.2]} size={2.4} speed={reducedMotion ? 0 : 0.25} opacity={0.55} color="#E8C27A" position={[0, 1.3, 0]} />
    </>
  );
}

export default function CocktailScene({ reducedMotion = false }: CocktailProps) {
  return (
    <Canvas
      dpr={[1, 1.6]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 1.25, 5.4], fov: 36, near: 0.1, far: 30 }}
      onCreated={({ gl, camera }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.15;
        camera.lookAt(0, 0.92, 0);
        camera.updateProjectionMatrix();
      }}
    >
      <Environment resolution={256} frames={1} background={false}>
        <group>
          <Lightformer form="rect" intensity={6} color="#fff2dd" position={[0, 5, 3]} scale={[7, 1.4, 1]} target={[0, 1, 0]} />
          <Lightformer form="rect" intensity={7} color="#ffd9a0" position={[4, 1.8, 2.5]} scale={[2, 6, 1]} target={[0, 1, 0]} />
          <Lightformer form="rect" intensity={8} color="#E61E1E" position={[-4.5, 1.4, 1.5]} scale={[2.2, 6, 1]} target={[0, 1, 0]} />
          <Lightformer form="ring" intensity={5} color="#ffffff" position={[1.5, 2.4, 4]} scale={1.1} target={[0, 1.2, 0]} />
          <Lightformer form="rect" intensity={2.5} color="#ffe8c8" position={[0, 1.2, 5]} scale={[4, 4, 1]} target={[0, 1.2, 0]} />
        </group>
      </Environment>
      <ambientLight intensity={0.32} color="#ffe0cc" />
      <spotLight position={[-3, 4, 4]} intensity={110} angle={0.6} penumbra={1} color="#ffd9b0" distance={16} />
      <spotLight position={[3.5, 2, 3]} intensity={90} angle={0.6} penumbra={1} color="#E61E1E" distance={14} />
      <pointLight position={[0, 2.4, 2]} intensity={18} color="#ffcf9a" distance={8} />
      <Suspense fallback={null}>
        <CocktailModel reducedMotion={reducedMotion} />
      </Suspense>
    </Canvas>
  );
}
