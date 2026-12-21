import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { Logo3D, type PointerRef } from './Logo3D';
import { VelvetBackdrop } from './VelvetBackdrop';
import { Logo } from '../ui/Logo';

interface HeroSceneProps {
  isMobile: boolean;
  reducedMotion: boolean;
}

function makeGlowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface SceneProps {
  isMobile: boolean;
  reducedMotion: boolean;
  pointer: PointerRef;
  onReady: () => void;
}

function HeroSceneContent({ isMobile, reducedMotion, pointer, onReady }: SceneProps) {
  const { size, camera } = useThree();
  const glowTexture = useMemo(() => makeGlowTexture(), []);
  const aspect = size.width / Math.max(size.height, 1);
  const mobile = isMobile || size.width < 900;

  const logoScale = mobile
    ? THREE.MathUtils.clamp(aspect * 0.96, 0.46, 0.66)
    : THREE.MathUtils.clamp(0.74 + (aspect - 1.3) * 0.3, 0.74, 0.92);
  const baseX = mobile ? 0 : THREE.MathUtils.clamp(1.95 + (aspect - 1.33) * 0.5, 1.9, 2.45);
  const baseY = mobile ? 1.9 : 0.42;
  const glowUv: [number, number] = mobile ? [0.5, 0.34] : [0.71, 0.48];

  useEffect(() => {
    if (reducedMotion) {
      camera.position.set(0, 0.12, 9);
      camera.lookAt(0, 0.12, 0);
    }
  }, [camera, reducedMotion]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-dt * 2.0);
    const targetX = pointer.current.x * 0.34 + Math.sin(t * 0.13) * 0.06;
    const targetY = 0.12 + pointer.current.y * 0.16 + Math.sin(t * 0.19) * 0.035;
    camera.position.x += (targetX - camera.position.x) * k;
    camera.position.y += (targetY - camera.position.y) * k;
    camera.position.z = 9;
    camera.lookAt(mobile ? 0 : 0.22, 0.12, 0);
  });

  return (
    <>
      <color attach="background" args={['#0A0A0A']} />

      <VelvetBackdrop glow={glowUv} reducedMotion={reducedMotion} />

      {/* Мягкие световые пятна позади логотипа */}
      <sprite position={[baseX * 0.92, baseY + 0.05, -2.7]} scale={[mobile ? 6.5 : 9.5, mobile ? 5.5 : 6.8, 1]}>
        <spriteMaterial map={glowTexture} color="#E61E1E" transparent opacity={mobile ? 0.4 : 0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </sprite>
      <sprite position={[baseX + 0.65, baseY + 0.55, -2.2]} scale={[mobile ? 3 : 4.6, mobile ? 2.4 : 3.4, 1]}>
        <spriteMaterial map={glowTexture} color="#E8B86A" transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </sprite>

      {/* Студийное окружение: даёт металлу тёплые и красные отражения */}
      <Environment resolution={256} frames={1} background={false}>
        <group>
          <Lightformer form="rect" intensity={5.5} color="#fff0d8" position={[0, 5, 4]} scale={[11, 1.6, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={7} color="#ffd9a4" position={[6.5, 1.2, 3.5]} scale={[3.2, 8, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={9} color="#E61E1E" position={[-6.5, 0.2, 2.5]} scale={[3.4, 8, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={3.2} color="#3A3C3E" position={[0, -4.5, 2.5]} scale={[9, 2.6, 1]} target={[0, 0, 0]} />
          <Lightformer form="ring" intensity={4} color="#ffffff" position={[2.4, 2.8, 5.5]} scale={1.6} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={2.2} color="#ffe6c0" position={[0, 0.5, 7]} scale={[7, 4, 1]} target={[0, 0, 0]} />
        </group>
      </Environment>

      <ambientLight intensity={0.28} color="#ffd8c2" />
      <spotLight position={[-4.5, 3.4, 4.5]} angle={0.65} penumbra={1} intensity={160} color="#E61E1E" distance={22} />
      <spotLight position={[4.5, 4.6, 5]} angle={0.55} penumbra={1} intensity={130} color="#ffe2b8" distance={24} />
      <pointLight position={[baseX + 0.2, 1.4, 2.6]} intensity={22} color="#ffd9a8" distance={9} />

      <Suspense fallback={null}>
        <Logo3D pointer={pointer} position={[baseX, baseY, 0]} scale={logoScale} reducedMotion={reducedMotion} onReady={onReady} />
      </Suspense>

      {/* Пол: чёрный мрамор с отражением сцены */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.55, -0.8]}>
        <planeGeometry args={[44, 28]} />
        {mobile ? (
          <meshStandardMaterial color="#070506" roughness={0.38} metalness={0.65} envMapIntensity={0.7} />
        ) : (
          <MeshReflectorMaterial
            resolution={512}
            blur={[260, 80]}
            mixBlur={0.9}
            mixStrength={22}
            roughness={0.82}
            depthScale={1.15}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.35}
            color="#070506"
            metalness={0.7}
            mirror={0.55}
          />
        )}
      </mesh>

      {/* Тонкие золотые кольца на полу */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[baseX, -1.535, 0.3]}>
        <ringGeometry args={[1.85, 1.885, 96]} />
        <meshBasicMaterial color="#D9D9D9" transparent opacity={0.34} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[baseX, -1.535, 0.3]}>
        <ringGeometry args={[2.45, 2.47, 96]} />
        <meshBasicMaterial color="#D9D9D9" transparent opacity={0.12} toneMapped={false} />
      </mesh>

      {/* Частицы: золотая пыль и красные искры */}
      <Sparkles count={mobile ? 22 : 64} scale={[mobile ? 5 : 9.5, 5.2, 5]} size={mobile ? 2.2 : 3.1} speed={reducedMotion ? 0 : 0.24} opacity={0.55} color="#E4C07A" position={[baseX * 0.6, 0.55, -0.8]} />
      <Sparkles count={mobile ? 12 : 30} scale={[10, 6, 4]} size={mobile ? 3.4 : 4.6} speed={reducedMotion ? 0 : 0.16} opacity={0.34} color="#E01B38" position={[0, 0.4, -1.8]} />
    </>
  );
}

/** Полноэкранная WebGL-сцена hero: бархат, металлический логотип, частицы и отражения. */
export default function HeroScene({ isMobile, reducedMotion }: HeroSceneProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      pointer.current.x = (t.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((t.clientY / window.innerHeight) * 2 - 1);
    };
    const onLeave = () => {
      pointer.current.x = 0;
      pointer.current.y = 0;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('touchmove', onTouch);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  // Гарантированно убираем статичный логотип после инициализации WebGL-сцены.
  // onReady от 3D-модели остаётся основным сигналом, таймер — страховкой.
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 1800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => setVisible(entries[0]?.isIntersecting ?? true), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className={`hero-scene ${ready ? 'is-ready' : ''}`} aria-hidden="true">
      <Canvas
        frameloop={visible ? 'always' : 'never'}
        dpr={[1, isMobile ? 1.25 : 1.75]}
        gl={{ antialias: !isMobile, alpha: false, powerPreference: 'high-performance', stencil: false }}
        camera={{ position: [0, 0.12, 9], fov: 35, near: 0.1, far: 60 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.12;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <HeroSceneContent isMobile={isMobile} reducedMotion={reducedMotion} pointer={pointer} onReady={() => setReady(true)} />
      </Canvas>
      <div className="hero-scene-fallback">
        <Logo className="hero-scene-fallback-logo" />
      </div>
    </div>
  );
}
