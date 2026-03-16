/**
 * Renders translucent lines between semantically similar nodes.
 * Line opacity scales with cosine similarity.
 * Each edge is drawn TWICE: a bright core line + a wider faint glow cylinder
 * so edges remain visible against complex 3D geometry.
 * Geometries are memoized and properly disposed to avoid WebGL leaks.
 */
import { useMemo, useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { SimilarityEdge, MemoryNode } from '../state/store';

interface Props {
  edges: SimilarityEdge[];
  nodes: Map<string, MemoryNode>;
  cutoff?: number;
}

interface EdgeData {
  geometry: THREE.BufferGeometry;
  glowGeometry: THREE.TubeGeometry;
  opacity: number;
  key: string;
}

/** Map similarity 0.70–1.0 → opacity 0.25–1.0 (visible across the full backend threshold). */
function edgeOpacity(similarity: number): number {
  return 0.25 + ((similarity - 0.70) / 0.30) * 0.75;
}

export function SimilarityEdges({ edges, nodes, cutoff }: Props) {
  const edgeData = useMemo<EdgeData[]>(() => {
    const result: EdgeData[] = [];
    for (const edge of edges) {
      const a = nodes.get(edge.source);
      const b = nodes.get(edge.target);
      if (!a || !b) continue;
      if (cutoff != null && (a.timestamp > cutoff || b.timestamp > cutoff)) continue;
      if (a.hidden || b.hidden) continue;

      const pA = new THREE.Vector3(...a.position_3d);
      const pB = new THREE.Vector3(...b.position_3d);

      // Core line (GL_LINES)
      const pts = new Float32Array([pA.x, pA.y, pA.z, pB.x, pB.y, pB.z]);
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(pts, 3));

      // Glow cylinder via TubeGeometry for thickness that doesn't depend on zoom
      const path = new THREE.LineCurve3(pA, pB);
      const glowGeom = new THREE.TubeGeometry(path, 1, 0.003, 4, false);

      result.push({
        geometry: geom,
        glowGeometry: glowGeom,
        opacity: edgeOpacity(edge.similarity),
        key: `${edge.source}_${edge.target}`,
      });
    }
    return result;
  }, [edges, nodes, cutoff]);

  // Dispose old geometries when the memo rebuilds or component unmounts
  const prevData = useRef<EdgeData[]>([]);
  useEffect(() => {
    const old = prevData.current;
    prevData.current = edgeData;
    // Dispose old data that was replaced
    if (old.length > 0 && old !== edgeData) {
      old.forEach((d) => { d.geometry.dispose(); d.glowGeometry.dispose(); });
    }
    return () => {
      // On unmount, dispose current data
      edgeData.forEach((d) => { d.geometry.dispose(); d.glowGeometry.dispose(); });
    };
  }, [edgeData]);

  return (
    <group>
      {edgeData.map((d) => (
        <group key={d.key}>
          {/* Core bright line */}
          <lineSegments geometry={d.geometry}>
            <lineBasicMaterial
              color="#88ccff"
              transparent
              opacity={Math.min(0.9, d.opacity)}
              depthWrite={false}
            />
          </lineSegments>
          {/* Glow tube — wider, softer, lit */}
          <mesh geometry={d.glowGeometry}>
            <meshStandardMaterial
              color="#aaddff"
              emissive="#88ccff"
              emissiveIntensity={0.5}
              transparent
              opacity={Math.min(0.25, d.opacity * 0.3)}
              roughness={0.2}
              metalness={0.0}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
