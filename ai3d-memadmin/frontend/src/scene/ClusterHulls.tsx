/**
 * Renders translucent convex hulls around nodes sharing the same cluster.
 * Uses ConvexGeometry from three/addons.
 */
import { useMemo, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import type { MemoryNode } from '../state/store';

const CLUSTER_HULL_COLORS = [
  '#4fc3f7', '#ff7043', '#66bb6a', '#ab47bc',
  '#ffa726', '#ef5350', '#26c6da', '#ec407a',
  '#8d6e63', '#78909c', '#d4e157', '#7e57c2',
];

interface Props {
  nodes: MemoryNode[];
}

export function ClusterHulls({ nodes }: Props) {
  const hulls = useMemo(() => {
    // Group nodes by cluster_id
    const groups = new Map<number, THREE.Vector3[]>();
    for (const n of nodes) {
      if (n.cluster_id < 0) continue;
      let arr = groups.get(n.cluster_id);
      if (!arr) {
        arr = [];
        groups.set(n.cluster_id, arr);
      }
      arr.push(new THREE.Vector3(...n.position_3d));
    }

    // Build convex hulls for clusters with ≥4 nodes (need 4 for a 3D hull)
    const result: { geometry: ConvexGeometry; color: string; key: number }[] = [];
    for (const [cid, pts] of groups) {
      if (pts.length < 4) continue;
      try {
        const geom = new ConvexGeometry(pts);
        result.push({
          geometry: geom,
          color: CLUSTER_HULL_COLORS[cid % CLUSTER_HULL_COLORS.length],
          key: cid,
        });
      } catch {
        // Degenerate hull (coplanar/collinear) — skip
      }
    }
    return result;
  }, [nodes]);

  // Dispose old hull geometries when memo rebuilds
  const prevHulls = useRef<{ geometry: ConvexGeometry }[]>([]);
  useEffect(() => {
    const old = prevHulls.current;
    prevHulls.current = hulls;
    return () => {
      old.forEach((h) => h.geometry.dispose());
    };
  }, [hulls]);

  // Dispose current hulls on unmount
  useEffect(() => {
    return () => {
      prevHulls.current.forEach((h) => h.geometry.dispose());
    };
  }, []);

  return (
    <group>
      {hulls.map((h) => (
        <mesh key={h.key} geometry={h.geometry}>
          <meshPhysicalMaterial
            color={h.color}
            emissive={h.color}
            emissiveIntensity={0.15}
            transparent
            opacity={0.12}
            roughness={0.1}
            metalness={0.0}
            clearcoat={0.5}
            clearcoatRoughness={0.2}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}
