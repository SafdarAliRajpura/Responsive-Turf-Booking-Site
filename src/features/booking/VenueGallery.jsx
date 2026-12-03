import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight, Images, MapPin, Star, X } from 'lucide-react';
import fallbackImg from '../../assets/images/home/night-football.jpg';

const handleImgError = (e) => {
    if (!e.currentTarget.src.endsWith(fallbackImg)) e.currentTarget.src = fallbackImg;
};

function Lightbox({ images, index, onClose, onIndex }) {
    const prev = useCallback(() => onIndex((index - 1 + images.length) % images.length), [index, images.length, onIndex]);
    const next = useCallback(() => onIndex((index + 1) % images.length), [index, images.length, onIndex]);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft') prev();
            if (e.key === 'ArrowRight') next();
        };
        window.addEventListener('keydown', onKey);
        const { overflow } = document.body.style;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
        };
    }, [onClose, prev, next]);

    return (
        <motion.div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 backdrop-blur-md p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label="Venue photos"
        >
            <button onClick={onClose} aria-label="Close photos" className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">
                <X className="w-5 h-5" />
            </button>
            <span className="absolute top-7 left-1/2 -translate-x-1/2 text-xs font-black tracking-[0.3em] text-slate-300">
                {index + 1} / {images.length}
            </span>
            {images.length > 1 && (
                <>
                    <button onClick={(e) => { e.stopPropagation(); prev(); }} aria-label="Previous photo" className="absolute left-3 md:left-8 w-12 h-12 rounded-full bg-white/10 hover:bg-neon-green hover:text-black flex items-center justify-center text-white transition-colors">
                        <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); next(); }} aria-label="Next photo" className="absolute right-3 md:right-8 w-12 h-12 rounded-full bg-white/10 hover:bg-neon-green hover:text-black flex items-center justify-center text-white transition-colors">
                        <ChevronRight className="w-6 h-6" />
                    </button>
                </>
            )}
            <AnimatePresence mode="wait">
                <motion.img
                    key={index}
                    src={images[index]}
                    onError={handleImgError}
                    alt={`Venue photo ${index + 1}`}
                    onClick={(e) => e.stopPropagation()}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25 }}
                    className="max-h-[80vh] max-w-[92vw] md:max-w-[80vw] rounded-3xl object-contain shadow-2xl"
                />
            </AnimatePresence>
        </motion.div>
    );
}

function Photo({ src, alt, onClick, className = '', children, eager = false }) {
    return (
        <button type="button" onClick={onClick} className={`group relative overflow-hidden rounded-[2rem] bg-slate-900 border border-white/10 ${className}`}>
            <img
                src={src}
                alt={alt}
                onError={handleImgError}
                loading={eager ? 'eager' : 'lazy'}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            {children}
        </button>
    );
}

/** Photo header for the booking page: a large cover with up to two side photos and a full-screen viewer. */
export default function VenueGallery({ images = [], name, location, rating, sports = [], onBack }) {
    const photos = images.length > 0 ? images : [fallbackImg];
    const [open, setOpen] = useState(null); // index of the photo shown full-screen
    const side = photos.slice(1, 3);
    const extra = photos.length - 3;

    return (
        <section className="relative mb-10">
            <div className={`grid gap-3 h-[320px] md:h-[460px] ${side.length ? 'md:grid-cols-[2fr_1fr]' : ''}`}>
                <Photo src={photos[0]} alt={`${name} cover photo`} onClick={() => setOpen(0)} className="h-full" eager>
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
                    <div className="absolute left-6 right-6 bottom-6 md:left-10 md:bottom-10 text-left">
                        <div className="flex flex-wrap gap-2 mb-4">
                            {sports.map((s) => (
                                <span key={s} className="px-3 py-1 rounded-full bg-neon-green/15 border border-neon-green/30 text-neon-green text-[10px] font-black uppercase tracking-widest backdrop-blur-md">{s}</span>
                            ))}
                        </div>
                        <h1 className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter text-white leading-none mb-3 drop-shadow-lg">{name}</h1>
                        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-200">
                            <span className="flex items-center gap-2"><MapPin className="w-4 h-4 text-neon-pink" />{location}</span>
                            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/10">
                                <Star className="w-4 h-4 text-neon-yellow fill-current" />
                                <span className="font-black text-white">{rating}</span>
                                <span className="text-[10px] uppercase tracking-widest text-slate-400">Community score</span>
                            </span>
                        </div>
                    </div>
                </Photo>

                {side.length > 0 && (
                    <div className={`hidden md:grid gap-3 ${side.length === 2 ? 'grid-rows-2' : ''}`}>
                        {side.map((src, i) => (
                            <Photo key={src} src={src} alt={`${name} photo ${i + 2}`} onClick={() => setOpen(i + 1)} className="h-full">
                                {i === side.length - 1 && extra > 0 && (
                                    <span className="absolute inset-0 bg-black/60 flex items-center justify-center text-2xl font-black text-white">+{extra}</span>
                                )}
                            </Photo>
                        ))}
                    </div>
                )}
            </div>

            <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="absolute top-5 left-5 w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/15 flex items-center justify-center text-white hover:bg-neon-green hover:text-black transition-colors"
            >
                <ArrowLeft className="w-5 h-5" />
            </button>

            {photos.length > 1 && (
                <button
                    type="button"
                    onClick={() => setOpen(0)}
                    className="absolute bottom-5 right-5 flex items-center gap-2 px-4 py-2.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[11px] font-black uppercase tracking-widest text-white hover:bg-white hover:text-black transition-colors"
                >
                    <Images className="w-4 h-4" /> All {photos.length} photos
                </button>
            )}

            {createPortal(
                <AnimatePresence>
                    {open !== null && <Lightbox images={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
                </AnimatePresence>,
                document.body
            )}
        </section>
    );
}
