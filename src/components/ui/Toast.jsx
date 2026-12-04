import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

const Toast = ({ message, type = 'info', onClose, duration = 3000 }) => {
    useEffect(() => {
        if (message && duration) {
            const timer = setTimeout(() => {
                onClose();
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [message, duration, onClose]);

    const variants = {
        // Small drop-in, so it never slides up over the header
        hidden: { opacity: 0, y: -12, scale: 0.95 },
        visible: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: -8, scale: 0.95 }
    };

    const colors = {
        success: 'border-neon-green text-neon-green shadow-neon-green',
        error: 'border-neon-pink text-neon-pink shadow-neon-pink',
        info: 'border-neon-blue text-neon-blue shadow-neon-blue'
    };

    const icons = {
        success: <CheckCircle className="w-5 h-5" />,
        error: <AlertCircle className="w-5 h-5" />,
        info: <Info className="w-5 h-5" />
    };

    // Sits just below the sticky header so it never covers the nav.
    // The flex wrapper does the centring (framer's transform would override a translate class).
    return (
        <div className="fixed inset-x-0 top-24 z-[100] flex justify-center px-4 pointer-events-none">
        <AnimatePresence>
            {message && (
                <motion.div
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    variants={variants}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    role={type === 'error' ? 'alert' : 'status'}
                    className="w-full max-w-sm pointer-events-none"
                >
                    <div className={`pointer-events-auto flex items-center gap-3 bg-slate-900/90 backdrop-blur-xl border ${colors[type].split(' ')[0]} p-4 rounded-2xl shadow-lg shadow-${colors[type].split('-').pop()}/20`}>
                        <div className={`p-2 rounded-xl bg-white/5 ${colors[type]}`}>
                            {icons[type]}
                        </div>
                        <p className="flex-1 text-white font-medium text-sm">{message}</p>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Dismiss message"
                            className="p-1 hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
        </div>
    );
};

export default Toast;
