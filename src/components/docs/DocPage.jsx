// Shared layout for the legal pages (Terms, Privacy): title, plain-language summary,
// a contents menu that follows your reading, and numbered sections.
import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import Header from '../common/Header';
import Footer from '../common/Footer';
import { DocTocChips, DocTocList, accentClasses, useReading, useReadingMinutes } from './DocToc';

const GLOWS = {
    green: ['bg-neon-green/5', 'bg-neon-blue/5'],
    blue: ['bg-neon-blue/5', 'bg-purple-500/5'],
};

export function DocSection({ id, number, title, icon: Icon, accent = 'green', children }) {
    const a = accentClasses(accent);
    return (
        <motion.section
            id={id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '0px 0px -10% 0px' }}
            className="mb-14 scroll-mt-36 focus:outline-none"
            aria-labelledby={`${id}-title`}
        >
            <div className="flex items-center gap-4 mb-5">
                <div className={`w-10 h-10 rounded-xl ${a.soft} border ${a.border} flex items-center justify-center ${a.text}`}>
                    <Icon size={18} aria-hidden />
                </div>
                <h2 id={`${id}-title`} className="text-xl md:text-2xl font-black tracking-tight text-white">
                    <span className="text-slate-600 mr-2 tabular-nums">{String(number).padStart(2, '0')}</span>{title}
                </h2>
                <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent ml-2" />
            </div>
            <div className="bg-slate-900/30 backdrop-blur-xl border border-white/5 rounded-[2rem] p-7 md:p-9 text-slate-300 leading-relaxed text-[15px] space-y-4 [&_strong]:text-white [&_a]:underline [&_a]:underline-offset-2">
                {children}
            </div>
        </motion.section>
    );
}

/** Bulleted list styled for the doc cards */
export function DocList({ items, accent = 'green' }) {
    const a = accentClasses(accent);
    return (
        <ul className="space-y-2.5">
            {items.map((item, i) => (
                <li key={i} className="flex gap-3">
                    <span className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${a.bg}`} aria-hidden />
                    <span>{item}</span>
                </li>
            ))}
        </ul>
    );
}

/**
 * sections: [{ id, title, short?, icon, body }]
 * summary:  short plain-language overview shown above the sections
 */
export default function DocPage({ accent = 'green', titleTop, titleBottom, updated, summary, sections }) {
    const article = useRef(null);
    const ids = sections.map((s) => s.id);
    const { active, progress } = useReading(ids, article);
    const minutes = useReadingMinutes(article);
    const a = accentClasses(accent);
    const [glowA, glowB] = GLOWS[accent] || GLOWS.green;

    return (
        <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-neon-green selection:text-black">
            <Header />

            <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
                <div className={`absolute top-[-10%] right-[-10%] w-[600px] h-[600px] ${glowA} rounded-full blur-[120px]`} />
                <div className={`absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] ${glowB} rounded-full blur-[100px]`} />
            </div>

            <main className="relative z-10 pt-16 lg:pt-24 pb-32 px-6">
                <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-10 lg:gap-16">
                    <aside className="lg:w-72 shrink-0">
                        <div className="lg:sticky lg:top-28 space-y-10">
                            <div>
                                <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter leading-none">
                                    {titleTop}<br /><span className={a.text}>{titleBottom}</span>
                                </h1>
                                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mt-4">Last updated {updated}</p>
                            </div>
                            <DocTocList sections={sections} active={active} progress={progress} minutes={minutes} accent={accent} />
                        </div>
                    </aside>

                    <div className="flex-1 min-w-0 max-w-3xl">
                        <DocTocChips sections={sections} active={active} progress={progress} accent={accent} />
                        <article ref={article}>
                            {summary && (
                                <div className={`mb-14 rounded-[2rem] border ${a.border} ${a.soft} p-7 md:p-8`}>
                                    <p className={`text-[11px] font-black uppercase tracking-[0.25em] mb-3 ${a.text}`}>In short</p>
                                    <div className="text-slate-200 leading-relaxed space-y-3">{summary}</div>
                                </div>
                            )}
                            {sections.map((s, i) => (
                                <DocSection key={s.id} id={s.id} number={i + 1} title={s.title} icon={s.icon} accent={accent}>
                                    {s.body}
                                </DocSection>
                            ))}
                        </article>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
