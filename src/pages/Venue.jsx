import React, { Suspense, lazy, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    Search, MapPin, Star, ArrowRight, IndianRupee, X,
    ChevronLeft, ChevronRight, Navigation, Car, Wifi,
    CheckCircle, Coffee, LayoutGrid, Map as MapIcon, Columns2, ArrowUpDown
} from 'lucide-react';
import { TypeAnimation } from 'react-type-animation';

// Images
import footballImg from '../assets/images/home/night-football.jpg';
import cricketImg from '../assets/images/home/cricket.jpg';
import footballNight from '../assets/images/home/football-night-new.jpg';
import carbonFibrePattern from '../assets/images/common/carbon-fibre.png';

import Footer from '../components/common/Footer';
import Header from '../components/common/Header';
import TiltCard from '../components/fx/TiltCard';
import useNavigation from '../hooks/useNavigation';
import apiClient from '../utils/apiClient';

const VenuesMap = lazy(() => import('../features/venues/VenuesMap'));

const FilterTag = ({ label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`px-4 py-2 rounded-xl text-sm font-bold tracking-wide transition-all border focus:outline-none ${active
            ? 'bg-neon-green text-black border-neon-green shadow-[0_0_15px_rgba(57,255,20,0.3)]'
            : 'bg-slate-900/50 text-slate-400 border-white/5 hover:border-white/20 hover:text-white'
            }`}
    >
        {label}
    </button>
);

const amenityMap = {
    'parking': { label: 'Parking', icon: Car },
    'wifi': { label: 'WiFi', icon: Wifi },
    'changing_room': { label: 'Locker', icon: CheckCircle },
    'canteen': { label: 'Cafeteria', icon: Coffee },
    'showers': { label: 'Shower', icon: CheckCircle },
    'first_aid': { label: 'First Aid', icon: CheckCircle },
    'power_backup': { label: 'Power', icon: CheckCircle }
};

// Great-circle distance in km between two {lat, lng} points
const distanceKm = (a, b) => {
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(h));
};

const formatDistance = (km) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(km < 10 ? 1 : 0)} km`);

const handleImgError = (e) => {
    if (!e.currentTarget.src.endsWith(footballNight)) e.currentTarget.src = footballNight;
};

const SORTS = [
    { key: 'recommended', label: 'Recommended' },
    { key: 'price-asc', label: 'Price: low to high' },
    { key: 'price-desc', label: 'Price: high to low' },
    { key: 'rating', label: 'Top rated' },
    { key: 'distance', label: 'Nearest first' }
];

const VIEWS = [
    { key: 'grid', label: 'Grid', icon: LayoutGrid },
    { key: 'split', label: 'Split', icon: Columns2 },
    { key: 'map', label: 'Map', icon: MapIcon }
];

const sortVenues = (list, sort) => {
    const out = [...list];
    if (sort === 'price-asc') out.sort((a, b) => (Number(a.price) || Infinity) - (Number(b.price) || Infinity));
    if (sort === 'price-desc') out.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    if (sort === 'rating') out.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
    if (sort === 'distance') out.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    return out;
};

// Cards fade in once as they scroll into view; the stagger is capped so later cards aren't left waiting
const enter = (index) => ({
    initial: { opacity: 0, y: 30 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '0px 0px -40px 0px' },
    transition: { delay: Math.min(index % 3, 2) * 0.08, duration: 0.5, ease: 'easeOut' }
});

const VenueCard = ({ venue, index, onBook }) => {
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const { startNavigation, isLoading: navLoading, error: navError, notification: navNotification } = useNavigation();
    const hasValidCoords = venue.coordinates && venue.coordinates.lat !== 0 && venue.coordinates.lng !== 0;
    const images = venue.images;

    // Auto-play carousel
    useEffect(() => {
        if (images.length < 2) return undefined;
        const timer = setInterval(() => {
            setCurrentImageIndex((prev) => (prev + 1) % images.length);
        }, 5000 + ((index % 6) * 1000));
        return () => clearInterval(timer);
    }, [images.length, index]);

    return (
        <motion.div {...enter(index)} className="h-full">
            <TiltCard max={6} scale={1.015} radius="1.5rem" className="h-full">
                <div className="group relative h-full flex flex-col bg-slate-900/60 backdrop-blur-md border border-white/5 rounded-3xl overflow-hidden hover:border-neon-green/30 transition-colors duration-300">
                    {/* Image Carousel Section */}
                    <div className="relative h-56 overflow-hidden bg-slate-950 cursor-pointer" onClick={() => onBook(venue.id)}>
                        <div className="absolute inset-0 bg-slate-900/20 group-hover:bg-transparent transition-colors z-10 pointer-events-none" />

                        <AnimatePresence initial={false}>
                            <motion.img
                                key={`venue-img-${currentImageIndex}`}
                                src={images[currentImageIndex]}
                                onError={handleImgError}
                                alt={venue.name}
                                loading="lazy"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.8, ease: "easeInOut" }}
                                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                        </AnimatePresence>

                        {/* Left/Right manual controls */}
                        {images.length > 1 && (
                            <div className="absolute inset-0 z-30 flex items-center justify-between px-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                <button
                                    type="button"
                                    aria-label="Previous photo"
                                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCurrentImageIndex(prev => (prev - 1 + images.length) % images.length); }}
                                    className="p-2 rounded-full bg-black/70 text-white hover:bg-neon-green hover:text-black backdrop-blur-md transition-all shadow-2xl pointer-events-auto"
                                >
                                    <ChevronLeft className="w-5 h-5" />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Next photo"
                                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCurrentImageIndex(prev => (prev + 1) % images.length); }}
                                    className="p-2 rounded-full bg-black/70 text-white hover:bg-neon-green hover:text-black backdrop-blur-md transition-all shadow-2xl pointer-events-auto"
                                >
                                    <ChevronRight className="w-5 h-5" />
                                </button>
                            </div>
                        )}

                        {/* Rating */}
                        <div className="absolute top-4 right-4 z-20">
                            <div className="bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/20 shadow-lg flex items-center gap-1.5">
                                <Star className="w-4 h-4 text-neon-yellow fill-current" />
                                <span className="text-white text-sm font-black tracking-wide">{venue.rating}</span>
                            </div>
                        </div>

                        {venue.distance && (
                            <div className="absolute top-4 left-4 z-20">
                                <div className="bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 shadow-lg flex items-center gap-1.5" title="Distance from your current location">
                                    <Navigation className="w-3.5 h-3.5 text-neon-blue" />
                                    <span className="text-white font-mono text-xs font-bold">{venue.distance}</span>
                                </div>
                            </div>
                        )}

                        <div className="absolute bottom-4 left-4 z-20 flex gap-2">
                            {venue.sports.map((sport, i) => (
                                <span key={i} className="px-2 py-1 bg-black/40 backdrop-blur border border-neon-blue/30 text-neon-blue text-[10px] font-bold uppercase tracking-wider rounded-md shadow-lg shadow-black/50">
                                    {sport}
                                </span>
                            ))}
                        </div>

                        {/* Carousel Indicators */}
                        {images.length > 1 && (
                            <div className="absolute bottom-4 right-4 z-20 flex gap-1">
                                {images.map((_, i) => (
                                    <div key={i} className={`h-1.5 rounded-full transition-all ${i === currentImageIndex ? 'bg-neon-green w-3' : 'bg-white/50 w-1.5'}`} />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Content Section */}
                    <div className="p-6 flex-1 flex flex-col">
                        <h3 className="text-xl font-bold text-white mb-1 group-hover:text-neon-green transition-colors">{venue.name}</h3>
                        <div className="flex items-center gap-1 text-slate-400 text-sm mb-4">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">{venue.location}</span>
                        </div>

                        {/* Amenities */}
                        <div className="flex flex-wrap gap-2 mb-6">
                            {venue.amenities.map((item, i) => {
                                const am = amenityMap[item] || { label: item, icon: CheckCircle };
                                return (
                                    <span key={i} className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-slate-400 bg-white/5 px-2.5 py-1.5 rounded-lg border border-white/5">
                                        <am.icon className="w-3 h-3 text-neon-blue" />
                                        {am.label}
                                    </span>
                                );
                            })}
                        </div>

                        {navNotification && (
                            <div className="flex items-center gap-2 px-3 py-2 bg-neon-blue/10 border border-neon-blue/30 rounded-lg text-neon-blue text-xs font-bold mb-3">
                                <Navigation className="w-3 h-3 shrink-0" />
                                {navNotification}
                            </div>
                        )}
                        {navError && (
                            <div className="px-3 py-2 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-xs font-bold mb-3">
                                {navError}
                            </div>
                        )}

                        {/* Price & Action */}
                        <div className="mt-auto flex items-center justify-between gap-3 pt-4 border-t border-white/5">
                            <div className="flex items-baseline text-white font-black text-xl">
                                <IndianRupee className="w-4 h-4 text-neon-green self-center" />
                                {venue.price}
                                <span className="ml-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">/hr</span>
                            </div>
                            <div className="flex items-center gap-2">
                                {hasValidCoords && (
                                    <button
                                        onClick={(e) => { e.stopPropagation(); startNavigation(venue.coordinates); }}
                                        disabled={navLoading}
                                        title="Get directions"
                                        aria-label="Get directions"
                                        className="p-2.5 rounded-xl bg-neon-blue/10 border border-neon-blue/30 text-neon-blue hover:bg-neon-blue hover:text-black transition-all disabled:opacity-50"
                                    >
                                        {navLoading ? (
                                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                            <Navigation className="w-4 h-4" />
                                        )}
                                    </button>
                                )}
                                <button
                                    onClick={() => onBook(venue.id)}
                                    className="px-5 py-2.5 bg-white text-black text-xs font-black uppercase rounded-xl hover:bg-neon-green transition-colors flex items-center gap-2 group/btn shadow-[0_0_15px_rgba(255,255,255,0.1)] hover:shadow-[0_0_20px_rgba(57,255,20,0.3)]"
                                >
                                    Book Now <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </TiltCard>
        </motion.div>
    );
};

// Compact horizontal card for the split view's list
const VenueRow = React.forwardRef(({ venue, active, onHover, onFocusMap, onBook }, ref) => (
    <div
        ref={ref}
        onMouseEnter={() => onHover(venue.id)}
        onMouseLeave={() => onHover(null)}
        className={`group flex gap-4 rounded-3xl border p-3 transition-all ${active ? 'border-neon-green/60 bg-neon-green/5 shadow-[0_0_25px_rgba(57,255,20,0.12)]' : 'border-white/5 bg-slate-900/50 hover:border-white/20'}`}
    >
        <button type="button" onClick={() => onBook(venue.id)} className="relative w-32 sm:w-40 shrink-0 overflow-hidden rounded-2xl bg-slate-950" aria-label={`Book ${venue.name}`}>
            <img src={venue.images[0]} onError={handleImgError} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <span className="absolute top-2 left-2 flex items-center gap-1 rounded-lg bg-black/60 backdrop-blur px-2 py-1 text-[11px] font-black text-white">
                <Star className="w-3 h-3 text-neon-yellow fill-current" /> {venue.rating}
            </span>
        </button>
        <div className="min-w-0 flex-1 flex flex-col py-1">
            <h3 className={`font-bold truncate transition-colors ${active ? 'text-neon-green' : 'text-white'}`}>{venue.name}</h3>
            <p className="flex items-center gap-1 text-slate-400 text-xs mt-1 truncate"><MapPin className="w-3 h-3 shrink-0" /><span className="truncate">{venue.location}</span></p>
            <div className="flex flex-wrap gap-1.5 mt-2">
                {venue.sports.map((s) => <span key={s} className="px-2 py-0.5 rounded-md border border-neon-blue/30 text-neon-blue text-[9px] font-bold uppercase tracking-wider">{s}</span>)}
                {venue.distance && <span className="px-2 py-0.5 rounded-md bg-white/5 text-slate-300 text-[9px] font-bold uppercase tracking-wider">{venue.distance}</span>}
            </div>
            <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                <span className="flex items-baseline font-black text-white"><IndianRupee className="w-3.5 h-3.5 text-neon-green self-center" />{venue.price}<span className="ml-1 text-[9px] text-slate-500 uppercase tracking-widest">/hr</span></span>
                <div className="flex items-center gap-2">
                    {venue.hasCoords && (
                        <button type="button" onClick={() => onFocusMap(venue.id)} title="Show on map" aria-label="Show on map" className="p-2 rounded-xl bg-white/5 text-slate-300 hover:bg-neon-blue hover:text-black transition-colors">
                            <MapPin className="w-3.5 h-3.5" />
                        </button>
                    )}
                    <button type="button" onClick={() => onBook(venue.id)} className="px-4 py-2 rounded-xl bg-white text-black text-[10px] font-black uppercase tracking-wider hover:bg-neon-green transition-colors">
                        Book
                    </button>
                </div>
            </div>
        </div>
    </div>
));
VenueRow.displayName = 'VenueRow';

// Card that floats over the map for the pin you clicked
const MapVenueCard = ({ venue, onClose, onBook }) => (
    <motion.div
        key={venue.id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute z-[500] left-4 right-4 bottom-4 sm:right-auto sm:w-[360px] flex gap-3 rounded-3xl border border-white/10 bg-slate-950/90 backdrop-blur-xl p-3 shadow-2xl"
    >
        <img src={venue.images[0]} onError={handleImgError} alt="" className="w-24 h-24 rounded-2xl object-cover shrink-0" />
        <div className="min-w-0 flex-1 flex flex-col">
            <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-white truncate">{venue.name}</h3>
                <button type="button" onClick={onClose} aria-label="Close" className="text-slate-500 hover:text-white shrink-0"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-slate-400 truncate">{venue.location}</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-slate-300"><Star className="w-3 h-3 text-neon-yellow fill-current" /> {venue.rating} · {venue.sports.join(', ')}</p>
            <div className="mt-auto flex items-center justify-between pt-2">
                <span className="flex items-baseline font-black text-white"><IndianRupee className="w-3.5 h-3.5 text-neon-green self-center" />{venue.price}<span className="ml-1 text-[9px] text-slate-500 uppercase tracking-widest">/hr</span></span>
                <button type="button" onClick={() => onBook(venue.id)} className="px-4 py-2 rounded-xl bg-neon-green text-black text-[10px] font-black uppercase tracking-wider hover:bg-white transition-colors flex items-center gap-1">
                    Book <ArrowRight className="w-3 h-3" />
                </button>
            </div>
        </div>
    </motion.div>
);

const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-xl bg-white/[0.06] ${className}`} />;

const CardSkeleton = () => (
    <div className="rounded-3xl border border-white/5 bg-slate-900/40 overflow-hidden">
        <Skeleton className="h-56 rounded-none" />
        <div className="p-6 space-y-3">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <div className="flex gap-2 pt-2"><Skeleton className="h-6 w-16" /><Skeleton className="h-6 w-16" /><Skeleton className="h-6 w-16" /></div>
            <div className="flex justify-between pt-5"><Skeleton className="h-7 w-20" /><Skeleton className="h-10 w-28" /></div>
        </div>
    </div>
);

const RowSkeleton = () => (
    <div className="flex gap-4 rounded-3xl border border-white/5 bg-slate-900/40 p-3">
        <Skeleton className="w-32 sm:w-40 h-28 shrink-0 rounded-2xl" />
        <div className="flex-1 space-y-2 py-1"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/2" /><Skeleton className="h-5 w-24 mt-4" /></div>
    </div>
);

const MapSkeleton = ({ className }) => (
    <div className={`rounded-3xl border border-white/5 bg-slate-900/40 flex items-center justify-center ${className}`}>
        <MapIcon className="w-10 h-10 text-slate-700 animate-pulse" />
    </div>
);

export default function Venue() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [selectedCategory, setSelectedCategory] = useState(searchParams.get('sport') || 'All');
    const [venues, setVenues] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
    const [userPosition, setUserPosition] = useState(null);
    const [locating, setLocating] = useState(false);
    const [locationNote, setLocationNote] = useState('');
    const [activeId, setActiveId] = useState(null);   // highlighted pin / row
    const [followId, setFollowId] = useState(null);   // map flies to this one
    const [pickedId, setPickedId] = useState(null);   // pin clicked in map view
    const rowRefs = useRef({});

    const view = VIEWS.some((v) => v.key === searchParams.get('view')) ? searchParams.get('view') : 'grid';
    const sort = SORTS.some((s) => s.key === searchParams.get('sort')) ? searchParams.get('sort') : 'recommended';

    const setParam = useCallback((key, value, fallback) => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            if (value === fallback) next.delete(key); else next.set(key, value);
            return next;
        }, { replace: true });
    }, [setSearchParams]);

    const locate = useCallback((onDone) => {
        if (!navigator.geolocation) {
            setLocationNote('Your browser does not share location.');
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setUserPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                setLocating(false);
                setLocationNote('');
                onDone?.(true);
            },
            () => {
                setLocating(false);
                setLocationNote('Allow location access to sort by distance.');
                onDone?.(false);
            },
            { maximumAge: 10 * 60 * 1000, timeout: 8000 }
        );
    }, []);

    // Show real distances only when the browser already shares location (no surprise permission prompt)
    useEffect(() => {
        if (!navigator.geolocation || !navigator.permissions?.query) return undefined;
        let cancelled = false;
        navigator.permissions.query({ name: 'geolocation' }).then((status) => {
            if (!cancelled && status.state === 'granted') locate();
        }).catch(() => {});
        return () => { cancelled = true; };
    }, [locate]);

    const venuesWithDistance = useMemo(() => venues.map((v) => {
        const c = v.coordinates;
        const hasCoords = !!(c && Number(c.lat) && Number(c.lng));
        const km = userPosition && hasCoords ? distanceKm(userPosition, { lat: Number(c.lat), lng: Number(c.lng) }) : null;
        return { ...v, hasCoords, distanceKm: km, distance: km === null ? null : formatDistance(km) };
    }), [venues, userPosition]);

    const sorted = useMemo(() => sortVenues(venuesWithDistance, sort), [venuesWithDistance, sort]);
    const picked = sorted.find((v) => v.id === pickedId);

    const changeSort = (value) => {
        if (value === 'distance' && !userPosition) {
            // only ask for location when someone explicitly wants distance sorting
            locate((ok) => setParam('sort', ok ? 'distance' : 'recommended', 'recommended'));
            return;
        }
        setParam('sort', value, 'recommended');
    };

    // Sync selectedCategory and searchQuery when URL changes
    useEffect(() => {
        const sportParam = searchParams.get('sport');
        const searchParam = searchParams.get('search');
        if (sportParam) setSelectedCategory(sportParam);
        if (searchParam) setSearchQuery(searchParam);
    }, [searchParams]);

    // Refetch when filters change (small debounce for search typing)
    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const params = new URLSearchParams();
                if (selectedCategory && selectedCategory !== 'All') params.append('sport', selectedCategory);
                if (searchQuery) params.append('search', searchQuery);
                const res = await apiClient.get(`/venues?${params.toString()}`);
                if (!cancelled && res.data.success) {
                    setVenues(res.data.data.map((v) => ({
                        id: v._id,
                        name: v.name,
                        sports: v.sports && v.sports.length > 0 ? v.sports : ['Football'],
                        images: (v.images && v.images.length > 0) ? v.images : [v.image || footballNight, footballImg, cricketImg],
                        rating: v.rating || 4.5,
                        location: v.location,
                        price: v.price,
                        amenities: Array.isArray(v.amenities) ? v.amenities : [],
                        coordinates: v.coordinates || { lat: 0, lng: 0 }
                    })));
                }
            } catch (err) {
                console.error('Error fetching venues:', err);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }, 300);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [selectedCategory, searchQuery]);

    const book = (id) => navigate(`/book/${id}`);

    const selectPin = (id) => {
        setActiveId(id);
        if (view === 'map') setPickedId(id);
        if (view === 'split') rowRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    const focusOnMap = (id) => {
        setActiveId(id);
        setFollowId(null);
        requestAnimationFrame(() => setFollowId(id));
    };

    const empty = !loading && sorted.length === 0;

    return (
        <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-neon-green selection:text-black overflow-x-clip">

            {/* Background Ambience */}
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-[-10%] right-[20%] w-[600px] h-[600px] bg-neon-green/5 rounded-full blur-[120px] animate-pulse-slow" />
                <div className="absolute bottom-[10%] left-[10%] w-[500px] h-[500px] bg-neon-blue/5 rounded-full blur-[100px] animate-pulse-slow" style={{ animationDelay: '2s' }} />
                <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `url(${carbonFibrePattern})` }} />
            </div>

            <Header />

            <main className="relative z-10 max-w-7xl mx-auto px-6 py-12">

                {/* Header & Search */}
                <div className="flex flex-col md:flex-row items-end justify-between gap-8 mb-10">
                    <div className="w-full md:w-1/2">
                        <motion.h1
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            className="text-6xl md:text-7xl font-black italic uppercase leading-[0.9] tracking-tighter mb-8"
                        >
                            Find Your <br />
                            <span className="inline-block min-w-[300px] text-transparent bg-clip-text bg-gradient-to-r from-neon-green to-emerald-500">
                                <TypeAnimation
                                    sequence={['Perfect Pitch', 2000, 'Winning Ground', 2000, 'Home Turf', 2000]}
                                    wrapper="span"
                                    speed={50}
                                    repeat={Infinity}
                                    cursor={false}
                                />
                            </span>
                        </motion.h1>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2, duration: 0.8, ease: "easeOut" }}
                            className="relative group"
                        >
                            <div className="absolute -inset-0.5 bg-gradient-to-r from-neon-green to-neon-blue rounded-2xl opacity-30 group-hover:opacity-100 transition duration-500 blur" />
                            <div className="relative flex items-center bg-slate-900 rounded-2xl p-2 border border-white/10">
                                <Search className="w-5 h-5 text-slate-400 ml-3" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search by location, sport, or venue name..."
                                    aria-label="Search venues"
                                    className="bg-transparent border-none text-white placeholder-slate-500 focus:outline-none focus:ring-0 w-full px-4 py-2 font-medium"
                                />
                                {searchQuery && (
                                    <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search" className="bg-white/10 hover:bg-white/20 text-white p-2 rounded-xl transition-colors">
                                        <X className="w-5 h-5" />
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.4, duration: 0.8, ease: "easeOut" }}
                        className="flex flex-wrap gap-3"
                    >
                        {['All', 'Football', 'Cricket', 'Badminton'].map((cat) => (
                            <FilterTag key={cat} label={cat} active={selectedCategory === cat} onClick={() => setSelectedCategory(cat)} />
                        ))}
                    </motion.div>
                </div>

                {/* Toolbar: count, sort, view */}
                <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-6 border-b border-white/5">
                    <p className="text-sm text-slate-400" aria-live="polite">
                        {loading ? 'Finding arenas…' : <><span className="font-black text-white">{sorted.length}</span> {sorted.length === 1 ? 'arena' : 'arenas'}{selectedCategory !== 'All' ? ` for ${selectedCategory}` : ''}</>}
                        {locationNote && <span className="ml-3 text-neon-yellow">{locationNote}</span>}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                        <label className="relative flex items-center">
                            <ArrowUpDown className="pointer-events-none absolute left-3 w-4 h-4 text-slate-400" />
                            <span className="sr-only">Sort venues</span>
                            <select
                                value={sort}
                                onChange={(e) => changeSort(e.target.value)}
                                disabled={locating}
                                className="appearance-none rounded-xl border border-white/10 bg-slate-900 pl-9 pr-8 py-2.5 text-xs font-bold text-white hover:border-white/30 focus:outline-none focus:border-neon-green cursor-pointer disabled:opacity-60"
                            >
                                {SORTS.map((s) => <option key={s.key} value={s.key}>{s.key === 'distance' && locating ? 'Locating…' : s.label}</option>)}
                            </select>
                            <ChevronRight className="pointer-events-none absolute right-2.5 w-3.5 h-3.5 rotate-90 text-slate-500" />
                        </label>
                        <div role="tablist" aria-label="Layout" className="flex rounded-xl border border-white/10 bg-slate-900 p-1">
                            {VIEWS.map(({ key, label, icon: Icon }) => (
                                <button
                                    key={key}
                                    role="tab"
                                    aria-label={`${label} view`}
                                    aria-selected={view === key}
                                    onClick={() => { setPickedId(null); setParam('view', key, 'grid'); }}
                                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${view === key ? 'bg-neon-green text-black' : 'text-slate-400 hover:text-white'}`}
                                >
                                    <Icon className="w-4 h-4" /> <span className={key === 'split' ? 'hidden sm:inline' : ''}>{label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Grid view */}
                {view === 'grid' && (
                    loading ? (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
                        </div>
                    ) : (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {sorted.map((venue, index) => <VenueCard key={venue.id} venue={venue} index={index} onBook={book} />)}
                        </div>
                    )
                )}

                {/* Split view: list on the left, sticky map on the right */}
                {view === 'split' && (
                    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6">
                        <div className="order-2 lg:order-1 space-y-4">
                            {loading
                                ? Array.from({ length: 5 }, (_, i) => <RowSkeleton key={i} />)
                                : sorted.map((venue) => (
                                    <VenueRow
                                        key={venue.id}
                                        ref={(el) => { rowRefs.current[venue.id] = el; }}
                                        venue={venue}
                                        active={activeId === venue.id}
                                        onHover={setActiveId}
                                        onFocusMap={focusOnMap}
                                        onBook={book}
                                    />
                                ))}
                        </div>
                        <div className="order-1 lg:order-2 lg:sticky lg:top-28 self-start">
                            <Suspense fallback={<MapSkeleton className="h-72 lg:h-[calc(100vh-9rem)]" />}>
                                {loading
                                    ? <MapSkeleton className="h-72 lg:h-[calc(100vh-9rem)]" />
                                    : <VenuesMap venues={sorted} activeId={activeId} followId={followId} onSelect={selectPin} className="h-72 lg:h-[calc(100vh-9rem)]" />}
                            </Suspense>
                        </div>
                    </div>
                )}

                {/* Map view */}
                {view === 'map' && (
                    <Suspense fallback={<MapSkeleton className="h-[70vh] min-h-[420px]" />}>
                        {loading
                            ? <MapSkeleton className="h-[70vh] min-h-[420px]" />
                            : (
                                <VenuesMap venues={sorted} activeId={pickedId} onSelect={selectPin} className="h-[70vh] min-h-[420px]">
                                    {picked && <MapVenueCard venue={picked} onClose={() => { setPickedId(null); setActiveId(null); }} onBook={book} />}
                                </VenuesMap>
                            )}
                    </Suspense>
                )}

                {/* Empty State */}
                {empty && view !== 'map' && (
                    <div className="text-center py-32 rounded-[3rem] bg-slate-900/20 border border-dashed border-white/5">
                        <Search className="w-16 h-16 mx-auto mb-6 text-slate-800" />
                        <h3 className="text-white font-black uppercase italic tracking-tighter text-xl mb-2">No Arenas Matched</h3>
                        <p className="text-slate-600 text-xs font-bold uppercase tracking-widest">Try another sport or a shorter search.</p>
                    </div>
                )}

            </main>
            <Footer />
        </div>
    );
}
