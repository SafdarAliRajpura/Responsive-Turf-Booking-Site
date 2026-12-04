// Map of all venues with price-tag pins. Used by the Map and Split views of the Venues page,
// and lazy-loaded so the default grid view never downloads Leaflet.
import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './VenuesMap.css';

const hasCoords = (v) => Number(v.coordinates?.lat) && Number(v.coordinates?.lng);
const latLng = (v) => [Number(v.coordinates.lat), Number(v.coordinates.lng)];

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CLUSTER_PX = 46;     // pins closer than this on screen merge into one bubble
const SPREAD_ZOOM = 16;    // from this zoom on, pins never merge; ones on the same spot fan out instead
const FOCUS_ZOOM = 14;     // zoom used when flying to a venue picked from the list

const GREEN = 'rgb(var(--c-neon-green))'; // theme colours, so pins follow light/dark
const INK = 'rgb(var(--c-slate-900))';
const EDGE = 'rgb(var(--c-white) / .25)';

// Price pill with a small pointer; the active venue turns neon green and grows.
// dx/dy shift the pin in pixels (used to fan out venues that share a spot).
const pricePin = (price, active, dx = 0, dy = 0) => L.divIcon({
    className: '',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    html: `
        <div class="vm-pin" style="transform:translate(calc(-50% + ${dx}px),calc(-100% + ${dy}px)) scale(${active ? 1.15 : 1})">
            <div class="vm-pill" style="background:${active ? GREEN : INK};color:${active ? 'rgb(var(--c-black))' : 'rgb(var(--c-white))'};border-color:${active ? GREEN : EDGE};${active ? `box-shadow:0 6px 18px rgba(0,0,0,.45),0 0 18px rgba(57,255,20,.6)` : ''}">₹${escapeHtml(price)}</div>
            <div class="vm-tip" style="background:${active ? GREEN : INK};border-color:${active ? GREEN : EDGE}"></div>
        </div>`
});

// Round bubble showing how many venues are bunched together
const clusterPin = (count, active) => {
    const size = count < 10 ? 40 : 48;
    return L.divIcon({
        className: '',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        html: `
            <div class="vm-cluster${active ? ' vm-cluster-active' : ''}" style="width:${size}px;height:${size}px">
                <span>${count}</span>
            </div>`
    });
};

// Greedy screen-space grouping at the given zoom
// Screen-space grouping at the given zoom: start with one group per venue, then keep merging
// the two closest groups (by centroid) until every pair is at least `px` apart, so bubbles never overlap
function groupPins(map, venues, zoom, px) {
    const groups = venues.map((v) => ({ p: map.project(latLng(v), zoom), items: [v] }));
    for (;;) {
        let best = null;
        for (let i = 0; i < groups.length; i++) {
            for (let j = i + 1; j < groups.length; j++) {
                const d = groups[i].p.distanceTo(groups[j].p);
                if (d < px && (!best || d < best.d)) best = { i, j, d };
            }
        }
        if (!best) return groups;
        const a = groups[best.i];
        const b = groups.splice(best.j, 1)[0];
        const n = a.items.length + b.items.length;
        a.p = a.p.multiplyBy(a.items.length / n).add(b.p.multiplyBy(b.items.length / n));
        a.items = a.items.concat(b.items);
    }
}

function Pins({ venues, activeId, onSelect }) {
    const map = useMap();
    // zoom is read from the map itself; the event only triggers a re-render
    const [, rerender] = useState(0);
    useMapEvents({ zoomend: () => rerender((n) => n + 1) });
    const zoom = map.getZoom();

    const spread = zoom >= SPREAD_ZOOM;
    // at street level only venues on (nearly) the same spot are grouped, and they fan out
    const groups = useMemo(() => groupPins(map, venues, zoom, spread ? 14 : CLUSTER_PX), [map, venues, zoom, spread]);

    return groups.flatMap(({ p, items }) => {
        if (items.length === 1 || spread) {
            // fan out a bunch that still overlaps at street level
            const radius = items.length > 1 ? 34 + items.length * 4 : 0;
            return items.map((v, i) => {
                const a = (i / items.length) * Math.PI * 2 - Math.PI / 2;
                const active = v.id === activeId;
                return (
                    <Marker
                        key={v.id}
                        position={latLng(v)}
                        icon={pricePin(v.price, active, Math.round(Math.cos(a) * radius), Math.round(Math.sin(a) * radius))}
                        zIndexOffset={active ? 1000 : 0}
                        title={v.name}
                        eventHandlers={{ click: () => onSelect?.(v.id) }}
                    />
                );
            });
        }
        const bounds = L.latLngBounds(items.map(latLng));
        const active = items.some((v) => v.id === activeId);
        return (
            <Marker
                key={`c-${items.map((v) => v.id).join('-')}`}
                position={map.unproject(p, zoom)}
                icon={clusterPin(items.length, active)}
                zIndexOffset={active ? 900 : 500}
                title={`${items.length} venues: ${items.map((v) => v.name.trim()).join(', ')}`}
                eventHandlers={{ click: () => map.flyToBounds(bounds, { padding: [80, 80], maxZoom: SPREAD_ZOOM, duration: 0.6 }) }}
            />
        );
    });
}

// Frames every pinned venue whenever the set of venues changes
function FitToVenues({ points }) {
    const map = useMap();
    const key = points.map((p) => p.join(',')).join('|');
    useEffect(() => {
        if (!points.length) return;
        if (points.length === 1) map.setView(points[0], FOCUS_ZOOM);
        else map.fitBounds(points, { padding: [60, 60], maxZoom: FOCUS_ZOOM });
        // only refit when the venue list itself changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, map]);
    return null;
}

// Glides to a venue picked from the list
function FlyToActive({ venue }) {
    const map = useMap();
    useEffect(() => {
        if (venue) map.flyTo(latLng(venue), Math.max(map.getZoom(), FOCUS_ZOOM), { duration: 0.6 });
    }, [venue, map]);
    return null;
}

/**
 * @param venues      venues to pin (ones without coordinates are skipped)
 * @param activeId    highlighted venue
 * @param followId    venue to fly to (set when the user picks one from the list)
 * @param onSelect    called with a venue id when its pin is clicked
 * @param children    overlay rendered on top of the map (e.g. the selected venue card)
 */
export default function VenuesMap({ venues, activeId, followId, onSelect, className = '', children }) {
    const pinned = useMemo(() => venues.filter(hasCoords), [venues]);
    const points = useMemo(() => pinned.map(latLng), [pinned]);
    const followVenue = pinned.find((v) => v.id === followId);
    const missing = venues.length - pinned.length;

    return (
        <div className={`vm-map relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900 ${className}`}>
            <MapContainer
                center={points[0] || [20.5937, 78.9629]}
                zoom={points.length ? 12 : 5}
                scrollWheelZoom
                zoomControl
                className="w-full h-full"
                style={{ background: 'rgb(var(--c-slate-950))' }}
            >
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    className="vm-dark-tiles"
                    maxZoom={19}
                />
                {/* Pins first: its zoom listener must be attached before FitToVenues zooms */}
                <Pins venues={pinned} activeId={activeId} onSelect={onSelect} />
                <FitToVenues points={points} />
                <FlyToActive venue={followVenue} />
            </MapContainer>

            {missing > 0 && (
                <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-[500] rounded-full bg-slate-950/80 backdrop-blur-md border border-white/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 whitespace-nowrap">
                    {missing} {missing === 1 ? 'venue has' : 'venues have'} no map location yet
                </div>
            )}
            {children}
        </div>
    );
}
