// Tournaments hero: a gold trophy built from three.js primitives (no model file to download).
// It turns slowly, floats, leans toward the pointer and can be dragged to spin.
// Loaded on demand through <Lazy3D>, so three.js never ships to phones, tablets or reduced-motion users.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const AUTO_SPIN = 0.45; // radians per second when nobody is dragging
const SPARKS = 70;

// Soft round sprite for the sparkles and the light pool under the base
function radialTexture(inner, outer) {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

// Studio reflections so the gold reads as metal instead of flat yellow
function Environment() {
    const { gl, scene } = useThree();
    useEffect(() => {
        const pmrem = new THREE.PMREMGenerator(gl);
        const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environment = env;
        return () => {
            scene.environment = null;
            env.dispose();
            pmrem.dispose();
        };
    }, [gl, scene]);
    return null;
}

function useTrophyGeometry() {
    return useMemo(() => {
        // Stem and cup as one turned profile: foot, knot, neck, bowl, lip, then back down the inside
        const profile = [
            [0.0, -0.9], [0.4, -0.9], [0.38, -0.82], [0.17, -0.72], [0.11, -0.52], [0.1, -0.28],
            [0.15, -0.15], [0.27, -0.07], [0.22, 0.01], [0.17, 0.1],
            [0.3, 0.2], [0.55, 0.4], [0.72, 0.7], [0.8, 1.04], [0.83, 1.3], [0.88, 1.37], [0.8, 1.38],
            [0.75, 1.27], [0.7, 0.97], [0.55, 0.57], [0.22, 0.31], [0.0, 0.29]
        ].map(([x, y]) => new THREE.Vector2(x, y));
        const cup = new THREE.LatheGeometry(profile, 96);
        cup.computeVertexNormals();

        const handleCurve = (s) => new THREE.CatmullRomCurve3([
            [0.6, 0.47], [1.02, 0.58], [1.13, 0.93], [0.97, 1.2], [0.8, 1.22]
        ].map(([x, y]) => new THREE.Vector3(x * s, y, 0)));
        const handleR = new THREE.TubeGeometry(handleCurve(1), 48, 0.055, 14, false);
        const handleL = new THREE.TubeGeometry(handleCurve(-1), 48, 0.055, 14, false);

        const tier = new THREE.CylinderGeometry(0.56, 0.64, 0.2, 64);
        const plinth = new THREE.CylinderGeometry(0.78, 0.88, 0.38, 64);
        const band = new THREE.TorusGeometry(0.83, 0.025, 10, 96);
        const plate = new THREE.BoxGeometry(0.46, 0.13, 0.03);
        const star = (() => {
            const shape = new THREE.Shape();
            for (let i = 0; i < 10; i++) {
                const r = i % 2 ? 0.07 : 0.17;
                const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
                const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
                if (i) shape.lineTo(x, y); else shape.moveTo(x, y);
            }
            shape.closePath();
            return new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
        })();
        return { cup, handleR, handleL, tier, plinth, band, plate, star };
    }, []);
}

function Sparkles({ texture }) {
    const ref = useRef();
    const { positions, speeds } = useMemo(() => {
        const p = new Float32Array(SPARKS * 3);
        const s = new Float32Array(SPARKS);
        for (let i = 0; i < SPARKS; i++) {
            const a = Math.random() * Math.PI * 2;
            const r = 0.9 + Math.random() * 0.8;
            p.set([Math.cos(a) * r, -1.3 + Math.random() * 3.2, Math.sin(a) * r], i * 3);
            s[i] = 0.12 + Math.random() * 0.3;
        }
        return { positions: p, speeds: s };
    }, []);

    useFrame((_, delta) => {
        const attr = ref.current?.geometry.attributes.position;
        if (!attr) return;
        const arr = attr.array;
        for (let i = 0; i < SPARKS; i++) {
            arr[i * 3 + 1] += speeds[i] * Math.min(delta, 0.05);
            if (arr[i * 3 + 1] > 1.9) arr[i * 3 + 1] = -1.3;
        }
        attr.needsUpdate = true;
        ref.current.rotation.y += delta * 0.08;
    });

    return (
        <points ref={ref}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[positions, 3]} />
            </bufferGeometry>
            <pointsMaterial map={texture} size={0.07} color="#fde68a" transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
        </points>
    );
}

function Trophy({ drag }) {
    const group = useRef();
    const geo = useTrophyGeometry();
    const { pointer } = useThree();
    const gold = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#f6c445', metalness: 1, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.15, envMapIntensity: 1.25, side: THREE.DoubleSide }), []);
    const dark = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#0b1222', metalness: 0.5, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 }), []);
    const glow = useMemo(() => radialTexture('rgba(250,204,21,0.55)', 'rgba(250,204,21,0)'), []);
    const spark = useMemo(() => radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), []);

    useEffect(() => () => {
        Object.values(geo).forEach((g) => g.dispose());
        [gold, dark, glow, spark].forEach((m) => m.dispose());
    }, [geo, gold, dark, glow, spark]);

    useFrame((state, delta) => {
        const g = group.current;
        if (!g) return;
        const d = drag.current;
        const dt = Math.min(delta, 0.05);
        if (!d.active) d.velocity += (AUTO_SPIN - d.velocity) * Math.min(1, dt * 1.5); // ease back to the idle spin
        g.rotation.y += d.velocity * dt;
        g.rotation.x += ((d.active ? 0 : -pointer.y * 0.18) - g.rotation.x) * Math.min(1, dt * 4);
        g.rotation.z += ((d.active ? 0 : -pointer.x * 0.08) - g.rotation.z) * Math.min(1, dt * 4);
        g.position.y = Math.sin(state.clock.elapsedTime * 1.3) * 0.06;
    });

    return (
        <>
            <group ref={group} position={[0, 0, 0]}>
                <group position={[0, -0.12, 0]}>
                    <mesh geometry={geo.cup} material={gold} />
                    <mesh geometry={geo.handleR} material={gold} />
                    <mesh geometry={geo.handleL} material={gold} />
                    <mesh geometry={geo.star} material={gold} position={[0, 0.84, 0.765]} rotation={[-0.23, 0, 0]} />
                    <mesh geometry={geo.tier} material={gold} position={[0, -1.0, 0]} />
                    <mesh geometry={geo.plinth} material={dark} position={[0, -1.29, 0]} />
                    <mesh geometry={geo.band} material={gold} position={[0, -1.12, 0]} rotation={[Math.PI / 2, 0, 0]} />
                    <mesh geometry={geo.plate} material={gold} position={[0, -1.29, 0.84]} />
                </group>
            </group>
            <mesh position={[0, -1.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[3.4, 3.4]} />
                <meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
            <Sparkles texture={spark} />
        </>
    );
}

export default function TrophyScene() {
    const wrap = useRef(null);
    const drag = useRef({ active: false, x: 0, velocity: AUTO_SPIN, last: 0 });
    const [visible, setVisible] = useState(true);
    const [grabbing, setGrabbing] = useState(false);

    // Stop rendering while the hero is scrolled out of view
    useEffect(() => {
        const el = wrap.current;
        if (!el || !window.IntersectionObserver) return undefined;
        const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '100px' });
        io.observe(el);
        return () => io.disconnect();
    }, []);

    // Drag to spin; letting go keeps the momentum, which then eases back to the idle spin
    useEffect(() => {
        const move = (e) => {
            const d = drag.current;
            if (!d.active) return;
            const now = performance.now();
            const dt = Math.max(1, now - d.last) / 1000;
            d.velocity = THREE.MathUtils.clamp(((e.clientX - d.x) * 0.012) / dt, -14, 14);
            d.x = e.clientX;
            d.last = now;
        };
        const up = () => { drag.current.active = false; setGrabbing(false); };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
        return () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            window.removeEventListener('pointercancel', up);
        };
    }, []);

    return (
        <div
            ref={wrap}
            role="img"
            aria-label="Gold trophy turning slowly. Drag to spin it."
            onPointerDown={(e) => {
                Object.assign(drag.current, { active: true, x: e.clientX, last: performance.now(), velocity: 0 });
                setGrabbing(true);
            }}
            className={`absolute inset-0 touch-none select-none ${grabbing ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
            <Canvas
                frameloop={visible ? 'always' : 'never'}
                dpr={[1, 1.75]}
                camera={{ position: [0, -0.12, 5.9], fov: 34 }}
                gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
                aria-hidden
            >
                <Environment />
                <ambientLight intensity={0.25} />
                <directionalLight position={[2.5, 4, 3]} intensity={1.4} color="#fff7e0" />
                <pointLight position={[-3, 1.5, -2]} intensity={14} color="#ff00ff" distance={9} />
                <pointLight position={[3, 0.5, -2]} intensity={14} color="#00f3ff" distance={9} />
                <Trophy drag={drag} />
            </Canvas>
        </div>
    );
}
