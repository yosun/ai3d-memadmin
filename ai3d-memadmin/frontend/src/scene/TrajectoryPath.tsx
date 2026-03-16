/**
 * Renders semantic trajectories as animated paths in 3D space.
 * Color-coded by pattern type with animated flow indicators.
 */
import { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAtlasStore } from '../state/store';
import type { TrajectorySegment } from '../state/store';

const PATTERN_COLORS: Record<string, THREE.Color> = {
  stabilizing: new THREE.Color('#4caf50'),
  exploring: new THREE.Color('#ff9800'),
  revisiting: new THREE.Color('#2196f3'),
  modality_transition: new THREE.Color('#e91e63'),
};

interface Props {
  segment: TrajectorySegment;
  active?: boolean;
  maxTimestamp?: number;
}

export function TrajectoryPath({ segment, active = false, maxTimestamp }: Props) {
  const lineRef = useRef<THREE.Line>(null!);
  const nodes = useAtlasStore((s) => s.nodes);

  // Clip trajectory points to the timeline cursor, using live node positions
  const clippedPoints = useMemo(() => {
    const pts = maxTimestamp != null
      ? segment.points.filter((p) => p.timestamp <= maxTimestamp)
      : segment.points;
    return pts.map((p) => {
      // Prefer current node position (may have been re-projected by atlas init or relabel)
      const liveNode = nodes.get(p.node_id);
      const pos = liveNode ? liveNode.position_3d : p.position_3d;
      return new THREE.Vector3(pos[0], pos[1], pos[2]);
    });
  }, [segment, maxTimestamp, nodes]);

  const lineObj = useMemo(() => {
    if (clippedPoints.length < 2) return null;
    const geo = new THREE.BufferGeometry().setFromPoints(clippedPoints);
    const col = PATTERN_COLORS[segment.pattern] || new THREE.Color('#888888');
    const mat = new THREE.LineDashedMaterial({
      color: col,
      transparent: true,
      opacity: active ? 0.5 : 0.15,
      linewidth: 1,
      dashSize: active ? 0.03 : 0.02,
      gapSize: active ? 0.01 : 0.02,
    });
    const obj = new THREE.Line(geo, mat);
    obj.computeLineDistances();
    return obj;
  }, [clippedPoints, segment.pattern, active]);

  // Dispose previous lineObj when memo rebuilds; dispose current on unmount
  const prevLineRef = useRef<THREE.Line | null>(null);
  useEffect(() => {
    const prev = prevLineRef.current;
    prevLineRef.current = lineObj;
    if (prev && prev !== lineObj) {
      prev.geometry.dispose();
      (prev.material as THREE.Material).dispose();
    }
    return () => {
      if (lineObj) {
        lineObj.geometry.dispose();
        (lineObj.material as THREE.Material).dispose();
      }
    };
  }, [lineObj]);

  // Animate active trajectory opacity
  useFrame(({ clock }) => {
    if (lineRef.current && active) {
      const mat = lineRef.current.material as THREE.LineBasicMaterial;
      mat.opacity = 0.5 + Math.sin(clock.elapsedTime * 3) * 0.3;
    }
  });

  if (!lineObj) return null;

  return <primitive ref={lineRef} object={lineObj} />;
}
