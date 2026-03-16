/**
 * Semantic node rendered as a sphere (or image card) in 3D space.
 * Color-coded by cluster, always-visible labels, interaction on click.
 * Image nodes: sphere is invisible collider; thumbnail IS the node visual.
 * Selected nodes get a bold pulsing ring + glow.
 */
import { useRef, useState, useMemo, useEffect } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import * as THREE from 'three';
import type { MemoryNode } from '../state/store';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Semantic cluster palette — visually distinct colors for up to 12 clusters
const CLUSTER_COLORS = [
  '#4fc3f7', // cyan
  '#ff7043', // deep orange
  '#66bb6a', // green
  '#ab47bc', // purple
  '#ffa726', // amber
  '#ef5350', // red
  '#26c6da', // teal
  '#ec407a', // pink
  '#8d6e63', // brown
  '#78909c', // blue-gray
  '#d4e157', // lime
  '#7e57c2', // deep purple
];

function getNodeColor(node: MemoryNode): string {
  if (node.modality === 'landmark') return '#ffffff';
  if (node.modality === 'agent') return '#26c6da';
  if (node.cluster_id >= 0) return CLUSTER_COLORS[node.cluster_id % CLUSTER_COLORS.length];
  return '#4fc3f7';
}

/** Strip [user]/[agent] prefix from labels for cleaner display */
function displayLabel(label: string): string {
  return label.replace(/^\[(user|agent)\]\s*/i, '').slice(0, 40);
}

interface Props {
  node: MemoryNode;
  selected: boolean;
  onSelect: (id: string) => void;
  timelineOpacity?: number;
  timelineScale?: number;
  /** Origin position for playback animation (previous trajectory node). */
  entryPosition?: [number, number, number];
}

export function SemanticNode({ node, selected, onSelect, timelineOpacity = 1, timelineScale = 1, entryPosition }: Props) {
  const groupRef = useRef<THREE.Group>(null!);
  const meshRef = useRef<THREE.Mesh>(null!);
  const ringRef = useRef<THREE.Mesh>(null!);
  const [hovered, setHovered] = useState(false);
  const color = getNodeColor(node);
  const isLandmark = node.modality === 'landmark';
  const hasThumb = !!(node.metadata?.thumb_url);

  // Thumbnail texture with aspect-ratio tracking
  const thumbUrl = (node.metadata?.thumb_url as string) || '';
  const fullThumbUrl = thumbUrl ? `${API_BASE}${thumbUrl}` : '';
  const [thumbAspect, setThumbAspect] = useState(1);
  const thumbTex = useMemo(() => {
    if (!fullThumbUrl) return null;
    const tex = new THREE.TextureLoader().load(fullThumbUrl, (loaded) => {
      const img = loaded.image as HTMLImageElement;
      if (img.width && img.height) {
        setThumbAspect(img.width / img.height);
      }
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [fullThumbUrl]);

  // Dispose texture on unmount or when URL changes
  useEffect(() => {
    return () => { thumbTex?.dispose(); };
  }, [thumbTex]);

  const thumbH = 0.06;
  const thumbW = thumbH * thumbAspect;

  // Animated scale — spring toward target for smooth pop-in
  const animatedScaleRef = useRef(timelineScale < 0.01 ? 0 : 1);

  // Animated position — spring from entryPosition to final position
  const animPosRef = useRef<THREE.Vector3>(
    entryPosition
      ? new THREE.Vector3(...entryPosition)
      : new THREE.Vector3(...node.position_3d),
  );
  const finalPos = useMemo(() => new THREE.Vector3(...node.position_3d), [node.position_3d]);

  // Track previous timelineScale to detect "just appeared" (was 0 → now > 0)
  const prevScaleRef = useRef(timelineScale);
  useEffect(() => {
    // Node just became visible during playback — reset to entry position
    if (entryPosition && prevScaleRef.current < 0.01 && timelineScale > 0) {
      animPosRef.current.set(...entryPosition);
      animatedScaleRef.current = 0;
    }
    prevScaleRef.current = timelineScale;
  }, [entryPosition, timelineScale]);

  // Gentle floating animation + spring scale + position animation
  useFrame(({ clock }, delta) => {
    // Spring animation: lerp animatedScale toward timelineScale
    const target = timelineScale;
    const speed = 6;
    animatedScaleRef.current += (target - animatedScaleRef.current) * Math.min(1, speed * delta);
    if (Math.abs(animatedScaleRef.current - target) < 0.001) {
      animatedScaleRef.current = target;
    }

    // Position animation: lerp from entry toward final
    animPosRef.current.lerp(finalPos, Math.min(1, 4 * delta));

    // Apply to group
    if (groupRef.current) {
      groupRef.current.position.copy(animPosRef.current);
      // Gentle float
      if (!node.pinned) {
        groupRef.current.position.y +=
          Math.sin(clock.elapsedTime * 0.5 + node.position_3d[0] * 10) * 0.003;
      }
    }

    // Pulsing ring for selected node
    if (ringRef.current && selected) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 4) * 0.15;
      ringRef.current.scale.setScalar(pulse);
    }
  });

  const interactionScale = selected ? 1.8 : hovered ? 1.3 : 1.0;
  const scale = interactionScale * animatedScaleRef.current;
  const radius = isLandmark ? 0.012 : 0.02;
  const label = displayLabel(node.label);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(node.id);
  };

  // Image card size for selection visuals
  const imgScale = selected ? 1.4 : hovered ? 1.15 : 1.0;

  return (
    <group
      ref={groupRef}
      onClick={handleClick}
      onPointerOver={() => { setHovered(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = 'default'; }}
    >
      {/* Selection ring — scales to image card for image nodes */}
      {selected && (
        <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={
            hasThumb
              ? [Math.max(thumbW, thumbH) * 2, Math.max(thumbW, thumbH) * 2.4, 48]
              : [radius * 2.8, radius * 3.5, 48]
          } />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#ffffff"
            emissiveIntensity={1.5}
            transparent
            opacity={0.85 * timelineOpacity}
            roughness={0.2}
            metalness={0.3}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Outer glow sphere — only for non-image nodes */}
      {selected && !hasThumb && (
        <mesh scale={2.5}>
          <sphereGeometry args={[radius, 24, 24]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={1.2}
            transparent
            opacity={0.12 * timelineOpacity}
            roughness={0.5}
            metalness={0.0}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Sphere: visible for non-image nodes, invisible collider for image nodes */}
      <mesh
        ref={meshRef}
        scale={hasThumb ? 1 : scale}
      >
        <sphereGeometry args={[hasThumb ? Math.max(thumbW, thumbH) * 1.5 : radius, 32, 32]} />
        <meshPhysicalMaterial
          color={selected ? '#ffffff' : color}
          emissive={selected ? '#ffffff' : color}
          emissiveIntensity={selected ? 2.0 : hovered ? 0.8 : 0.3}
          transparent={timelineOpacity < 0.99}
          opacity={hasThumb ? 0 : timelineOpacity}
          roughness={0.05}
          metalness={0.05}
          clearcoat={1.0}
          clearcoatRoughness={0.05}
          transmission={0.3}
          thickness={0.4}
          ior={1.5}
          envMapIntensity={1.5}
          side={THREE.FrontSide}
          depthWrite={!hasThumb}
          visible={!hasThumb}
        />
      </mesh>

      {/* Always-visible label (billboarded to face camera) */}
      {label && !isLandmark && (
        <Billboard follow lockX={false} lockY={false} lockZ={false}>
          <Text
            position={[0, (hasThumb ? thumbH * 1.5 : radius * 2.5) + 0.01, 0]}
            fontSize={selected ? 0.026 : hovered ? 0.022 : 0.015}
            color={selected ? '#ffffff' : hovered ? '#ffffff' : color}
            anchorX="center"
            anchorY="bottom"
            maxWidth={0.4}
            outlineWidth={selected ? 0.002 : 0.001}
            outlineColor={selected ? color : '#000000'}
            fillOpacity={timelineOpacity}
            strokeOpacity={timelineOpacity}
            fontWeight={selected ? 700 : 400}
          >
            {label}
          </Text>
        </Billboard>
      )}

      {/* Image thumbnail — THE node visual for image nodes */}
      {thumbTex && (
        <Billboard follow lockX={false} lockY={false} lockZ={false}>
          <mesh
            position={[0, 0, 0]}
            scale={imgScale * animatedScaleRef.current}
          >
            <planeGeometry args={[thumbW * 3, thumbH * 3]} />
            <meshBasicMaterial
              map={thumbTex}
              transparent
              opacity={timelineOpacity}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Subtle colored border around image when selected */}
          {selected && (
            <mesh position={[0, 0, -0.001]}>
              <planeGeometry args={[thumbW * 3 + 0.008, thumbH * 3 + 0.008]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={0.8 * timelineOpacity}
              />
            </mesh>
          )}
        </Billboard>
      )}

      {/* Pin indicator */}
      {node.pinned && (
        <mesh position={[0, radius * 1.5, 0]}>
          <coneGeometry args={[0.004, 0.008, 4]} />
          <meshStandardMaterial color="#ffd700" emissive="#ffd700" emissiveIntensity={0.5} />
        </mesh>
      )}

      {/* Annotation indicator — amber diamond above the node */}
      {node.annotations && node.annotations.length > 0 && (
        <group position={[0, (hasThumb ? thumbH * 2 + 0.02 : radius * 3.5), 0]}>
          {/* Outer glow ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.008, 0.014, 6]} />
            <meshStandardMaterial
              color="#ffab00"
              emissive="#ffab00"
              emissiveIntensity={2.0}
              transparent
              opacity={0.5 * timelineOpacity}
              side={2}
              depthWrite={false}
            />
          </mesh>
          {/* Central diamond */}
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <octahedronGeometry args={[0.008, 0]} />
            <meshStandardMaterial
              color="#ffab00"
              emissive="#ffab00"
              emissiveIntensity={1.8}
              transparent
              opacity={0.95 * timelineOpacity}
            />
          </mesh>
          {/* Annotation count label */}
          <Billboard follow lockX={false} lockY={false} lockZ={false}>
            <Text
              position={[0.018, 0, 0]}
              fontSize={0.012}
              color="#ffab00"
              anchorX="left"
              anchorY="middle"
              fillOpacity={timelineOpacity}
              fontWeight={700}
            >
              {node.annotations.length}
            </Text>
          </Billboard>
        </group>
      )}
    </group>
  );
}
