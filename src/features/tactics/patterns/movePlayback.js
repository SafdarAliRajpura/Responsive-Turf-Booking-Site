// Turns the arrows drawn on the board into a step-by-step move that the pitch can play back.
// Arrows play in the order they were drawn:
// - a run arrow moves the player standing at its start to its end,
// - a pass arrow sends the ball from the player at its start to the player at its end (or into space),
// - a press zone pulses.
// Positions carry over between steps, so "run, then pass from where you ended up" works.

export const NEAR = 9; // how close (in % of the pitch) an arrow must start to a player to belong to them
export const STEP_MS = { run: 1000, pass: 850, press: 900 };
export const GAP_MS = 250;

const clamp = (v) => Math.max(6, Math.min(94, v));
const ends = (draw) => [draw.points[0], draw.points[draw.points.length - 1]];

export function buildMoveSteps(players, drawings) {
    const pos = Object.fromEntries(players.map((p) => [p.id, { x: p.x, y: p.y }]));
    const nearest = (pt, skipId) => {
        let best = null;
        let bestDist = NEAR;
        for (const p of players) {
            if (p.id === skipId) continue;
            const d = Math.hypot(pos[p.id].x - pt.x, pos[p.id].y - pt.y);
            if (d < bestDist) { bestDist = d; best = p; }
        }
        return best;
    };
    const label = (p) => (p ? `#${p.number} ${p.name}` : null);

    const steps = [];
    drawings.forEach((draw) => {
        if (!draw.points || draw.points.length < 2) return;
        const [from, to] = ends(draw);
        if (draw.tool === 'run') {
            const runner = nearest(from);
            if (runner) pos[runner.id] = { x: clamp(to.x), y: clamp(to.y) };
            steps.push({ id: draw.id, type: 'run', playerId: runner?.id, label: runner ? `${label(runner)} makes a run` : 'Off-the-ball run', positions: { ...pos } });
        } else if (draw.tool === 'pass') {
            const passer = nearest(from);
            const receiver = nearest(to, passer?.id);
            steps.push({
                id: draw.id,
                type: 'pass',
                from: passer ? pos[passer.id] : from,
                to: receiver ? pos[receiver.id] : to,
                receiverId: receiver?.id,
                label: `${label(passer) || 'Ball'} passes to ${label(receiver) || 'space'}`,
                positions: { ...pos },
            });
        } else if (draw.tool === 'press') {
            steps.push({ id: draw.id, type: 'press', label: 'Press here', positions: { ...pos } });
        }
    });
    return steps;
}
