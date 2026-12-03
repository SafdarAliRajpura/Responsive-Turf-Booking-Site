import React from 'react';
import { Check, LayoutGrid } from 'lucide-react';

/** Courts for the selected sport as selectable cards. `lookup[label]` holds { name, category, price }. */
export default function CourtPicker({ courts = [], lookup = {}, value, onChange }) {
    if (courts.length === 0) {
        return <p className="text-sm text-slate-500">No courts are listed for this sport yet.</p>;
    }
    return (
        <div className="grid sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Choose a court">
            {courts.map((label) => {
                const info = lookup[label] || {};
                const selected = value === label;
                return (
                    <button
                        key={label}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onChange(label)}
                        className={`relative flex items-center gap-4 rounded-2xl border p-4 text-left transition-all ${selected
                            ? 'bg-neon-green/10 border-neon-green shadow-[0_0_25px_rgba(57,255,20,0.15)]'
                            : 'bg-slate-950 border-white/10 hover:border-white/30'}`}
                    >
                        <span className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center border ${selected ? 'bg-neon-green text-black border-neon-green' : 'bg-white/5 text-neon-blue border-white/10'}`}>
                            {selected ? <Check className="w-5 h-5" /> : <LayoutGrid className="w-5 h-5" />}
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block font-black text-white truncate">{info.name || label}</span>
                            {info.category && <span className="block text-[11px] font-bold uppercase tracking-widest text-slate-500 truncate">{info.category}</span>}
                        </span>
                        {info.price > 0 && (
                            <span className="text-right shrink-0">
                                <span className="block text-lg font-black text-white">₹{info.price}</span>
                                <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-500">per hour</span>
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
