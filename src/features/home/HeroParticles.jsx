// Home hero: ~14k glowing particles that morph between sports (football, cricket, badminton, trophy).
// The cursor pushes particles aside, dragging spins the shape, a click bursts it apart.
// Every shape is generated here as a point cloud; one small shader does the morphing on the GPU.
// Loaded on demand through <Lazy3D>, so three.js never ships to phones or reduced-motion users.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ArrowRight } from 'lucide-react';

const COUNT = 14000;
const MORPH_SECONDS = 1.8;
const AUTOPLAY_MS = 6000;

// ---------- helpers ----------
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const rand = (a, b) => a + Math.random() * (b - a);
const randomDir = () => {
    const u = Math.random() * 2 - 1;
    const t = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    return [s * Math.cos(t), u, s * Math.sin(t)];
};
const rotZ = ([x, y, z], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
const rotX = ([x, y, z], a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];

// Fills COUNT points from weighted parts; each part's sampler returns [[x,y,z],[r,g,b]]
function build(parts) {
    const pos = new Float32Array(COUNT * 3);
    const col = new Float32Array(COUNT * 3);
    const total = parts.reduce((a, p) => a + p.share, 0);
    let i = 0;
    parts.forEach((part, k) => {
        const n = k === parts.length - 1 ? COUNT - i : Math.round((part.share / total) * COUNT);
        for (let j = 0; j < n && i < COUNT; j++, i++) {
            const [p, c] = part.sample(j / n);
            pos.set(p, i * 3);
            col.set(c, i * 3);
        }
    });
    // shuffle so a morph moves particles across the whole shape, not part-to-part
    for (let a = COUNT - 1; a > 0; a--) {
        const b = Math.floor(Math.random() * (a + 1));
        for (let k = 0; k < 3; k++) {
            [pos[a * 3 + k], pos[b * 3 + k]] = [pos[b * 3 + k], pos[a * 3 + k]];
            [col[a * 3 + k], col[b * 3 + k]] = [col[b * 3 + k], col[a * 3 + k]];
        }
    }
    return { pos, col };
}

// ---------- shapes ----------
const GREEN = hex('#39ff14');
const WHITE = hex('#e2e8f0');
const CYAN = hex('#00f3ff');
const PINK = hex('#ff2d75');
const AMBER = hex('#fbbf24');
const GOLD = hex('#facc15');

// Football: truncated icosahedron. Half the points trace the panel seams so the pattern reads clearly.
function football() {
    const p = (1 + Math.sqrt(5)) / 2;
    const ico = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]]
        .map((v) => new THREE.Vector3(...v));
    const hexes = [];
    const near = (u, v) => Math.abs(ico[u].distanceTo(ico[v]) - 2) < 1e-6;
    for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) {
        if (near(a, b) && near(b, c) && near(a, c)) hexes.push(ico[a].clone().add(ico[b]).add(ico[c]));
    }
    const faces = [...ico.map((v) => ({ n: v.normalize(), w: 1 / 2.32744, pent: true })), ...hexes.map((v) => ({ n: v.normalize(), w: 1 / 2.26728, pent: false }))];
    const classify = (d) => {
        let best = -Infinity;
        let second = -Infinity;
        let face = null;
        for (const f of faces) {
            const s = (d[0] * f.n.x + d[1] * f.n.y + d[2] * f.n.z) * f.w;
            if (s > best) { second = best; best = s; face = f; } else if (s > second) second = s;
        }
        return { edge: (best - second) / best, pent: face.pent };
    };
    const R = 2.05;
    return build([
        {
            share: 0.5,
            sample: () => {
                for (;;) {
                    const d = randomDir();
                    const { edge, pent } = classify(d);
                    if (edge < 0.008) return [d.map((v) => v * R), pent ? GREEN : WHITE];
                }
            }
        },
        {
            share: 0.5,
            sample: () => {
                const d = randomDir();
                const { pent } = classify(d);
                const r = R * rand(0.985, 1);
                return [d.map((v) => v * r), pent ? shade(GREEN, 0.85) : shade(WHITE, 0.35)];
            }
        }
    ]);
}

// Cricket: bat leaning across a ball with a stitched seam
function cricket() {
    const tilt = -0.42;
    const place = (pt) => {
        const q = rotZ(pt, tilt);
        return [q[0] - 0.45, q[1] + 0.05, q[2]];
    };
    const W = 0.66, H = 2.7, D = 0.18;
    const faceArea = [W * H, W * H, D * H, D * H, W * D, W * D];
    const totalArea = faceArea.reduce((a, b) => a + b, 0);
    const blade = () => {
        let r = Math.random() * totalArea;
        let f = 0;
        while (r > faceArea[f]) { r -= faceArea[f]; f++; }
        const u = rand(-0.5, 0.5);
        const v = rand(-0.5, 0.5);
        let pt;
        if (f < 2) pt = [u * W, v * H, (f ? 0.5 : -0.5) * D];
        else if (f < 4) pt = [(f === 3 ? 0.5 : -0.5) * W, v * H, u * D];
        else pt = [u * W, (f === 5 ? 0.5 : -0.5) * H, v * D];
        // the back of a bat bulges a little
        if (f === 0) pt[2] -= Math.cos(u * Math.PI) * 0.12;
        const glow = 0.3 + 0.25 * (1 - Math.abs(v));
        return [place([pt[0], pt[1] - 0.35, pt[2]]), shade(AMBER, glow)];
    };
    const handle = () => {
        const a = Math.random() * Math.PI * 2;
        const y = rand(1.0, 2.05);
        const grip = Math.sin(y * 40 + a) > 0.6 ? 0.7 : 0.35; // spiral grip
        return [place([Math.cos(a) * 0.1, y, Math.sin(a) * 0.1]), shade(WHITE, grip)];
    };
    const ballC = [1.45, -1.5, 0.6];
    const ball = (t) => {
        const seam = t < 0.18;
        let d = randomDir();
        if (seam) {
            const a = Math.random() * Math.PI * 2;
            const off = Math.random() < 0.5 ? -0.06 : 0.06;
            d = [Math.cos(a), off, Math.sin(a)];
        }
        const q = rotX(rotZ(d, 0.5), 0.4);
        return [[ballC[0] + q[0] * 0.5, ballC[1] + q[1] * 0.5, ballC[2] + q[2] * 0.5], seam ? shade(WHITE, 0.9) : shade(PINK, rand(0.6, 0.9))];
    };
    return build([{ share: 0.52, sample: blade }, { share: 0.1, sample: handle }, { share: 0.38, sample: ball }]);
}

// Badminton: strung racket and a shuttlecock
function badminton() {
    const rx = 0.95, ry = 1.25;
    const head = [-0.55, 0.55];
    const tilt = 0.38;
    const place = (pt) => {
        const q = rotZ(pt, tilt);
        return [q[0] + head[0], q[1] + head[1], q[2]];
    };
    const frame = () => {
        const a = Math.random() * Math.PI * 2;
        const b = Math.random() * Math.PI * 2;
        const tube = 0.06;
        return [place([Math.cos(a) * (rx + Math.cos(b) * tube), Math.sin(a) * (ry + Math.cos(b) * tube), Math.sin(b) * tube]), CYAN];
    };
    const strings = () => {
        const k = Math.floor(Math.random() * 13) - 6;
        if (Math.random() < 0.5) {
            const x = (k / 6.5) * rx;
            const h = ry * Math.sqrt(1 - (x / rx) ** 2);
            return [place([x, rand(-h, h), 0]), shade(WHITE, 0.6)];
        }
        const y = (k / 6.5) * ry;
        const w = rx * Math.sqrt(1 - (y / ry) ** 2);
        return [place([rand(-w, w), y, 0]), shade(WHITE, 0.6)];
    };
    const shaft = () => {
        const y = rand(-ry - 1.5, -ry);
        const thick = y < -ry - 1.0 ? 0.09 : 0.035;
        const a = Math.random() * Math.PI * 2;
        return [place([Math.cos(a) * thick, y, Math.sin(a) * thick]), y < -ry - 1.0 ? WHITE : CYAN];
    };
    // shuttlecock: cork at the bottom, feather skirt opening upwards
    const base = [1.3, -0.75, 0.5];
    const shuttle = (part) => () => {
        let pt;
        let c;
        if (part === 'cork') {
            const d = randomDir();
            pt = [d[0] * 0.26, -Math.abs(d[1]) * 0.26, d[2] * 0.26];
            c = WHITE;
        } else {
            const h = part === 'ring' ? (Math.random() < 0.5 ? 0.45 : 0.75) : rand(0, 1.05);
            const r = 0.24 + h * 0.5;
            const spines = 16;
            const a = part === 'spine' ? (Math.floor(Math.random() * spines) / spines) * Math.PI * 2 : Math.random() * Math.PI * 2;
            pt = [Math.cos(a) * r, h, Math.sin(a) * r];
            c = part === 'skirt' ? shade(CYAN, 0.45) : shade(WHITE, 0.9);
        }
        const q = rotZ(rotX(pt, 0.35), -0.6);
        return [[base[0] + q[0], base[1] + q[1], base[2] + q[2]], c];
    };
    return build([
        { share: 0.2, sample: frame }, { share: 0.22, sample: strings }, { share: 0.1, sample: shaft },
        { share: 0.1, sample: shuttle('cork') }, { share: 0.14, sample: shuttle('spine') },
        { share: 0.14, sample: shuttle('skirt') }, { share: 0.1, sample: shuttle('ring') }
    ]);
}

// Tournaments: a trophy cup
function trophy() {
    const light = (a) => 0.4 + 0.4 * Math.max(0, Math.cos(a - 0.9));
    const revolve = (y, r, k = 1) => {
        const a = Math.random() * Math.PI * 2;
        return [[Math.cos(a) * r, y, Math.sin(a) * r], shade(GOLD, light(a) * k)];
    };
    const cupR = (y) => 0.28 + 0.98 * Math.sqrt(Math.max(0, (y + 0.45) / 2.05));
    const plinth = () => {
        const s = rand(-1, 1);
        const side = Math.floor(Math.random() * 4);
        const h = rand(-2.15, -1.65);
        const w = 0.8;
        const pt = side === 0 ? [s * w, h, w] : side === 1 ? [s * w, h, -w] : side === 2 ? [w, h, s * w] : [-w, h, s * w];
        return [pt, shade(GOLD, 0.45)];
    };
    const stem = () => {
        const y = rand(-1.65, -0.45);
        const r = y < -1.4 ? 0.55 - (y + 1.65) * 1.6 : 0.16 + Math.abs(y + 0.95) * 0.12;
        return revolve(y, Math.max(r, 0.15), 0.85);
    };
    const cup = () => {
        const y = rand(-0.45, 1.6);
        return revolve(y, cupR(y));
    };
    const rim = () => revolve(1.6 + rand(-0.03, 0.03), cupR(1.6) + rand(-0.04, 0.04), 1.2);
    const handles = () => {
        const side = Math.random() < 0.5 ? -1 : 1;
        const a = rand(-Math.PI / 2, Math.PI / 2);
        const b = Math.random() * Math.PI * 2;
        const R = 0.5 + Math.cos(b) * 0.06;
        return [[side * (1.05 + Math.cos(a) * R), 0.85 + Math.sin(a) * R, Math.sin(b) * 0.06], shade(GOLD, 0.9)];
    };
    // an eight-ray twinkle above the cup: long rays on the diagonals, short ones straight
    const sparkle = () => {
        const ray = Math.floor(Math.random() * 8);
        const a = (ray / 8) * Math.PI * 2 + Math.PI / 4;
        const reach = ray % 2 ? 0.16 : 0.34;
        const t = Math.random() ** 1.6;
        const r = t * reach;
        return [[Math.cos(a) * r, 2.3 + Math.sin(a) * r, 0], shade(WHITE, 1.2 - t * 0.9)];
    };
    return build([
        { share: 0.12, sample: plinth }, { share: 0.1, sample: stem }, { share: 0.46, sample: cup },
        { share: 0.1, sample: rim }, { share: 0.17, sample: handles }, { share: 0.05, sample: sparkle }
    ]);
}

const SHAPES = [
    { key: 'football', label: 'Football', cta: 'Football venues', to: '/venues?sport=Football', make: football, accent: 'text-neon-green' },
    { key: 'cricket', label: 'Cricket', cta: 'Cricket venues', to: '/venues?sport=Cricket', make: cricket, accent: 'text-amber-300' },
    { key: 'badminton', label: 'Badminton', cta: 'Badminton courts', to: '/venues?sport=Badminton', make: badminton, accent: 'text-neon-blue' },
    { key: 'trophy', label: 'Tournaments', cta: 'Open tournaments', to: '/tournaments', make: trophy, accent: 'text-neon-yellow' }
];

// ---------- shader ----------
const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uProgress;
uniform float uSize;
uniform float uBurst;
uniform vec3 uMouse;
uniform float uMouseStrength;
attribute vec3 aStart;
attribute vec3 aColorStart;
attribute vec3 aColorEnd;
attribute float aRandom;
varying vec3 vColor;
varying float vGlow;

float easeInOut(float t) { return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0; }

void main() {
    // particles leave at slightly different times, which makes the morph feel like a swarm
    float p = easeInOut(clamp((uProgress - aRandom * 0.35) / 0.65, 0.0, 1.0));
    vec3 pos = mix(aStart, position, p);
    float mid = sin(p * 3.14159);
    pos += normalize(pos + vec3(0.0001)) * mid * (0.3 + aRandom * 0.7);
    // idle shimmer
    pos += 0.025 * vec3(sin(uTime * 1.3 + aRandom * 40.0), cos(uTime * 1.1 + aRandom * 31.0), sin(uTime * 0.9 + aRandom * 23.0));
    // click burst
    pos += normalize(pos + vec3(0.0001)) * uBurst * (0.5 + aRandom * 2.5);

    vec4 world = modelMatrix * vec4(pos, 1.0);
    vec3 away = world.xyz - uMouse;
    float dist = length(away.xy);
    float push = uMouseStrength * smoothstep(1.7, 0.0, dist);
    world.xyz += normalize(away + vec3(0.0001)) * push * 1.2;

    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.55 + aRandom * 0.9) / -mv.z;
    vGlow = push;
    // the far side of each shape recedes, which reads as depth
    float depth = 1.0 - 0.65 * smoothstep(6.6, 9.4, -mv.z);
    vColor = mix(aColorStart, aColorEnd, p) * depth;
}
`;

const fragmentShader = /* glsl */ `
varying vec3 vColor;
varying float vGlow;
void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor * (1.0 + vGlow * 1.8), a * 0.75);
}
`;

// replicates the shader's morph so a new morph can start from wherever particles are now
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function Particles({ shape, input }) {
    const { camera, size, gl } = useThree();
    const shapes = useMemo(() => SHAPES.map((s) => s.make()), []);
    const group = useRef();
    const progress = useRef(1);
    const current = useRef(shape);

    const { geometry, material } = useMemo(() => {
        const g = new THREE.BufferGeometry();
        const first = shapes[shape];
        const rnd = new Float32Array(COUNT);
        for (let i = 0; i < COUNT; i++) rnd[i] = Math.random();
        g.setAttribute('position', new THREE.BufferAttribute(first.pos.slice(), 3));
        g.setAttribute('aStart', new THREE.BufferAttribute(first.pos.slice(), 3));
        g.setAttribute('aColorStart', new THREE.BufferAttribute(first.col.slice(), 3));
        g.setAttribute('aColorEnd', new THREE.BufferAttribute(first.col.slice(), 3));
        g.setAttribute('aRandom', new THREE.BufferAttribute(rnd, 1));
        const m = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
                uTime: { value: 0 },
                uProgress: { value: 1 },
                uSize: { value: 70 },
                uBurst: { value: 0 },
                uMouse: { value: new THREE.Vector3(99, 99, 0) },
                uMouseStrength: { value: 0 }
            }
        });
        return { geometry: g, material: m };
        // the first shape only seeds the buffers; later changes go through the morph below
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [shapes]);

    useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);

    // start a morph: freeze where every particle is right now, then head for the new shape
    useEffect(() => {
        if (shape === current.current) return;
        const pos = geometry.attributes.position.array;
        const start = geometry.attributes.aStart.array;
        const cs = geometry.attributes.aColorStart.array;
        const ce = geometry.attributes.aColorEnd.array;
        const rnd = geometry.attributes.aRandom.array;
        const t = progress.current;
        for (let i = 0; i < COUNT; i++) {
            const p = easeInOut(Math.min(Math.max((t - rnd[i] * 0.35) / 0.65, 0), 1));
            for (let k = 0; k < 3; k++) {
                const j = i * 3 + k;
                start[j] += (pos[j] - start[j]) * p;
                cs[j] += (ce[j] - cs[j]) * p;
            }
        }
        const next = shapes[shape];
        pos.set(next.pos);
        ce.set(next.col);
        ['position', 'aStart', 'aColorStart', 'aColorEnd'].forEach((a) => { geometry.attributes[a].needsUpdate = true; });
        progress.current = 0;
        current.current = shape;
    }, [shape, shapes, geometry]);

    const ray = useMemo(() => new THREE.Raycaster(), []);
    const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
    const hit = useMemo(() => new THREE.Vector3(), []);
    const ndc = useMemo(() => new THREE.Vector2(), []);

    useFrame((state, dt) => {
        const u = material.uniforms;
        u.uTime.value = state.clock.elapsedTime;
        progress.current = Math.min(progress.current + dt / MORPH_SECONDS, 1);
        u.uProgress.value = progress.current;
        u.uBurst.value += (input.current.burst - u.uBurst.value) * (1 - Math.exp(-dt * 10));
        input.current.burst *= Math.exp(-dt * 3);
        u.uSize.value = 70 * gl.getPixelRatio() * Math.min(size.height / 760, 1.2);

        // sit right of the headline on wide screens
        const target = size.width > 1024 ? state.viewport.width * 0.2 : 0;
        group.current.position.x += (target - group.current.position.x) * (1 - Math.exp(-dt * 4));

        // spin: slow idle turn plus whatever the user dragged in
        const inp = input.current;
        inp.turn += inp.spin * dt;
        inp.spin *= Math.exp(-dt * 1.5);
        if (!inp.dragging) inp.turn *= Math.exp(-dt * 0.5);
        group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.55 + inp.turn;
        group.current.rotation.x += ((inp.inside ? inp.y * -0.25 : 0) - group.current.rotation.x) * (1 - Math.exp(-dt * 3));

        // cursor position on the z=0 plane for the push effect
        ndc.set(inp.x, -inp.y);
        ray.setFromCamera(ndc, camera);
        if (ray.ray.intersectPlane(plane, hit)) u.uMouse.value.copy(hit);
        u.uMouseStrength.value += ((inp.inside ? 1 : 0) - u.uMouseStrength.value) * (1 - Math.exp(-dt * 6));
    });

    return <points ref={group} geometry={geometry} material={material} frustumCulled={false} scale={0.84} position-y={0.2} />;
}

export default function HeroParticles() {
    const navigate = useNavigate();
    const wrapper = useRef(null);
    const input = useRef({ x: 0, y: 0, inside: false, spin: 0, turn: 0, dragging: false, burst: 0 });
    const drag = useRef(null);
    const pausedUntil = useRef(0);
    const [shape, setShape] = useState(0);
    const [visible, setVisible] = useState(true);
    const [ready, setReady] = useState(false);
    const [grabbing, setGrabbing] = useState(false);

    // pointer position relative to the hero (the headline sits on top of the canvas, so listen on window)
    useEffect(() => {
        const onMove = (e) => {
            const rect = wrapper.current?.getBoundingClientRect();
            if (!rect) return;
            const inp = input.current;
            inp.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            inp.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
            // no push while using the picker, so particles don't squash next to the buttons
            inp.inside = Math.abs(inp.x) <= 1 && Math.abs(inp.y) <= 1 && !e.target.closest?.('[data-no-push]');
            const d = drag.current;
            if (d) {
                const now = performance.now();
                const dts = Math.max((now - d.t) / 1000, 1 / 120);
                inp.spin = THREE.MathUtils.clamp(((e.clientX - d.x) / dts) * 0.004, -8, 8);
                d.moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y);
                drag.current = { ...d, x: e.clientX, y: e.clientY, t: now };
            }
        };
        const onUp = () => {
            const d = drag.current;
            if (d && d.moved < 6) input.current.burst = 1; // a click, not a drag
            drag.current = null;
            input.current.dragging = false;
            setGrabbing(false);
        };
        const onLeave = () => { input.current.inside = false; };
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerup', onUp);
        document.addEventListener('pointerleave', onLeave);
        return () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            document.removeEventListener('pointerleave', onLeave);
        };
    }, []);

    // pause rendering and autoplay while the hero is off screen
    useEffect(() => {
        const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '100px' });
        if (wrapper.current) io.observe(wrapper.current);
        return () => io.disconnect();
    }, []);

    useEffect(() => {
        if (!visible) return undefined;
        const id = setInterval(() => {
            if (performance.now() < pausedUntil.current || drag.current) return;
            setShape((s) => (s + 1) % SHAPES.length);
        }, AUTOPLAY_MS);
        return () => clearInterval(id);
    }, [visible]);

    const pick = (i) => {
        pausedUntil.current = performance.now() + 15000; // let people look at what they chose
        setShape(i);
    };

    const active = SHAPES[shape];

    return (
        <div ref={wrapper} className={`absolute inset-0 transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}>
            <div
                aria-hidden
                onPointerDown={(e) => {
                    drag.current = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
                    input.current.dragging = true;
                    setGrabbing(true);
                }}
                className={`absolute inset-0 touch-none select-none ${grabbing ? 'cursor-grabbing' : 'cursor-grab'}`}
            >
                <Canvas
                    onCreated={() => requestAnimationFrame(() => setReady(true))}
                    frameloop={visible ? 'always' : 'never'}
                    dpr={[1, 1.75]}
                    camera={{ position: [0, 0, 7.5], fov: 40 }}
                    gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
                >
                    <Particles shape={shape} input={input} />
                </Canvas>
            </div>

            {/* shape picker, bottom-right on desktop */}
            <div data-no-push className="absolute bottom-10 right-6 lg:right-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] flex flex-col items-end gap-3">
                <div role="tablist" aria-label="Choose a sport" className="flex gap-1 p-1 rounded-full bg-slate-950/60 backdrop-blur-xl border border-white/10">
                    {SHAPES.map((s, i) => (
                        <button
                            key={s.key}
                            role="tab"
                            aria-selected={i === shape}
                            onClick={() => pick(i)}
                            className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-colors ${i === shape ? 'bg-white text-black' : 'text-slate-400 hover:text-white'}`}
                        >
                            {s.label}
                        </button>
                    ))}
                </div>
                <button
                    onClick={() => navigate(active.to)}
                    className={`group flex items-center gap-2 text-xs font-black uppercase tracking-widest ${active.accent} hover:text-white transition-colors`}
                >
                    Explore {active.cta} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
                <p className="text-[10px] uppercase tracking-[0.25em] text-slate-400">Drag to spin · click to burst</p>
            </div>
        </div>
    );
}
