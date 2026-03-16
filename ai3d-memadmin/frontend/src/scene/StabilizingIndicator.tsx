/**
 * Pulsing convergence-zone sphere rendered at the centroid of recent
 * trajectory points when the active pattern is "stabilizing".
 * Gives clear 3D spatial feedback beyond a text label.
 */
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Billboard, Text } from '@react-three/drei';
import type { TrajectorySegment, MemoryNode } from '../state/store';

interface Props {
  activeTrajectory: TrajectorySegment | null;
  nodes: Map<string, MemoryNode>;
}

export function StabilizingIndicator({ activeTrajectory, nodes }: Props) {
  const meshRef = useRef<THREE.Mesh>(null!);
  const ringRef = useRef<THREE.Mesh>(null!);

  const data = useMemo(() => {
    if (!activeTrajectory || activeTrajectory.pattern !== 'stabilizing') return null;
    const pts = activeTrajectory.points;
    if (pts.length < 2) return null;

    // Centroid of the last 5 points (or all if fewer)
    const recent = pts.slice(-5);
    const cx = recent.reduce((s, p) => {
      const live = nodes.get(p.node_id);
      return s + (live ? live.position_3d[0] : p.position_3d[0]);
    }, 0) / recent.length;
    const cy = recent.reduce((s, p) => {
      const live = nodes.get(p.node_id);
      return s + (live ? live.position_3d[1] : p.position_3d[1]);
    }, 0) / recent.length;
    const cz = recent.reduce((s, p) => {
      const live = nodes.get(p.node_id);
      return s + (live ? live.position_3d[2] : p.position_3d[2]);
    }, 0) / recent.length;

    // Radius = max distance from centroid to any recent point (clamped)
    const center = new THREE.Vector3(cx, cy, cz);
    const tmp = new THREE.Vector3();
    let maxDist = 0;
    for (const p of recent) {
      const live = nodes.get(p.node_id);
      const pos = live ? live.position_3d : p.position_3d;
      const d = center.distanceTo(tmp.fromArray(pos));
      if (d > maxDist) maxDist = d;
    }
    const radius = Math.max(0.04, Math.min(0.3, maxDist * 1.3));

    return { center: [cx, cy, cz] as [number, number, number], radius };
  }, [activeTrajectory, nodes]);

  // Animate pulse
  useFrame(({ clock }) => {
    if (!data) return;
    const t = clock.elapsedTime;
    const pulse = 1 + Math.sin(t * 3) * 0.15;
    if (meshRef.current) {
      meshRef.current.scale.setScalar(pulse);
      (meshRef.current.material as THREE.MeshStandardMaterial).opacity =
        0.08 + Math.sin(t * 3) * 0.04;
    }
    if (ringRef.current) {
      const ringPulse = 1 + Math.sin(t * 2) * 0.1;
      ringRef.current.scale.setScalar(ringPulse);
      ringRef.current.rotation.y = t * 0.5;
      ringRef.current.rotation.x = t * 0.3;
    }
  });

  if (!data) return null;

  return (
    <group position={data.center}>
      {/* Convergence sphere */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[data.radius, 24, 24]} />
        <meshStandardMaterial
          color="#66bb6a"
          emissive="#4caf50"
          emissiveIntensity={0.25}
          transparent
          opacity={0.1}
          roughness={0.1}
          metalness={0.0}
          depthWrite={false}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Orbiting ring */}
      <mesh ref={ringRef}>
        <torusGeometry args={[data.radius * 1.1, 0.003, 8, 48]} />
        <meshStandardMaterial
          color="#4caf50"
          emissive="#4caf50"
          emissiveIntensity={0.6}
          transparent
          opacity={0.5}
          roughness={0.3}
          metalness={0.2}
          depthWrite={false}
        />
      </mesh>

      {/* Floating label */}
      <Billboard follow>
        <Text
          position={[0, data.radius + 0.03, 0]}
          fontSize={0.018}
          color="#4caf50"
          anchorX="center"
          anchorY="bottom"
          outlineWidth={0.001}
          outlineColor="#000000"
        >
          converging
        </Text>
      </Billboard>
    </group>
  );
}
