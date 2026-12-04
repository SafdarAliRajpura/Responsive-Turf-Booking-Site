import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export const NEON = { green: '#39ff14', blue: '#00f3ff', pink: '#ff00ff' };

// Full class strings so Tailwind keeps them
const TONES = {
    green: { icon: 'text-neon-green', label: 'peer-focus:text-neon-green', input: 'focus:border-neon-green/50 focus:shadow-[0_0_20px_rgba(57,255,20,0.12)]' },
    blue: { icon: 'text-neon-blue', label: 'peer-focus:text-neon-blue', input: 'focus:border-neon-blue/50 focus:shadow-[0_0_20px_rgba(0,243,255,0.12)]' },
    pink: { icon: 'text-neon-pink', label: 'peer-focus:text-neon-pink', input: 'focus:border-neon-pink/50 focus:shadow-[0_0_20px_rgba(255,0,255,0.12)]' },
};

/**
 * One input with a leading icon and a floating label: the label sits inside the field
 * and slides up above the text once the field is focused or filled.
 * Password fields get a show/hide toggle.
 * `onFocusChange(name | null)` lets the page tint the 3D scene with this field's colour.
 */
export default function AuthField({ name, label, icon: Icon, tone = 'blue', type = 'text', value, onChange, onFocusChange, autoComplete, inputMode, index = 0 }) {
    const [focused, setFocused] = useState(false);
    const [reveal, setReveal] = useState(false);
    const isPassword = type === 'password';
    const t = TONES[tone];
    const id = `auth-${name}`;

    return (
        <div
            className="group relative motion-safe:animate-[rise-in_0.6s_cubic-bezier(0.22,1,0.36,1)_backwards]"
            style={{ animationDelay: `${150 + index * 70}ms` }}
        >
            <div className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors duration-300 ${focused ? t.icon : 'text-slate-500'}`}>
                <Icon className="w-5 h-5" aria-hidden />
            </div>
            <input
                id={id}
                name={name}
                type={isPassword && reveal ? 'text' : type}
                placeholder=" "
                value={value}
                autoComplete={autoComplete}
                inputMode={inputMode}
                onFocus={() => { setFocused(true); onFocusChange?.(name); }}
                onBlur={() => { setFocused(false); onFocusChange?.(null); }}
                onChange={(e) => onChange(e.target.value)}
                className={`peer w-full h-14 bg-slate-950/60 border border-white/10 rounded-xl pt-5 pb-1.5 pl-12 ${isPassword ? 'pr-12' : 'pr-4'} text-white focus:outline-none transition-all duration-300 hover:border-white/20 ${t.input}`}
            />
            <label
                htmlFor={id}
                className={`absolute left-12 -translate-y-1/2 text-slate-400 pointer-events-none origin-left transition-all duration-200 motion-reduce:transition-none
                    top-[1.05rem] scale-[0.78] font-semibold
                    peer-placeholder-shown:top-1/2 peer-placeholder-shown:scale-100 peer-placeholder-shown:font-normal peer-placeholder-shown:text-slate-500
                    peer-focus:top-[1.05rem] peer-focus:scale-[0.78] peer-focus:font-semibold ${t.label}`}
            >
                {label}
            </label>
            {isPassword && (
                <button
                    type="button"
                    onClick={() => setReveal((r) => !r)}
                    aria-label={reveal ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                    aria-pressed={reveal}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-500 hover:text-white transition-colors focus:outline-none focus-visible:text-white"
                >
                    {reveal ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
            )}
        </div>
    );
}
