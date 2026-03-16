/**
 * Semantic node rendered as a sphere (or image card) in 3D space.
 * Color-coded by cluster, always-visible labels, interaction on click.
 * Image nodes: sphere is invisible collider; thumbnail IS the node visual.
 * Selected nodes get celestial ring bands + crisp edge wireframe.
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
function displayLabel(label: string, maxChars = 28): string {
  const clean = label.replace(/^\[(user|agent)\]\s*/i, '');
  return clean.length > maxChars ? clean.slice(0, maxChars - 1) + '…' : clean;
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

  // Shared sphere geometry for wireframe edges
  const sphereGeo = useMemo(
    () => new THREE.SphereGeometry(radius, 32, 32),
    [radius],
  );
  // EdgesGeometry for crisp face wireframe
  const edgesGeo = useMemo(
    () => new THREE.EdgesGeometry(sphereGeo, 15),
    [sphereGeo],
  );
  useEffect(() => {
    return () => { edgesGeo.dispose(); };
  }, [edgesGeo]);

  // Brighter variant of cluster color for selection highlight
  const brightColor = useMemo(() => {
    const c = new THREE.Color(color);
    c.offsetHSL(0, 0.15, 0.25);
    return '#' + c.getHexString();
  }, [color]);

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
      {/* ── Celestial ring system (selected non-image nodes) ── */}
      {selected && !hasThumb && (
        <>
          {/* Primary orbital ring — tilted like Saturn */}
          <mesh ref={ringRef} rotation={[Math.PI * 0.4, 0.2, 0.1]}>
            <torusGeometry args={[radius * 3.2, 0.0015, 8, 64]} />
            <meshStandardMaterial
              color={brightColor}
              emissive={color}
              emissiveIntensity={1.2}
              transparent
              opacity={0.9 * timelineOpacity}
              roughness={0.1}
              metalness={0.4}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {/* Secondary ring — opposite tilt, thinner */}
          <mesh rotation={[Math.PI * 0.55, -0.3, 0.5]}>
            <torusGeometry args={[radius * 3.8, 0.001, 8, 64]} />
            <meshStandardMaterial
              color={brightColor}
              emissive={color}
              emissiveIntensity={0.8}
              transparent
              opacity={0.6 * timelineOpacity}
              roughness={0.1}
              metalness={0.3}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {/* Tertiary ring — equatorial, faint */}
          <mesh rotation={[Math.PI * 0.48, 0.6, -0.15]}>
            <torusGeometry args={[radius * 4.3, 0.0008, 8, 48]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive={color}
              emissiveIntensity={0.6}
              transparent
              opacity={0.35 * timelineOpacity}
              roughness={0.2}
              metalness={0.2}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {/* Inner glow halo */}
          <mesh scale={2.2}>
            <sphereGeometry args={[radius, 16, 16]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={0.6}
              transparent
              opacity={0.06 * timelineOpacity}
              roughness={0.5}
              metalness={0.0}
              depthWrite={false}
              side={THREE.BackSide}
            />
          </mesh>
        </>
      )}

      {/* Sphere: visible for non-image nodes, invisible collider for image nodes */}
      <mesh
        ref={meshRef}
        scale={hasThumb ? 1 : scale}
      >
        <sphereGeometry args={[hasThumb ? Math.max(thumbW, thumbH) * 1.5 : radius, 32, 32]} />
        <meshPhysicalMaterial
          color={selected ? brightColor : color}
          emissive={selected ? brightColor : color}
          emissiveIntensity={selected ? 0.6 : hovered ? 0.4 : 0.2}
          transparent={timelineOpacity < 0.99}
          opacity={hasThumb ? 0 : timelineOpacity}
          roughness={selected ? 0.15 : 0.2}
          metalness={selected ? 0.15 : 0.05}
          clearcoat={0.6}
          clearcoatRoughness={0.15}
          envMapIntensity={selected ? 1.0 : 0.6}
          side={THREE.FrontSide}
          depthWrite={!hasThumb}
          visible={!hasThumb}
        />
      </mesh>

      {/* Crisp wireframe edge overlay */}
      {!hasThumb && (
        <lineSegments
          geometry={edgesGeo}
          scale={hasThumb ? 1 : scale}
        >
          <lineBasicMaterial
            color={selected ? brightColor : color}
            transparent
            opacity={(selected ? 0.7 : hovered ? 0.35 : 0.12) * timelineOpacity}
            depthWrite={false}
          />
        </lineSegments>
      )}

      {/* Always-visible label (billboarded to face camera) */}
      {label && !isLandmark && (
        <Billboard follow lockX={false} lockY={false} lockZ={false}>
          <Text
            position={[0, (hasThumb ? thumbH * 1.5 : radius * 2.5) + 0.01, 0]}
            fontSize={selected ? 0.024 : hovered ? 0.019 : 0.014}
            color={selected ? '#ffffff' : hovered ? '#ffffff' : color}
            anchorX="center"
            anchorY="bottom"
            maxWidth={selected ? 0.65 : hovered ? 0.5 : 0.4}
            outlineWidth={selected ? 0.002 : 0.001}
            outlineColor={selected ? color : '#000000'}
            fillOpacity={timelineOpacity}
            strokeOpacity={timelineOpacity}
            fontWeight={selected ? 700 : 400}
            whiteSpace="nowrap"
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
          {/* Glowing colored border around image when selected */}
          {selected && (
            <>
              <mesh position={[0, 0, -0.001]} scale={imgScale * animatedScaleRef.current}>
                <planeGeometry args={[thumbW * 3 + 0.008, thumbH * 3 + 0.008]} />
                <meshStandardMaterial
                  color={brightColor}
                  emissive={color}
                  emissiveIntensity={0.6}
                  transparent
                  opacity={0.85 * timelineOpacity}
                  depthWrite={false}
                />
              </mesh>
              {/* Celestial ring for selected images */}
              <mesh ref={ringRef} rotation={[0.3, 0.1, 0.05]}>
                <torusGeometry args={[Math.max(thumbW, thumbH) * 2.5, 0.0015, 8, 64]} />
                <meshStandardMaterial
                  color={brightColor}
                  emissive={color}
                  emissiveIntensity={0.8}
                  transparent
                  opacity={0.7 * timelineOpacity}
                  roughness={0.1}
                  metalness={0.3}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </>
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

      {/* Annotation badge — hexagonal gem above the node */}
      {node.annotations && node.annotations.length > 0 && (
        <group position={[0, (hasThumb ? thumbH * 2 + 0.02 : radius * 3.5), 0]}>
          {/* Soft glow halo */}
          <mesh>
            <sphereGeometry args={[0.016, 16, 16]} />
            <meshStandardMaterial
              color="#ffab00"
              emissive="#ffab00"
              emissiveIntensity={0.6}
              transparent
              opacity={0.12 * timelineOpacity}
              depthWrite={false}
              side={THREE.BackSide}
            />
          </mesh>
          {/* Hexagonal prism gem */}
          <mesh rotation={[Math.PI / 2, 0, Math.PI / 6]}>
            <cylinderGeometry args={[0.006, 0.006, 0.003, 6]} />
            <meshPhysicalMaterial
              color="#ffab00"
              emissive="#ffab00"
              emissiveIntensity={0.5}
              metalness={0.6}
              roughness={0.15}
              clearcoat={1.0}
              clearcoatRoughness={0.05}
              transparent
              opacity={0.95 * timelineOpacity}
            />
          </mesh>
          {/* Hex outline ring */}
          <mesh rotation={[Math.PI / 2, 0, Math.PI / 6]}>
            <torusGeometry args={[0.008, 0.0006, 4, 6]} />
            <meshStandardMaterial
              color="#ffe082"
              emissive="#ffab00"
              emissiveIntensity={1.0}
              transparent
              opacity={0.7 * timelineOpacity}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Count label */}
          <Billboard follow lockX={false} lockY={false} lockZ={false}>
            <Text
              position={[0, 0, 0]}
              fontSize={0.006}
              color="#ffffff"
              anchorX="center"
              anchorY="middle"
              fillOpacity={timelineOpacity}
              fontWeight={700}
              outlineWidth={0.0005}
              outlineColor="#ffab00"
            >
              {node.annotations.length}
            </Text>
          </Billboard>
        </group>
      )}
    </group>
  );
}
