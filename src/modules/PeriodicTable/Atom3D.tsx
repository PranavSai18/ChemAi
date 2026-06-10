import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sphere } from '@react-three/drei';
import * as THREE from 'three';

interface Atom3DProps {
  atomicNumber: number;
  colorHex: string;
}

export function Atom3D({ atomicNumber, colorHex }: Atom3DProps) {
  // Build electron shell configuration
  const shells = useMemo(() => {
    const caps = [2, 8, 8, 18, 18, 32];
    const config: number[] = [];
    let remaining = atomicNumber;
    for (const cap of caps) {
      if (remaining <= 0) break;
      const e = Math.min(remaining, cap);
      config.push(e);
      remaining -= e;
    }
    return config;
  }, [atomicNumber]);

  return (
    <group>
      <Float speed={1.8} rotationIntensity={0.3} floatIntensity={0.4}>

        {/* ── Nucleus ── */}
        <Sphere args={[0.5, 64, 64]} castShadow>
          <meshPhysicalMaterial
            color={colorHex}
            roughness={0.05}
            metalness={0.2}
            clearcoat={1}
            clearcoatRoughness={0.05}
            reflectivity={1}
            transmission={0.15}
            thickness={1}
            ior={1.6}
            envMapIntensity={2}
          />
        </Sphere>

        {/* Nucleus glow halo */}
        <Sphere args={[0.72, 32, 32]}>
          <meshBasicMaterial
            color={colorHex}
            transparent
            opacity={0.18}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </Sphere>

        {/* Nucleus glow sprite */}
        <NucleusGlow color={colorHex} />

        {/* ── Electron Shells ── */}
        {shells.map((electronCount, shellIndex) => (
          <ElectronShell
            key={shellIndex}
            shellIndex={shellIndex}
            electronCount={electronCount}
          />
        ))}
      </Float>

      {/* Background star points inside the canvas */}
      <SceneStars />
    </group>
  );
}

// ─── Nucleus Glow Sprite ─────────────────────────────────────────────────────
function NucleusGlow({ color }: { color: string }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    // Parse hex color to rgb
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    grad.addColorStop(0,   `rgba(${r},${g},${b},0.8)`);
    grad.addColorStop(0.4, `rgba(${r},${g},${b},0.3)`);
    grad.addColorStop(1,   `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, [color]);

  return (
    <sprite renderOrder={1}>
      <spriteMaterial
        map={tex}
        blending={THREE.AdditiveBlending}
        transparent
        depthWrite={false}
        opacity={0.9}
      />
      <primitive object={new THREE.Object3D()} />
    </sprite>
  );
}

// ─── Scene Stars ─────────────────────────────────────────────────────────────
function SceneStars() {
  const points = useMemo(() => {
    const pos = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * 40;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);

  return (
    <points geometry={points}>
      <pointsMaterial color="#aaccff" size={0.04} transparent opacity={0.7} sizeAttenuation />
    </points>
  );
}

// ─── Electron Shell ──────────────────────────────────────────────────────────
function ElectronShell({ shellIndex, electronCount }: { shellIndex: number; electronCount: number }) {
  const groupRef  = useRef<THREE.Group>(null);
  const ringRef   = useRef<THREE.Mesh>(null);
  const radius    = 1.15 + shellIndex * 0.85;
  // Each shell rotates at different speed on different axis combos
  const speedY = 0.018 / (shellIndex + 1);
  const speedX = 0.010 / (shellIndex + 1);
  const speedZ = 0.007 / (shellIndex + 1);

  // Fixed random tilt so each shell looks different
  const xRot = useMemo(() => (shellIndex * 1.3 + 0.4) % Math.PI, [shellIndex]);
  const yRot = useMemo(() => (shellIndex * 0.9 + 0.7) % Math.PI, [shellIndex]);

  // Electron positions around ring
  const electrons = useMemo(() => {
    return Array.from({ length: electronCount }, (_, i) => ({
      angle: (i / electronCount) * Math.PI * 2,
    }));
  }, [electronCount]);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y += speedY;
      groupRef.current.rotation.x += speedX;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += speedZ;
    }
  });

  return (
    <group rotation={[xRot, yRot, 0]}>
      {/* Orbit ring — TorusGeometry colored #00e5ff */}
      <mesh ref={ringRef}>
        <torusGeometry args={[radius, 0.025, 16, 120]} />
        <meshBasicMaterial
          color="#00e5ff"
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Rotating electrons */}
      <group ref={groupRef}>
        {electrons.map((e, i) => {
          const x = Math.cos(e.angle) * radius;
          const z = Math.sin(e.angle) * radius;
          return (
            <ElectronDot key={i} position={[x, 0, z]} />
          );
        })}
      </group>
    </group>
  );
}

// ─── Electron Dot with glow ──────────────────────────────────────────────────
function ElectronDot({ position }: { position: [number, number, number] }) {
  const glowTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0,   'rgba(0, 229, 255, 1)');
    grad.addColorStop(0.4, 'rgba(0, 229, 255, 0.5)');
    grad.addColorStop(1,   'rgba(0, 229, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);

  return (
    <group position={position}>
      {/* Core dot */}
      <mesh>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshStandardMaterial
          color="#00e5ff"
          emissive="#00e5ff"
          emissiveIntensity={2}
          roughness={0.1}
          metalness={0.5}
        />
      </mesh>
      {/* Glow halo sprite */}
      <sprite scale={[0.35, 0.35, 1]} renderOrder={2}>
        <spriteMaterial
          map={glowTex}
          blending={THREE.AdditiveBlending}
          transparent
          depthWrite={false}
          opacity={0.85}
        />
      </sprite>
    </group>
  );
}
