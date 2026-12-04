// Live map of TurfX HQ for the Contact page. Lazy-loaded, so Leaflet is only downloaded here.
// Scroll-wheel zoom is off so scrolling the page never gets trapped by the map.
import React from 'react';
import { MapContainer, TileLayer, Marker, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './HQMap.css';
import { CONTACT } from '../../constants/contact';

// Neon pin with a pulsing ring (the pulse is switched off for reduced motion in HQMap.css)
const hqPin = L.divIcon({
    className: '',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    html: `
        <div class="hq-pin">
            <span class="hq-ring"></span>
            <span class="hq-ring hq-ring-2"></span>
            <span class="hq-dot"></span>
            <span class="hq-label">TurfX HQ</span>
        </div>`,
});

export default function HQMap() {
    return (
        <MapContainer
            center={CONTACT.coords}
            zoom={15}
            scrollWheelZoom={false}
            zoomControl={false}
            attributionControl
            className="hq-map w-full h-full"
            style={{ background: 'rgb(var(--c-slate-950))' }}
        >
            <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                className="hq-dark-tiles"
                maxZoom={19}
            />
            <ZoomControl position="bottomright" />
            <Marker position={CONTACT.coords} icon={hqPin} keyboard={false} title="TurfX HQ" />
        </MapContainer>
    );
}
