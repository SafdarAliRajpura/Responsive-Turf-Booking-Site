import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Crown, Check, X, Play, Square } from 'lucide-react';
import { buildMoveSteps, STEP_MS, GAP_MS } from '../patterns/movePlayback';

// Playback view: the pitch tips back like a broadcast camera and the tokens stand up on it
const TILT = 40;
const TILT_MS = 700;
const HOLD_MS = 1100;
const EASE = [0.4, 0, 0.2, 1];

const ROLE_COLORS = {
    // Football Roles
    GK: { bg: 'bg-amber-500', text: 'text-amber-400', border: 'border-amber-400/40', glow: 'shadow-[0_0_20px_rgba(245,158,11,0.35)]' },
    DEF: { bg: 'bg-sky-500', text: 'text-sky-400', border: 'border-sky-400/40', glow: 'shadow-[0_0_20px_rgba(14,165,233,0.35)]' },
    MID: { bg: 'bg-emerald-500', text: 'text-emerald-400', border: 'border-emerald-400/40', glow: 'shadow-[0_0_20px_rgba(16,185,129,0.35)]' },
    FWD: { bg: 'bg-rose-500', text: 'text-rose-400', border: 'border-rose-400/40', glow: 'shadow-[0_0_20px_rgba(244,63,94,0.35)]' },
    SUB: { bg: 'bg-slate-700', text: 'text-slate-400', border: 'border-slate-500/40', glow: 'shadow-none' },

    // Turf Box Cricket Roles
    WK: { bg: 'bg-amber-500', text: 'text-amber-400', border: 'border-amber-400/40', glow: 'shadow-[0_0_20px_rgba(245,158,11,0.35)]' },
    BAT: { bg: 'bg-orange-500', text: 'text-orange-400', border: 'border-orange-400/40', glow: 'shadow-[0_0_20px_rgba(249,115,22,0.35)]' },
    BOW: { bg: 'bg-sky-500', text: 'text-sky-400', border: 'border-sky-400/40', glow: 'shadow-[0_0_20px_rgba(14,165,233,0.35)]' },
    AR: { bg: 'bg-emerald-500', text: 'text-emerald-400', border: 'border-emerald-400/40', glow: 'shadow-[0_0_20px_rgba(16,185,129,0.35)]' }
};

export default function PitchCanvas({
    sport = 'Football',
    players,
    onPlayersChange,
    drawings,
    onDrawingsChange,
    activeTool,
    onActionCompleted
}) {
    const pitchRef = useRef(null);
    const [draggingPlayerId, setDraggingPlayerId] = useState(null);
    const [selectedPlayer, setSelectedPlayer] = useState(null);
    const [editForm, setEditForm] = useState({ name: '', number: '', role: 'MID', isCaptain: false });

    // Drag detection ref to differentiate click vs drag
    const dragStartPos = useRef(null);
    const hasDragged = useRef(false);

    // Drawing state
    const [isDrawing, setIsDrawing] = useState(false);
    const [currentStroke, setCurrentStroke] = useState([]);

    // Open Player Edit Modal (only if athlete was clicked, not dragged)
    const handlePlayerClick = (e, player) => {
        e.stopPropagation();
        if (activeTool !== 'select') return;
        if (hasDragged.current) {
            hasDragged.current = false;
            return;
        }

        // Align role with sport
        let currentRole = player.role;
        if (sport === 'Cricket' && !['WK', 'BAT', 'BOW', 'AR'].includes(currentRole)) {
            currentRole = 'AR';
        } else if (sport === 'Football' && !['GK', 'DEF', 'MID', 'FWD'].includes(currentRole)) {
            currentRole = 'MID';
        }

        setSelectedPlayer(player);
        setEditForm({
            name: player.name,
            number: player.number,
            role: currentRole,
            isCaptain: !!player.isCaptain
        });
    };

    const handleSavePlayerEdit = () => {
        if (!selectedPlayer) return;
        const parsedNumber = parseInt(editForm.number, 10);
        const updated = players.map(p => {
            if (p.id === selectedPlayer.id) {
                return {
                    ...p,
                    name: editForm.name.trim() || p.name,
                    number: !isNaN(parsedNumber) ? parsedNumber : p.number,
                    role: editForm.role,
                    isCaptain: editForm.isCaptain
                };
            }
            // If new captain set, clear previous captain
            if (editForm.isCaptain && p.id !== selectedPlayer.id) {
                return { ...p, isCaptain: false };
            }
            return p;
        });

        onPlayersChange(updated);
        setSelectedPlayer(null);
        if (onActionCompleted) onActionCompleted();
    };

    // Helper to extract normalized percentage coordinates from any pointer event
    const getPitchCoords = (e) => {
        if (!pitchRef.current) return null;
        const rect = pitchRef.current.getBoundingClientRect();
        const clientX = e.clientX ?? (e.touches && e.touches[0]?.clientX);
        const clientY = e.clientY ?? (e.touches && e.touches[0]?.clientY);
        if (clientX == null || clientY == null) return null;

        const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
        const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
        return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
    };

    // ----------------------------------------------------
    // PLAYER DRAG & DROP HANDLERS (When activeTool === 'select')
    // ----------------------------------------------------
    const handlePlayerPointerDown = (e, playerId) => {
        if (activeTool !== 'select') return;
        e.preventDefault();
        e.stopPropagation();
        dragStartPos.current = { 
            x: e.clientX ?? e.touches?.[0]?.clientX ?? 0, 
            y: e.clientY ?? e.touches?.[0]?.clientY ?? 0 
        };
        hasDragged.current = false;
        setDraggingPlayerId(playerId);
    };

    useEffect(() => {
        if (!draggingPlayerId) return;

        const handleGlobalPlayerMove = (e) => {
            const pt = getPitchCoords(e);
            if (!pt) return;

            // Check if pointer has moved enough to be counted as drag
            if (dragStartPos.current) {
                const clientX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
                const clientY = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
                const dist = Math.hypot(clientX - dragStartPos.current.x, clientY - dragStartPos.current.y);
                if (dist > 5) {
                    hasDragged.current = true;
                }
            }

            const x = Math.max(6, Math.min(94, pt.x));
            const y = Math.max(6, Math.min(94, pt.y));
            onPlayersChange(players.map(p => (p.id === draggingPlayerId ? { ...p, x, y } : p)));
        };

        const handleGlobalPlayerUp = () => {
            setDraggingPlayerId(null);
            dragStartPos.current = null;
            if (onActionCompleted) onActionCompleted();
        };

        window.addEventListener('pointermove', handleGlobalPlayerMove);
        window.addEventListener('pointerup', handleGlobalPlayerUp);
        return () => {
            window.removeEventListener('pointermove', handleGlobalPlayerMove);
            window.removeEventListener('pointerup', handleGlobalPlayerUp);
        };
    }, [draggingPlayerId, players, onPlayersChange, onActionCompleted]);

    // ----------------------------------------------------
    // TACTICAL DRAWING HANDLERS (When activeTool is Pass, Run, or Press)
    // ----------------------------------------------------
    const handleDrawStart = (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.target.setPointerCapture?.(e.pointerId);

        const pt = getPitchCoords(e);
        if (!pt) return;

        setIsDrawing(true);
        setCurrentStroke([pt, pt]);
    };

    const handleDrawMove = (e) => {
        if (!isDrawing) return;
        e.preventDefault();
        const pt = getPitchCoords(e);
        if (!pt) return;

        setCurrentStroke(prev => (prev.length > 0 ? [prev[0], pt] : [pt, pt]));
    };

    const handleDrawEnd = () => {
        if (!isDrawing) return;
        setIsDrawing(false);

        if (currentStroke.length >= 2) {
            const start = currentStroke[0];
            const end = currentStroke[1];
            const dist = Math.hypot(end.x - start.x, end.y - start.y);

            // Minimum 2.5% drag threshold to commit stroke
            if (dist > 2.5) {
                const newDrawing = {
                    id: 'd_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
                    tool: activeTool,
                    color: activeTool === 'pass' ? '#00F3FF' : activeTool === 'run' ? '#FACC15' : '#EF4444',
                    points: [start, end]
                };
                onDrawingsChange([...drawings, newDrawing]);
                if (onActionCompleted) onActionCompleted();
            }
        }
        setCurrentStroke([]);
    };


    // ----------------------------------------------------
    // MOVE PLAYBACK (tilted 3D pitch, tokens follow the arrows)
    // ----------------------------------------------------
    const reduce = useReducedMotion();
    const steps = useMemo(() => buildMoveSteps(players, drawings), [players, drawings]);
    // play: null when idle, otherwise { steps, step } where step -1 = tilting in, n = holding the final shape
    const [play, setPlay] = useState(null);
    const [in3d, setIn3d] = useState(false); // keeps 3D layering on until the pitch has fully settled back

    const stageRef = useRef(null);
    const startPlayback = () => {
        if (!steps.length) return;
        // Bring the pitch into view, centred in the space under the sticky header, so the move can be watched
        const stage = stageRef.current;
        if (stage) {
            const r = stage.getBoundingClientRect();
            const header = document.querySelector('.site-header')?.getBoundingClientRect().height || 72;
            const target = header + (window.innerHeight - header) / 2;
            window.scrollBy({ top: r.top + r.height / 2 - target, behavior: reduce ? 'auto' : 'smooth' });
        }
        setSelectedPlayer(null);
        setIsDrawing(false);
        setCurrentStroke([]);
        setIn3d(!reduce);
        setPlay({ steps, step: -1 });
    };
    const stopPlayback = () => setPlay(null);

    useEffect(() => {
        if (!play) return undefined;
        const n = play.steps.length;
        const current = play.steps[play.step];
        const wait = play.step === -1 ? (reduce ? 150 : TILT_MS)
            : play.step >= n ? HOLD_MS
            : (reduce ? 900 : STEP_MS[current.type] + GAP_MS);
        const id = setTimeout(() => {
            setPlay((p) => (!p ? p : p.step >= n ? null : { ...p, step: p.step + 1 }));
        }, wait);
        return () => clearTimeout(id);
    }, [play, reduce]);

    const playing = !!play;
    const tilted = playing && !reduce;
    const stepIndex = play ? Math.min(play.step, play.steps.length - 1) : -1;
    const activeStep = play && play.step >= 0 && play.step < play.steps.length ? play.steps[play.step] : null;
    const shownPositions = play && stepIndex >= 0 && play.step >= 0 ? play.steps[stepIndex].positions : null;
    const posOf = (p) => shownPositions?.[p.id] || p;
    const sizeClasses = sport === 'Cricket' ? 'max-w-2xl sm:max-w-3xl' : 'max-w-4xl';
    const stepCaption = !play ? '' : play.step < 0 ? 'Get ready' : play.step >= play.steps.length ? 'Move complete' : activeStep.label;

    return (
        <div className="relative w-full flex flex-col items-center select-none">
            {/* Playback controls */}
            <div className={`w-full ${sizeClasses} mb-3 flex items-center justify-between gap-3`}>
                <p className="text-[11px] font-bold text-slate-400 leading-snug">
                    {steps.length
                        ? <><span className="text-white">{steps.length}-step move ready.</span> Press play to watch it on a tilted pitch.</>
                        : 'Draw a run or pass arrow from a player, then press play to watch the move.'}
                </p>
                <button
                    type="button"
                    onClick={playing ? stopPlayback : startPlayback}
                    disabled={!playing && !steps.length}
                    aria-pressed={playing}
                    className={`shrink-0 px-4 py-2.5 rounded-xl font-black text-[11px] uppercase tracking-wider flex items-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${playing ? 'bg-white/10 text-white border border-white/20 hover:bg-white/20' : 'bg-neon-green text-black hover:bg-neon-green/90 shadow-[0_0_18px_rgba(57,255,20,0.3)]'}`}
                >
                    {playing ? <><Square className="w-3.5 h-3.5 fill-current" /> Stop</> : <><Play className="w-3.5 h-3.5 fill-current" /> Play move</>}
                </button>
            </div>
            <p className="sr-only" aria-live="polite">{stepCaption}</p>

            {/* Main Stadium Pitch Canvas Container */}
            <div className={`relative w-full ${sizeClasses} flex justify-center`} ref={stageRef} style={{ perspective: 1400, perspectiveOrigin: '50% 50%' }}>
                {/* Step caption: a broadcast lower-third pinned to the bottom of the screen, with its own Stop.
                    Portalled to <body>, because the 3D perspective on this wrapper would trap position: fixed. */}
                {createPortal(<AnimatePresence>
                    {playing && (
                        <div className="fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4 pointer-events-none">
                            <motion.div
                                key="caption"
                                data-testid="move-caption"
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 16 }}
                                className="max-w-full flex items-stretch rounded-xl overflow-hidden border border-white/15 bg-slate-950/95 shadow-[0_12px_40px_rgba(0,0,0,0.6)] pointer-events-auto"
                            >
                                <span className="px-2.5 py-2 bg-neon-green text-black text-[10px] font-black uppercase tracking-widest whitespace-nowrap flex items-center">
                                    {play.step < 0 ? 'Kick-off' : `Step ${Math.min(play.step + 1, play.steps.length)}/${play.steps.length}`}
                                </span>
                                <span className="px-3 py-2 text-[11px] font-black uppercase italic text-white truncate flex items-center">{stepCaption}</span>
                                <button
                                    type="button"
                                    onClick={stopPlayback}
                                    aria-label="Stop playback"
                                    className="px-3 border-l border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                                >
                                    <Square className="w-3 h-3 fill-current" aria-hidden />
                                </button>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>, document.body)}

                <motion.div
                    ref={pitchRef}
                    data-testid="pitch"
                    animate={tilted ? { rotateX: TILT, scale: 0.84, y: '-9%' } : { rotateX: 0, scale: 1, y: '0%' }}
                    transition={{ duration: TILT_MS / 1000, ease: EASE }}
                    onAnimationComplete={() => { if (!tilted) setIn3d(false); }}
                    style={{ transformStyle: in3d ? 'preserve-3d' : 'flat', transformOrigin: '50% 50%' }}
                    className={`keep-dark relative w-full ${sport === 'Cricket' ? 'aspect-square' : 'aspect-[3/4] sm:aspect-[4/5] md:aspect-[3/4]'} rounded-[2.5rem] border-2 border-emerald-500/20 shadow-[0_20px_80px_rgba(0,0,0,0.8)]`}
                >
                {/* Ground: grass, markings and arrows, clipped to the rounded pitch */}
                <div className="absolute inset-0 rounded-[2.4rem] overflow-hidden bg-gradient-to-b from-slate-950 via-emerald-950/40 to-slate-950 shadow-[inset_0_0_100px_rgba(16,185,129,0.08)] pointer-events-none">
                    {/* Synthetic Grass Alternating Stripes */}
                    <div className="absolute inset-0 flex flex-col opacity-40">
                        {[...Array(10)].map((_, i) => (
                            <div
                                key={i}
                                className={`flex-1 w-full ${i % 2 === 0 ? 'bg-emerald-900/10' : 'bg-emerald-800/20'}`}
                            />
                        ))}
                    </div>

                    {/* Floodlight Lighting Vignette */}
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent via-slate-950/30 to-slate-950/90" />

                    {/* SVG Pitch Markings (Sport Adaptive: Square Turf Box Cricket vs Rectangular Football) */}
                    {sport === 'Cricket' ? (
                        <svg className="absolute inset-0 w-full h-full pointer-events-none stroke-white/25" strokeWidth="2" fill="none">
                            {/* Square Outer Cage Boundary */}
                            <rect x="5%" y="5%" width="90%" height="90%" rx="16" />

                            {/* Inner Netting Cage Mesh Border */}
                            <rect x="7.5%" y="7.5%" width="85%" height="85%" rx="12" strokeDasharray="3 3" strokeOpacity="0.35" />

                            {/* Inner 30-Yard Circle (Fielding Restriction Ring) */}
                            <circle cx="50%" cy="50%" r="35%" strokeDasharray="6 4" strokeOpacity="0.4" />

                            {/* Central Turf Cricket Pitch Strip (22 Yards) */}
                            <rect x="42%" y="22%" width="16%" height="56%" rx="6" fill="rgba(16, 185, 129, 0.08)" stroke="rgba(255, 255, 255, 0.35)" strokeWidth="1.5" />
                            <line x1="42%" y1="50%" x2="58%" y2="50%" strokeDasharray="2 2" stroke="rgba(255, 255, 255, 0.2)" />

                            {/* STRIKER END (Top Creases & Wickets) */}
                            {/* Popping Crease */}
                            <line x1="36%" y1="28%" x2="64%" y2="28%" stroke="white" strokeWidth="2" strokeOpacity="0.75" />
                            {/* Bowling Crease */}
                            <line x1="42%" y1="24%" x2="58%" y2="24%" stroke="white" strokeWidth="1.5" strokeOpacity="0.5" />
                            {/* Return Creases */}
                            <line x1="38%" y1="22%" x2="38%" y2="30%" stroke="white" strokeWidth="1.5" strokeOpacity="0.4" />
                            <line x1="62%" y1="22%" x2="62%" y2="30%" stroke="white" strokeWidth="1.5" strokeOpacity="0.4" />
                            {/* 3 Stumps & Bails */}
                            <circle cx="48%" cy="24%" r="3.5" fill="#F59E0B" stroke="#F59E0B" />
                            <circle cx="50%" cy="24%" r="3.5" fill="#F59E0B" stroke="#F59E0B" />
                            <circle cx="52%" cy="24%" r="3.5" fill="#F59E0B" stroke="#F59E0B" />
                            <line x1="46.5%" y1="24%" x2="53.5%" y2="24%" stroke="#FDE68A" strokeWidth="2" />

                            {/* BOWLER END (Bottom Creases & Wickets) */}
                            {/* Popping Crease */}
                            <line x1="36%" y1="72%" x2="64%" y2="72%" stroke="white" strokeWidth="2" strokeOpacity="0.75" />
                            {/* Bowling Crease */}
                            <line x1="42%" y1="76%" x2="58%" y2="76%" stroke="white" strokeWidth="1.5" strokeOpacity="0.5" />
                            {/* Return Creases */}
                            <line x1="38%" y1="70%" x2="38%" y2="78%" stroke="white" strokeWidth="1.5" strokeOpacity="0.4" />
                            <line x1="62%" y1="70%" x2="62%" y2="78%" stroke="white" strokeWidth="1.5" strokeOpacity="0.4" />
                            {/* 3 Stumps & Bails */}
                            <circle cx="48%" cy="76%" r="3.5" fill="#F59E0B" stroke="#F59E0B" />
                            <circle cx="50%" cy="76%" r="3.5" fill="#F59E0B" stroke="#F59E0B" />
                            <circle cx="52%" cy="76%" r="3.5" fill="#F59E0B" stroke="#F59E0B" />
                            <line x1="46.5%" y1="76%" x2="53.5%" y2="76%" stroke="#FDE68A" strokeWidth="2" />

                            {/* Side Netting Labels */}
                            <text x="12%" y="51%" fill="rgba(255,255,255,0.2)" fontSize="9" fontWeight="900" letterSpacing="0.2em" stroke="none">OFF SIDE</text>
                            <text x="76%" y="51%" fill="rgba(255,255,255,0.2)" fontSize="9" fontWeight="900" letterSpacing="0.2em" stroke="none">LEG SIDE</text>
                            <text x="50%" y="51%" fill="rgba(255,255,255,0.12)" fontSize="10" fontWeight="900" textAnchor="middle" letterSpacing="0.25em" stroke="none">BOX TURF CAGE</text>
                        </svg>
                    ) : (
                        <svg className="absolute inset-0 w-full h-full pointer-events-none stroke-white/25" strokeWidth="2" fill="none">
                            {/* Outer Boundary */}
                            <rect x="5%" y="4%" width="90%" height="92%" rx="16" />

                            {/* Halfway Line */}
                            <line x1="5%" y1="50%" x2="95%" y2="50%" strokeDasharray="4 4" />

                            {/* Center Circle & Center Spot */}
                            <circle cx="50%" cy="50%" r="14%" />
                            <circle cx="50%" cy="50%" r="1%" fill="white" fillOpacity="0.4" />

                            {/* Top Goal Box (Opponent Goal) */}
                            <rect x="25%" y="4%" width="50%" height="16%" />
                            <rect x="36%" y="4%" width="28%" height="7%" />
                            <circle cx="50%" cy="14%" r="1%" fill="white" fillOpacity="0.4" />
                            <svg x="0" y="0" width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" overflow="visible"><path d="M 40 20 A 10 10 0 0 0 60 20" vectorEffect="non-scaling-stroke" /></svg>

                            {/* Bottom Goal Box (Our Goal) */}
                            <rect x="25%" y="80%" width="50%" height="16%" />
                            <rect x="36%" y="89%" width="28%" height="7%" />
                            <circle cx="50%" cy="86%" r="1%" fill="white" fillOpacity="0.4" />
                            <svg x="0" y="0" width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" overflow="visible"><path d="M 40 80 A 10 10 0 0 1 60 80" vectorEffect="non-scaling-stroke" /></svg>

                            {/* Corner Arcs (0-100 viewBox; path data cannot use %) */}
                            <svg x="0" y="0" width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" overflow="visible"><path d="M 5 7 A 3 3 0 0 0 8 4" vectorEffect="non-scaling-stroke" />
                            <path d="M 95 7 A 3 3 0 0 1 92 4" vectorEffect="non-scaling-stroke" />
                            <path d="M 5 93 A 3 3 0 0 1 8 96" vectorEffect="non-scaling-stroke" />
                            <path d="M 95 93 A 3 3 0 0 0 92 96" vectorEffect="non-scaling-stroke" /></svg>
                        </svg>
                    )}

                    {/* SVG Tactical Drawing Strokes Layer */}
                    <svg className="absolute inset-0 w-full h-full z-10">
                        <defs>
                            <marker id="arrow-pass" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                                <path d="M 0 1 L 9 5 L 0 9 z" fill="#00F3FF" />
                            </marker>
                            <marker id="arrow-run" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                                <path d="M 0 1 L 9 5 L 0 9 z" fill="#FACC15" />
                            </marker>
                        </defs>

                        {/* Completed Stored Strokes (during playback the current one is lit, the rest fade) */}
                        {drawings.map((draw) => {
                            if (!draw.points || draw.points.length < 2) return null;
                            const first = draw.points[0];
                            const last = draw.points[draw.points.length - 1];
                            const lit = activeStep?.id === draw.id;
                            const opacity = playing && !lit ? 0.25 : 1;

                            if (draw.tool === 'press') {
                                const radius = Math.hypot(last.x - first.x, last.y - first.y);
                                return (
                                    <circle
                                        key={draw.id}
                                        data-drawing={draw.id}
                                        cx={`${first.x}%`}
                                        cy={`${first.y}%`}
                                        r={`${Math.max(3, radius)}%`}
                                        fill="rgba(239,68,68,0.22)"
                                        stroke="#EF4444"
                                        strokeWidth="2.5"
                                        strokeDasharray="4 3"
                                        opacity={opacity}
                                        className={lit && !reduce ? 'tactic-press-pulse' : undefined}
                                        style={{ filter: 'drop-shadow(0 0 8px rgba(239,68,68,0.5))', transition: 'opacity 300ms' }}
                                    />
                                );
                            }

                            return (
                                <line
                                    key={draw.id}
                                    data-drawing={draw.id}
                                    x1={`${first.x}%`}
                                    y1={`${first.y}%`}
                                    x2={`${last.x}%`}
                                    y2={`${last.y}%`}
                                    stroke={draw.color}
                                    strokeWidth={lit ? 5 : 3.5}
                                    strokeLinecap="round"
                                    strokeDasharray={draw.tool === 'run' ? '6 4' : 'none'}
                                    markerEnd={draw.tool === 'run' ? 'url(#arrow-run)' : 'url(#arrow-pass)'}
                                    opacity={opacity}
                                    className={lit && draw.tool === 'run' && !reduce ? 'tactic-run-flow' : undefined}
                                    style={{ filter: `drop-shadow(0 0 ${lit ? 14 : 8}px ${draw.color})`, transition: 'opacity 300ms' }}
                                />
                            );
                        })}

                        {/* Live In-Progress Stroke */}
                        {isDrawing && currentStroke.length >= 2 && (
                            activeTool === 'press' ? (
                                <circle
                                    cx={`${currentStroke[0].x}%`}
                                    cy={`${currentStroke[0].y}%`}
                                    r={`${Math.max(3, Math.hypot(currentStroke[1].x - currentStroke[0].x, currentStroke[1].y - currentStroke[0].y))}%`}
                                    fill="rgba(239,68,68,0.25)"
                                    stroke="#EF4444"
                                    strokeWidth="2.5"
                                    strokeDasharray="4 3"
                                    style={{ filter: 'drop-shadow(0 0 10px rgba(239,68,68,0.7))' }}
                                />
                            ) : (
                                <line
                                    x1={`${currentStroke[0].x}%`}
                                    y1={`${currentStroke[0].y}%`}
                                    x2={`${currentStroke[1].x}%`}
                                    y2={`${currentStroke[1].y}%`}
                                    stroke={activeTool === 'pass' ? '#00F3FF' : '#FACC15'}
                                    strokeWidth="4"
                                    strokeLinecap="round"
                                    strokeDasharray={activeTool === 'run' ? '6 4' : 'none'}
                                    markerEnd={activeTool === 'run' ? 'url(#arrow-run)' : 'url(#arrow-pass)'}
                                    style={{ filter: `drop-shadow(0 0 12px ${activeTool === 'pass' ? '#00F3FF' : '#FACC15'})` }}
                                />
                            )
                        )}
                    </svg>
                </div>

                {/* Interactive Tactical Drawing Canvas Overlay (Active when tool is Pass, Run, or Press) */}
                {activeTool !== 'select' && !playing && (
                    <div
                        className="absolute inset-0 z-40 cursor-crosshair touch-none"
                        onPointerDown={handleDrawStart}
                        onPointerMove={handleDrawMove}
                        onPointerUp={handleDrawEnd}
                        onPointerCancel={handleDrawEnd}
                    />
                )}

                {/* Player Tokens Layer */}
                <div className="absolute inset-0 z-20 pointer-events-none" style={{ transformStyle: in3d ? 'preserve-3d' : 'flat' }}>
                    {/* Ground shadows under standing tokens */}
                    {in3d && players.map((player) => {
                        const at = posOf(player);
                        return (
                            <motion.div
                                key={`shadow-${player.id}`}
                                aria-hidden
                                className="absolute w-10 h-4 rounded-[50%] bg-black/60 blur-[3px]"
                                initial={{ left: `${at.x}%`, top: `${at.y}%`, x: '-50%', y: '-50%', opacity: 0 }}
                                animate={{ left: `${at.x}%`, top: `${at.y}%`, x: '-50%', y: '-50%', opacity: tilted ? 1 : 0 }}
                                transition={{ left: { duration: STEP_MS.run / 1000, ease: 'easeInOut' }, top: { duration: STEP_MS.run / 1000, ease: 'easeInOut' }, opacity: { duration: 0.4 } }}
                            />
                        );
                    })}

                    {players.map((player) => {
                        const style = ROLE_COLORS[player.role] || ROLE_COLORS.MID;
                        const isDragging = draggingPlayerId === player.id;
                        const at = posOf(player);
                        const isRunner = activeStep?.type === 'run' && activeStep.playerId === player.id;
                        const isReceiver = activeStep?.type === 'pass' && activeStep.receiverId === player.id;
                        const moveTween = { duration: reduce ? 0 : STEP_MS.run / 1000, ease: 'easeInOut' };

                        return (
                            <motion.div
                                key={player.id}
                                data-player={player.id}
                                onPointerDown={(e) => { if (!playing) handlePlayerPointerDown(e, player.id); }}
                                onClick={(e) => { if (!playing) handlePlayerClick(e, player); }}
                                initial={{ x: "-50%", y: "-50%" }}
                                animate={{
                                    left: `${at.x}%`,
                                    top: `${at.y}%`,
                                    x: "-50%",
                                    y: tilted ? "-100%" : "-50%",
                                    rotateX: tilted ? -TILT : 0,
                                    scale: isDragging ? 1.25 : isRunner || isReceiver ? 1.15 : 1
                                }}
                                transition={playing || in3d ? {
                                    left: moveTween,
                                    top: moveTween,
                                    y: { duration: TILT_MS / 1000, ease: EASE },
                                    rotateX: { duration: TILT_MS / 1000, ease: EASE },
                                    scale: { type: 'spring', stiffness: 300, damping: 20 },
                                } : {
                                    type: 'spring',
                                    damping: isDragging ? 30 : 20,
                                    stiffness: isDragging ? 300 : 150
                                }}
                                style={{ position: 'absolute', transformOrigin: '50% 100%' }}
                                className={`w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center group z-30 touch-none ${playing ? 'pointer-events-none' : 'cursor-grab active:cursor-grabbing pointer-events-auto'}`}
                            >
                                {/* Captain Crown Indicator */}
                                {player.isCaptain && (
                                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)] animate-bounce pointer-events-none">
                                        <Crown className="w-3.5 h-3.5 fill-current" />
                                    </div>
                                )}

                                {/* Main Circular Player Token */}
                                <div className={`relative w-full h-full rounded-full bg-slate-900 border-2 ${isRunner || isReceiver ? 'border-white' : style.border} ${style.glow} flex items-center justify-center transition-all group-hover:scale-110 group-hover:border-white shadow-xl`}>
                                    {/* Ambient Role Gradient Ring */}
                                    <div className={`absolute inset-0 rounded-full ${style.bg} ${isRunner || isReceiver ? 'opacity-40' : 'opacity-20'}`} />

                                    {/* Jersey Number */}
                                    <span className="text-sm sm:text-base font-black italic tracking-tighter text-white font-mono">
                                        {player.number}
                                    </span>

                                    {/* Role Badge Tag */}
                                    <span className={`absolute -bottom-1 -right-1 text-[8px] font-black px-1.5 py-0.2 rounded-md bg-slate-950 border border-white/20 ${style.text} uppercase tracking-widest`}>
                                        {player.role}
                                    </span>
                                </div>

                                {/* Player Name Pill */}
                                <div className="absolute top-full mt-1.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-white/10 backdrop-blur-md text-[10px] sm:text-xs font-bold text-slate-200 tracking-wide flex items-center gap-1 shadow-lg pointer-events-none whitespace-nowrap">
                                    {player.name}
                                    {player.isCaptain && <span className="text-amber-400 font-black">(C)</span>}
                                </div>
                            </motion.div>
                        );
                    })}

                    {/* The ball, for pass steps: travels along the arrow with a little loft */}
                    {activeStep?.type === 'pass' && !reduce && (
                        <motion.div
                            key={`ball-${activeStep.id}`}
                            data-testid="move-ball"
                            aria-hidden
                            className="absolute z-40"
                            style={{ transformStyle: 'preserve-3d' }}
                            initial={{ left: `${activeStep.from.x}%`, top: `${activeStep.from.y}%` }}
                            animate={{ left: `${activeStep.to.x}%`, top: `${activeStep.to.y}%` }}
                            transition={{ duration: STEP_MS.pass / 1000, ease: 'easeInOut' }}
                        >
                            <div className="absolute w-4 h-2 -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-black/60 blur-[2px]" />
                            <motion.div
                                className="absolute w-4 h-4 -ml-2 -mt-4 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff,#cbd5e1_60%,#64748b)] shadow-[0_0_14px_rgba(0,243,255,0.9)]"
                                style={{ transformOrigin: '50% 100%' }}
                                initial={{ rotateX: -TILT, y: 0 }}
                                animate={{ rotateX: -TILT, y: [0, -26, 0] }}
                                transition={{ duration: STEP_MS.pass / 1000, ease: 'easeInOut' }}
                            />
                        </motion.div>
                    )}
                </div>
                </motion.div>
            </div>

            {/* Quick Player Attributes Editor Modal */}
            <AnimatePresence>
                {selectedPlayer && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="bg-slate-900 border border-white/10 rounded-[2.5rem] p-8 max-w-sm w-full shadow-2xl relative"
                        >
                            <button
                                onClick={() => setSelectedPlayer(null)}
                                className="absolute top-6 right-6 p-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-12 h-12 rounded-2xl bg-neon-green/10 border border-neon-green/20 flex items-center justify-center text-neon-green font-black">
                                    #{editForm.number}
                                </div>
                                <div>
                                    <h3 className="text-lg font-black uppercase italic tracking-tight text-white">Player Intel</h3>
                                    <p className="text-xs text-slate-400 font-medium">Edit pitch attributes</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 block">Athlete Name</label>
                                    <input
                                        type="text"
                                        value={editForm.name}
                                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                        className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-bold focus:border-neon-green outline-none"
                                        placeholder="e.g. Aarav"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 block">Kit Number</label>
                                        <input
                                            type="number"
                                            value={editForm.number}
                                            onChange={(e) => setEditForm({ ...editForm, number: e.target.value })}
                                            className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-bold font-mono focus:border-neon-green outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 block">Role</label>
                                        <select
                                            value={editForm.role}
                                            onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                                            className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-3 text-white text-xs font-bold focus:border-neon-green outline-none"
                                        >
                                            {sport === 'Cricket' ? (
                                                <>
                                                    <option value="WK">Wicketkeeper (WK)</option>
                                                    <option value="BAT">Batsman (BAT)</option>
                                                    <option value="BOW">Bowler (BOW)</option>
                                                    <option value="AR">All-Rounder (AR)</option>
                                                </>
                                            ) : (
                                                <>
                                                    <option value="GK">Goalkeeper (GK)</option>
                                                    <option value="DEF">Defender (DEF)</option>
                                                    <option value="MID">Midfielder (MID)</option>
                                                    <option value="FWD">Forward (FWD)</option>
                                                </>
                                            )}
                                        </select>
                                    </div>
                                </div>

                                <div
                                    onClick={() => setEditForm({ ...editForm, isCaptain: !editForm.isCaptain })}
                                    className={`p-3.5 rounded-xl border cursor-pointer flex items-center justify-between transition-colors ${editForm.isCaptain ? 'bg-amber-500/10 border-amber-500/40 text-amber-300' : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/10'}`}
                                >
                                    <div className="flex items-center gap-2.5 text-xs font-bold">
                                        <Crown className="w-4 h-4 fill-current" />
                                        Team Captain (C)
                                    </div>
                                    <div className={`w-4 h-4 rounded-md flex items-center justify-center border ${editForm.isCaptain ? 'bg-amber-400 border-amber-400 text-black' : 'border-slate-600'}`}>
                                        {editForm.isCaptain && <Check className="w-3 h-3 stroke-[3]" />}
                                    </div>
                                </div>

                                <button
                                    onClick={handleSavePlayerEdit}
                                    className="w-full py-3.5 rounded-xl bg-neon-green text-black font-black uppercase tracking-wider text-xs shadow-lg hover:shadow-[0_0_20px_rgba(57,255,20,0.3)] transition-all mt-4"
                                >
                                    Save Player
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
