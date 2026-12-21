import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec2 uGlow;
  uniform float uIntensity;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 uv = vUv;

    // Бархатные складки: две волны с медленной фазой
    float fold = sin(uv.x * 19.0 + sin(uv.y * 3.1 + uTime * 0.16) * 1.25 + uTime * 0.05) * 0.5 + 0.5;
    float fold2 = sin(uv.x * 43.0 - uTime * 0.07 + sin(uv.y * 5.0 + 1.7) * 1.05) * 0.5 + 0.5;
    float drape = pow(fold, 2.5) * 0.72 + pow(fold2, 3.2) * 0.2;

    vec2 p = (uv - uGlow) * vec2(1.65, 1.0);
    float d = length(p);
    float glow = smoothstep(0.78, 0.0, d);
    float halo = smoothstep(1.05, 0.02, d);

    vec3 base = vec3(0.031, 0.023, 0.027);
    vec3 wine = vec3(0.318, 0.0, 0.051);
    vec3 red = vec3(0.79, 0.0, 0.125);
    vec3 gold = vec3(0.78, 0.63, 0.36);

    vec3 col = base;
    col += wine * drape * (0.24 + glow * 0.95);
    col += red * glow * glow * 0.44 * (0.3 + fold * 0.7);
    col += red * halo * 0.07;
    col += gold * pow(glow, 3.0) * 0.085 * fold2;

    // Лёгкие световые шахты сверху
    float shaft = pow(max(0.0, sin(uv.x * 8.5 + uv.y * 2.4 + 0.7)), 10.0) * smoothstep(0.08, 0.95, uv.y);
    col += red * shaft * (0.16 + glow * 0.5) * 0.32;

    // Затемнение низа и краёв
    col *= 0.46 + 0.54 * smoothstep(0.0, 0.82, uv.y);
    float vig = smoothstep(1.28, 0.28, length((uv - 0.5) * vec2(1.12, 1.0)));
    col *= 0.5 + 0.5 * vig;

    // Тонкое зерно
    col += (hash(uv * vec2(960.0, 540.0) + fract(uTime) * 7.0) - 0.5) * 0.018;

    gl_FragColor = vec4(col * uIntensity, 1.0);
    #include <colorspace_fragment>
  }
`;

interface VelvetBackdropProps {
  glow: [number, number];
  reducedMotion?: boolean;
}

/** Задник сцены: процедурный красный бархат, световые шахты и зерно. */
export function VelvetBackdrop({ glow, reducedMotion = false }: VelvetBackdropProps) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uGlow: { value: new THREE.Vector2(glow[0], glow[1]) },
      uIntensity: { value: 1.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((state) => {
    if (!mat.current) return;
    mat.current.uniforms.uTime.value = reducedMotion ? 0.6 : state.clock.elapsedTime;
    mat.current.uniforms.uGlow.value.set(glow[0], glow[1]);
  });

  return (
    <mesh position={[0, 0.4, -5.6]} scale={[1, 1, 1]}>
      <planeGeometry args={[34, 19, 1, 1]} />
      <shaderMaterial ref={mat} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
