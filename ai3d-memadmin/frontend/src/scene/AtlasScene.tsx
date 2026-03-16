/**
 * Main 3D scene – renders all nodes, trajectories, and landmarks.
 * Supports zoom-to-node when a node is selected via any UI surface.
 */
import { useRef, useEffect, useMemo } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { useAtlasStore } from '../state/store';
import { SemanticNode } from './SemanticNode';
import { TrajectoryPath } from './TrajectoryPath';
import { AtlasEnvironment } from './AtlasEnvironment';
import { SimilarityEdges } from './SimilarityEdges';
import { ClusterHulls } from './ClusterHulls';
import { StabilizingIndicator } from './StabilizingIndicator';

/**
 * Compute the timeline cutoff timestamp from the cursor position.
 * Uses EVENT-TIME: each node gets equal spacing on the timeline.
 * cursor=0 → show no nodes, cursor=1 → show all nodes.
 * Returns the timestamp of the nth event (where n = floor(cursor * count)).
 */
function useCutoffTimestamp(): number {
  const nodes = useAtlasStore((s) => s.nodes);
  const cursor = useAtlasStore((s) => s.timelineCursor);
  const sorted = useMemo(
    () =>
      Array.from(nodes.values())
        .map((n) => n.timestamp)
        .filter((t) => t > 0 && isFinite(t))
        .sort((a, b) => a - b),
    [nodes],
  );
  if (sorted.length === 0) return Infinity;
  if (cursor >= 1) return Infinity;
  // Index of the last visible event
  const idx = Math.floor(cursor * sorted.length);
  if (idx <= 0) return sorted[0] - 1; // cursor≈0 → nothing visible
  return sorted[Math.min(idx - 1, sorted.length - 1)];
}

/**
 * Inner component that animates the camera toward the selected node.
 * Lives inside <Canvas> so it can access useThree().
 * Uses focusVersion counter to trigger even when the same node is re-selected.
 * During timeline playback, auto-follows the latest visible node.
 */
function CameraFocuser({ controlsRef }: { controlsRef: React.RefObject<any> }) {
  const focusVersion = useAtlasStore((s) => s.focusVersion);
  const selectedNodeId = useAtlasStore((s) => s.selectedNodeId);
  const targetPos = useRef<THREE.Vector3 | null>(null);
  const animating = useRef(false);
  const progress = useRef(0);
  // Reusable Vector3 to avoid per-frame allocations
  const _tmpVec = useRef(new THREE.Vector3());

  useEffect(() => {
    if (!selectedNodeId || !focusVersion) {
      animating.current = false;
      targetPos.current = null;
      return;
    }
    // Read position directly from store at trigger time (don't subscribe to nodes)
    const node = useAtlasStore.getState().nodes.get(selectedNodeId);
    if (!node) return;
    targetPos.current = new THREE.Vector3(...node.position_3d);
    animating.current = true;
    progress.current = 0;
  }, [focusVersion, selectedNodeId]);

  // Memoize sorted timeline nodes to avoid sorting every frame
  const sortedNodesRef = useRef<{ id: string; position_3d: number[] }[]>([]);
  const prevNodeCountRef = useRef(0);
  const prevLeaderId = useRef<string | null>(null);

  useFrame(({ camera }) => {
    const controls = controlsRef.current;
    if (!controls) return;

    // --- Playback auto-follow ---
    const { timelinePlaying, nodes, timelineCursor } = useAtlasStore.getState();
    if (timelinePlaying && !animating.current) {
      // Rebuild sorted list only when node count changes
      if (nodes.size !== prevNodeCountRef.current) {
        prevNodeCountRef.current = nodes.size;
        sortedNodesRef.current = Array.from(nodes.values())
          .filter((n) => !n.hidden && n.timestamp > 0)
          .sort((a, b) => a.timestamp - b.timestamp);
      }
      const sorted = sortedNodesRef.current;
      if (sorted.length >= 2) {
        const idx = Math.min(
          Math.floor(timelineCursor * sorted.length) - 1,
          sorted.length - 1
        );
        if (idx >= 0) {
          const leader = sorted[idx];

          if (leader.id !== prevLeaderId.current) {
            prevLeaderId.current = leader.id;
            _tmpVec.current.fromArray(leader.position_3d);
            const target = controls.target as THREE.Vector3;
            target.lerp(_tmpVec.current, 0.08);
            controls.update();
          }
        }
      }
    }

    // --- Manual focus animation ---
    if (!animating.current || !targetPos.current) return;
    const target = controls.target as THREE.Vector3;
    progress.current += 0.02; // ~50 frames to complete

    const t = Math.min(progress.current, 1);
    // Smooth ease-out curve
    const eased = 1 - Math.pow(1 - t, 3);

    // Lerp OrbitControls target toward node position
    target.lerp(targetPos.current, eased * 0.15 + 0.05);

    // Move camera proportionally closer (reuse temp vector)
    const camDir = _tmpVec.current.subVectors(camera.position, target).normalize();
    const desiredDist = 0.35;
    const currentDist = camera.position.distanceTo(target);
    if (currentDist > desiredDist * 1.5) {
      camDir.multiplyScalar(desiredDist).add(target);
      camera.position.lerp(camDir, eased * 0.12 + 0.03);
    }

    controls.update();

    // Stop when close enough or animation complete
    if (target.distanceTo(targetPos.current) < 0.001 || t >= 1) {
      animating.current = false;
    }
  });

  return null;
}

function SceneContent() {
  const nodes = useAtlasStore((s) => s.nodes);
  const landmarks = useAtlasStore((s) => s.landmarks);
  const trajectorySegments = useAtlasStore((s) => s.trajectorySegments);
  const activeTrajectory = useAtlasStore((s) => s.activeTrajectory);
  const similarityEdges = useAtlasStore((s) => s.similarityEdges);
  const selectedNodeId = useAtlasStore((s) => s.selectedNodeId);
  const selectNode = useAtlasStore((s) => s.selectNode);
  const cutoff = useCutoffTimestamp();
  const controlsRef = useRef<any>(null);

  // Filter nodes by timeline cursor
  const visibleNodes = Array.from(nodes.values()).filter(
    (n) => !n.hidden && n.timestamp <= cutoff
  );

  // Compute opacity: nodes near the cutoff are fully opaque, older ones fade
  const timestamps = visibleNodes.map((n) => n.timestamp).filter((t) => t > 0);
  const tMin = timestamps.length > 0 ? Math.min(...timestamps) : 0;
  const tRange = (cutoff - tMin) || 1;

  // Build a lookup: nodeId → position of the previous trajectory node.
  // During playback, newly appearing nodes animate FROM that predecessor position.
  // Uses live node positions so entry animations stay correct after atlas re-projection.
  const entryPositions = useMemo(() => {
    const map = new Map<string, [number, number, number]>();
    const allSegments = activeTrajectory
      ? [...trajectorySegments, activeTrajectory]
      : trajectorySegments;
    for (const seg of allSegments) {
      for (let i = 1; i < seg.points.length; i++) {
        const prevPt = seg.points[i - 1];
        // Prefer live node position over stale trajectory snapshot
        const liveNode = nodes.get(prevPt.node_id);
        const pos = liveNode ? liveNode.position_3d : prevPt.position_3d;
        map.set(seg.points[i].node_id, pos as [number, number, number]);
      }
    }
    return map;
  }, [trajectorySegments, activeTrajectory, nodes]);

  return (
    <>
      <AtlasEnvironment />
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.05}
        minDistance={0.1}
        maxDistance={10}
        enablePan
      />

      <CameraFocuser controlsRef={controlsRef} />

      {/* Memory nodes — pop-in animation for nodes near cutoff */}
      {visibleNodes.map((node) => {
        // When cutoff is Infinity (cursor≥1) all nodes are fully visible
        const showAll = !isFinite(cutoff);
        // How recently this node appeared relative to cutoff
        const age = showAll ? 0 : (cutoff - node.timestamp) / tRange;
        // Scale: nodes at the very edge pop in from 0→1 over the first 15% of timeline range
        const popFraction = showAll ? 1 : Math.min(1, (cutoff - node.timestamp) / (tRange * 0.15 || 0.001));
        const timeScale = popFraction;
        // Opacity: newly appeared nodes are full, older ones stay nearly full (slight fade)
        const timeOpacity = showAll ? 1 : Math.max(0.4, 1 - age * 0.5);
        return (
          <SemanticNode
            key={node.id}
            node={node}
            selected={selectedNodeId === node.id}
            onSelect={selectNode}
            timelineOpacity={timeOpacity}
            timelineScale={timeScale}
            entryPosition={entryPositions.get(node.id)}
          />
        );
      })}

      {/* Landmarks (always visible) */}
      {landmarks.map((lm) => (
        <SemanticNode
          key={lm.id}
          node={lm}
          selected={false}
          onSelect={() => {}}
        />
      ))}

      {/* Completed trajectory segments — clipped to timeline */}
      {trajectorySegments.map((seg) => (
        <TrajectoryPath key={seg.id} segment={seg} maxTimestamp={cutoff} />
      ))}

      {/* Active trajectory */}
      {activeTrajectory && activeTrajectory.points.length >= 2 && (
        <TrajectoryPath segment={activeTrajectory} active maxTimestamp={cutoff} />
      )}

      {/* Similarity edges — only for visible nodes */}
      {similarityEdges.length > 0 && (
        <SimilarityEdges edges={similarityEdges} nodes={nodes} cutoff={cutoff} />
      )}

      {/* Cluster hulls — translucent volumes around semantic clusters */}
      {visibleNodes.length >= 4 && (
        <ClusterHulls nodes={visibleNodes} />
      )}

      {/* Stabilizing convergence visual — pulsing sphere at centroid */}
      <StabilizingIndicator activeTrajectory={activeTrajectory} nodes={nodes} />

      {/* Post-processing pipeline */}
      <EffectComposer multisampling={4}>
        <Bloom
          intensity={0.4}
          luminanceThreshold={0.5}
          luminanceSmoothing={0.4}
          mipmapBlur
        />
        <Vignette
          offset={0.5}
          darkness={0.25}
          blendFunction={BlendFunction.MULTIPLY}
        />
      </EffectComposer>
    </>
  );
}

export function AtlasScene() {
  const selectNode = useAtlasStore((s) => s.selectNode);

  return (
    <Canvas
      camera={{ position: [0.5, -0.3, 1.8], fov: 55, near: 0.001, far: 100 }}
      style={{ width: '100%', height: '100%' }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.8,
      }}
      dpr={[1, 2]}
      onPointerMissed={(e) => {
        // Only deselect when the click lands on the canvas, not on HTML overlays
        if ((e as PointerEvent).target instanceof HTMLCanvasElement) selectNode(null);
      }}
    >
      <SceneContent />
    </Canvas>
  );
}
