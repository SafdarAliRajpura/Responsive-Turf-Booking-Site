// Login / register backdrop: a low-poly neon ball with orbit rings, floating in stadium dust.
// The neon takes the colour of the field being typed in (`accent`) and the ball spins up on success (`celebrate`).
// Loaded on demand through <Lazy3D>, so three.js never ships to phones, tablets or reduced-motion users.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const DUST = 700;

function useDisposable(factory) {
    const value = useMemo(factory, []); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => () => value.dispose?.(), [value]);
    return value;
}

function Orbit({ radius, tilt, speed, color, dots = 3, accentRef }) {
    const group = useRef();
    const ring = useDisposable(() => new THREE.TorusGeometry(radius, 0.007, 8, 160));
    const dot = useDisposable(() => new THREE.SphereGeometry(0.05, 16, 16));
    const mat = useDisposable(() => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 }));
    const dotMat = useDisposable(() => new THREE.MeshBasicMaterial({ color }));
    useFrame((_, delta) => {
        if (group.current) group.current.rotation.z += speed * delta;
        if (accentRef) {
            mat.color.lerp(accentRef.current, Math.min(1, delta * 4));
            dotMat.color.copy(mat.color);
        }
    });
    return (
        <group rotation={tilt}>
            <group ref={group}>
                <mesh geometry={ring} material={mat} />
                {Array.from({ length: dots }, (_, i) => {
                    const a = (i / dots) * Math.PI * 2;
                    return <mesh key={i} geometry={dot} material={dotMat} position={[Math.cos(a) * radius, Math.sin(a) * radius, 0]} />;
                })}
            </group>
        </group>
    );
}

function Dust() {
    const ref = useRef();
    const positions = useMemo(() => {
        const p = new Float32Array(DUST * 3);
        for (let i = 0; i < DUST; i++) {
            const r = 4 + Math.random() * 6;
            const t = Math.random() * Math.PI * 2;
            const u = Math.random() * 2 - 1;
            const s = Math.sqrt(1 - u * u);
            p.set([r * s * Math.cos(t), r * u * 0.6, r * s * Math.sin(t)], i * 3);
        }
        return p;
    }, []);
    useFrame((_, delta) => { if (ref.current) ref.current.rotation.y += delta * 0.02; });
    return (
        <points ref={ref}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[positions, 3]} />
            </bufferGeometry>
            <pointsMaterial size={0.025} color="#94a3b8" transparent opacity={0.55} depthWrite={false} sizeAttenuation />
        </points>
    );
}

function Arena({ accent, celebrate }) {
    const ball = useRef();
    const { pointer } = useThree();
    const accentRef = useRef(new THREE.Color(accent));
    const spin = useRef(0.35);

    const ico = useDisposable(() => new THREE.IcosahedronGeometry(1.15, 1));
    const edges = useMemo(() => new THREE.EdgesGeometry(ico), [ico]);
    const bodyMat = useDisposable(() => new THREE.MeshStandardMaterial({ color: '#16213a', metalness: 0.2, roughness: 0.45, flatShading: true }));
    const edgeMat = useDisposable(() => new THREE.LineBasicMaterial({ color: accent }));
    const nodeMat = useDisposable(() => new THREE.PointsMaterial({ color: accent, size: 0.11, sizeAttenuation: true }));
    // Soft halo: a radial-gradient sprite tinted with the accent
    const glowTex = useDisposable(() => {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
    });
    const glowMat = useDisposable(() => new THREE.SpriteMaterial({ map: glowTex, color: accent, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }));
    useEffect(() => () => edges.dispose(), [edges]);

    useEffect(() => { accentRef.current.set(accent); }, [accent]);

    useFrame((state, delta) => {
        const dt = Math.min(delta, 0.05);
        const k = Math.min(1, dt * 4);
        edgeMat.color.lerp(accentRef.current, k);
        glowMat.color.copy(edgeMat.color);
        nodeMat.color.copy(edgeMat.color);
        spin.current += ((celebrate ? 7 : 0.35) - spin.current) * Math.min(1, dt * (celebrate ? 3 : 1.2));
        const b = ball.current;
        if (b) {
            b.rotation.y += spin.current * dt;
            b.rotation.x += (pointer.y * 0.35 - b.rotation.x) * k;
            b.position.y = 0.35 + Math.sin(state.clock.elapsedTime * 1.1) * 0.08;
        }
        state.camera.position.x += (pointer.x * 0.6 - state.camera.position.x) * Math.min(1, dt * 2);
        state.camera.lookAt(0, 0.2, 0);
    });

    return (
        <>
            <group ref={ball}>
                <mesh geometry={ico} material={bodyMat} />
                <lineSegments geometry={edges} material={edgeMat} />
                <points geometry={ico} material={nodeMat} />
                <sprite material={glowMat} scale={[5.2, 5.2, 1]} />
            </group>
            <group position={[0, 0.35, 0]}>
                <Orbit radius={1.95} tilt={[1.2, 0.2, 0]} speed={0.5} color={accent} accentRef={accentRef} />
                <Orbit radius={2.45} tilt={[1.45, -0.35, 0.3]} speed={-0.3} color="#00f3ff" dots={2} />
            </group>
            <Dust />
        </>
    );
}

export default function AuthScene({ accent = '#39ff14', celebrate = false }) {
    const wrap = useRef(null);
    const [visible, setVisible] = useState(true);
    useEffect(() => {
        const el = wrap.current;
        if (!el || !window.IntersectionObserver) return undefined;
        const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
        io.observe(el);
        return () => io.disconnect();
    }, []);

    return (
        <div ref={wrap} className="absolute inset-0" aria-hidden>
            <Canvas
                frameloop={visible ? 'always' : 'never'}
                dpr={[1, 1.75]}
                camera={{ position: [0, 0.9, 6.8], fov: 40 }}
                gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            >
                <fog attach="fog" args={['#020617', 7, 16]} />
                <hemisphereLight args={['#93c5fd', '#020617', 0.9]} />
                <pointLight position={[3, 3, 4]} intensity={40} color="#ffffff" distance={14} />
                <pointLight position={[-4, -1, 3]} intensity={10} color="#ff00ff" distance={12} />
                <Arena accent={accent} celebrate={celebrate} />
            </Canvas>
        </div>
    );
}
