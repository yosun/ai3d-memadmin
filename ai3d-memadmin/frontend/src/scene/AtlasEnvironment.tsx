/**
 * Professional environment setup: multi-light rig, subtle fog, background gradient.
 */
import { useMemo, useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { Environment, Stars, Text } from '@react-three/drei';
import * as THREE from 'three';

const AXIS_LENGTH = 1.8;
const AXIS_OPACITY = 0.25;

function AxisLine({ start, end, color }: { start: [number, number, number]; end: [number, number, number]; color: string }) {
  const points = [new THREE.Vector3(...start), new THREE.Vector3(...end)];
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color={color} transparent opacity={AXIS_OPACITY} />
    </lineSegments>
  );
}

/** Subtle ground-reference grid at y=0 */
function SubtleGrid() {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const lines: number[] = [];
    const size = 3;
    const step = 0.25;
    for (let i = -size; i <= size; i += step) {
      lines.push(-size, 0, i, size, 0, i);
      lines.push(i, 0, -size, i, 0, size);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    return g;
  }, []);

  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#2a3a4a" transparent opacity={0.2} depthWrite={false} />
    </lineSegments>
  );
}

export function AtlasEnvironment() {
  const { scene } = useThree();
  const bgTexRef = useRef<THREE.CanvasTexture | null>(null);

  // Set scene background to a dark gradient via a vertical gradient texture
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#1c2535');   // cool navy top
    grad.addColorStop(0.5, '#1a2230'); // mid slate
    grad.addColorStop(1, '#10151e');   // dark bottom
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2, 512);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    scene.background = tex;
    scene.fog = new THREE.FogExp2('#1a2230', 0.04);
    bgTexRef.current = tex;
    return () => {
      tex.dispose();
      bgTexRef.current = null;
    };
  }, [scene]);

  return (
    <>
      {/* Environment map — diffuse city HDRI for soft, even PBR reflections */}
      <Environment preset="city" background={false} environmentIntensity={0.4} />

      {/* --- Apple Vision Pro-style light rig --- */}
      {/* Key light — warm from upper-right, moderate intensity */}
      <directionalLight
        position={[4, 6, 3]}
        intensity={1.0}
        color="#fff5ee"
        castShadow={false}
      />
      {/* Fill light — cool from upper-left */}
      <directionalLight
        position={[-5, 4, -2]}
        intensity={0.8}
        color="#c8dcf8"
      />
      {/* Rim / back light — subtle cool accent */}
      <pointLight
        position={[-2, -3, -4]}
        intensity={0.6}
        color="#90caf9"
        distance={16}
        decay={2}
      />
      {/* Ambient fill — soft, avoids dark cavities */}
      <ambientLight intensity={0.35} color="#b0c4de" />
      {/* Hemisphere — brighter sky contribution */}
      <hemisphereLight
        args={['#3a5a8a', '#1a1a2a', 0.5]}
      />

      {/* Starfield — fewer, subtler, further away */}
      <Stars radius={8} depth={60} count={800} factor={1.5} fade speed={0.3} />

      {/* Ground-reference grid */}
      <SubtleGrid />

      {/* Subtle origin marker */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.003, 8, 8]} />
        <meshBasicMaterial color="#334455" />
      </mesh>

      {/* Axis lines */}
      <AxisLine start={[0, 0, 0]} end={[AXIS_LENGTH, 0, 0]} color="#ff6666" />
      <AxisLine start={[0, 0, 0]} end={[0, AXIS_LENGTH, 0]} color="#66ff66" />
      <AxisLine start={[0, 0, 0]} end={[0, 0, AXIS_LENGTH]} color="#6666ff" />

      {/* Axis labels */}
      <Text position={[AXIS_LENGTH + 0.08, 0, 0]} fontSize={0.06} color="#ff6666" anchorX="left" anchorY="middle">
        PC1
      </Text>
      <Text position={[0, AXIS_LENGTH + 0.08, 0]} fontSize={0.06} color="#66ff66" anchorX="center" anchorY="bottom">
        PC2
      </Text>
      <Text position={[0, 0, AXIS_LENGTH + 0.08]} fontSize={0.06} color="#6666ff" anchorX="center" anchorY="middle">
        PC3
      </Text>
    </>
  );
}
