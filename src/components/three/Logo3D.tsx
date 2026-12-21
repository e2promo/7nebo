import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import * as THREE from 'three';

export interface PointerRef {
  current: { x: number; y: number };
}

interface Logo3DProps {
  pointer: PointerRef;
  position?: [number, number, number];
  scale?: number;
  reducedMotion?: boolean;
  onReady?: () => void;
}

const FEATHERS = [
  { a: -12, s: 1.22, z: 0.02 },
  { a: 0, s: 1.25, z: 0.03 },
  { a: 12, s: 1.18, z: 0.04 },
  { a: 24, s: 1.08, z: 0.05 },
  { a: 36, s: 0.97, z: 0.06 },
  { a: 48, s: 0.85, z: 0.07 },
  { a: 60, s: 0.72, z: 0.08 },
  { a: 72, s: 0.58, z: 0.09 },
  { a: 84, s: 0.45, z: 0.1 },
  { a: 6, s: 0.92, z: 0.14 },
  { a: 18, s: 0.86, z: 0.15 },
  { a: 30, s: 0.78, z: 0.16 },
  { a: 42, s: 0.68, z: 0.17 },
  { a: 54, s: 0.58, z: 0.18 },
  { a: 66, s: 0.48, z: 0.19 },
  { a: 78, s: 0.38, z: 0.2 },
];

function makeText(font: any, text: string, size: number, depth: number, bevel: number) {
  const geo = new TextGeometry(text, {
    font,
    size,
    depth,
    curveSegments: 10,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.62,
    bevelSegments: 3,
  });
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const width = bb.max.x - bb.min.x;
  geo.translate(-bb.min.x, -bb.min.y, -(bb.max.z + bb.min.z) / 2);
  geo.computeVertexNormals();
  return { geo, width };
}

function makeFeatherGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.03, 0.14, 0.085, 0.4, 0.155, 0.68);
  shape.bezierCurveTo(0.12, 0.43, 0.068, 0.18, 0.032, 0.005);
  shape.quadraticCurveTo(0.016, -0.014, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.021);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Объёмный логотип 7 НЕБО: антиквенная цифра 7, веерное металлическое крыло
 * и буквы НЕБО. Материал — полированное серебро с отражениями студийного света.
 */
export function Logo3D({ pointer, position = [0, 0, 0], scale = 1, reducedMotion = false, onReady }: Logo3DProps) {
  const font = useLoader(FontLoader, '/fonts/oranienbaum.typeface.json') as any;
  const root = useRef<THREE.Group>(null);
  const smooth = useRef({ x: 0, y: 0 });

  const materials = useMemo(() => {
    const goldMain = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#d6ac63'),
      metalness: 1,
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.45,
    });
    const champagne = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ecd6a8'),
      metalness: 1,
      roughness: 0.2,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.3,
    });
    const feather = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#cfa55b'),
      metalness: 1,
      roughness: 0.14,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.5,
    });
    const featherDeep = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#b78c43'),
      metalness: 1,
      roughness: 0.22,
      clearcoat: 0.8,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.25,
    });
    return { goldMain, champagne, feather, featherDeep };
  }, []);

  const model = useMemo(() => {
    const seven = makeText(font, '7', 1.1, 0.42, 0.05);
    const letters = ['Н', 'Е', 'Б', 'О'].map((ch) => makeText(font, ch, 0.92, 0.25, 0.032));
    const tracking = 0.085;
    const wingGap = 0.7;
    let cursor = seven.width + wingGap;
    const placed = letters.map((l) => {
      const item = { geo: l.geo, x: cursor };
      cursor += l.width + tracking;
      return item;
    });
    const totalWidth = cursor - tracking;
    const featherGeo = makeFeatherGeometry();

    const spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.02),
      new THREE.Vector3(0.03, 0.26, 0.06),
      new THREE.Vector3(0.11, 0.5, 0.1),
      new THREE.Vector3(0.23, 0.72, 0.12),
      new THREE.Vector3(0.36, 0.86, 0.12),
    ]);
    const spineGeo = new THREE.TubeGeometry(spineCurve, 28, 0.022, 7, false);

    return { seven, placed, totalWidth, featherGeo, spineGeo };
  }, [font]);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    return () => {
      model.seven.geo.dispose();
      model.placed.forEach((p) => p.geo.dispose());
      model.featherGeo.dispose();
      model.spineGeo.dispose();
    };
  }, [model]);

  useFrame((state, delta) => {
    const g = root.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const k = 1 - Math.exp(-dt * 3.4);
    const px = pointer.current.x;
    const py = pointer.current.y;

    if (reducedMotion) {
      smooth.current.x += (0 - smooth.current.x) * k;
      smooth.current.y += (0 - smooth.current.y) * k;
      g.rotation.y = 0.04;
      g.rotation.x = 0;
      g.position.y = position[1];
      return;
    }

    smooth.current.x += (px - smooth.current.x) * k;
    smooth.current.y += (py - smooth.current.y) * k;
    g.rotation.y = smooth.current.x * 0.42 + Math.sin(t * 0.28) * 0.07;
    g.rotation.x = -smooth.current.y * 0.2 + Math.sin(t * 0.22) * 0.018;
    g.rotation.z = Math.sin(t * 0.18) * 0.008;
    g.position.y = position[1] + Math.sin(t * 0.55) * 0.035;
    g.position.x = position[0] + smooth.current.x * 0.1;
  });

  const offsetX = -model.totalWidth / 2;
  const wingX = offsetX + model.seven.width - 0.055;

  return (
    <group ref={root} position={position} scale={scale}>
      <group position={[0, -0.36, 0]}>
        {/* Цифра 7 */}
        <mesh geometry={model.seven.geo} material={materials.goldMain} position={[offsetX, 0, 0.02]} castShadow />

        {/* Крыло: задний и передний ряды перьев + золотая жилка */}
        <group position={[wingX, 0.06, 0.12]}>
          <mesh geometry={model.spineGeo} material={materials.featherDeep} />
          {FEATHERS.map((f, i) => (
            <mesh
              key={i}
              geometry={model.featherGeo}
              material={i < 9 ? materials.feather : materials.featherDeep}
              position={[0, 0, f.z]}
              rotation={[0, 0, -THREE.MathUtils.degToRad(f.a)]}
              scale={[f.s, f.s, 1]}
            />
          ))}
        </group>

        {/* Буквы НЕБО */}
        {model.placed.map((item, i) => (
          <mesh key={i} geometry={item.geo} material={materials.champagne} position={[offsetX + item.x, 0, 0]} castShadow />
        ))}
      </group>
    </group>
  );
}
