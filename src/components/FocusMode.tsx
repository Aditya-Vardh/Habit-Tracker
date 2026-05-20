import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Play, Pause, RotateCcw, Focus, Check } from 'lucide-react';

interface FocusModeProps {
    onClose: () => void;
    habitName?: string;
}

const PRESETS = [
    { label: '25 min', seconds: 25 * 60 },
    { label: '45 min', seconds: 45 * 60 },
    { label: '60 min', seconds: 60 * 60 },
];

export default function FocusMode({ onClose, habitName }: FocusModeProps) {
    const [selectedPreset, setSelectedPreset] = useState(0); // index into PRESETS
    const [timeLeft, setTimeLeft] = useState(PRESETS[0].seconds);
    const [running, setRunning] = useState(false);
    const [done, setDone] = useState(false);
    const intervalRef = useRef<number | null>(null);

    // Keyboard shortcut: ESC closes
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [onClose]);

    const reset = useCallback((presetIdx: number = selectedPreset) => {
        if (intervalRef.current) window.clearInterval(intervalRef.current);
        setRunning(false);
        setDone(false);
        setTimeLeft(PRESETS[presetIdx].seconds);
    }, [selectedPreset]);

    const toggleTimer = () => {
        if (done) { reset(); return; }
        setRunning(r => !r);
    };

    useEffect(() => {
        if (running) {
            intervalRef.current = window.setInterval(() => {
                setTimeLeft(t => {
                    if (t <= 1) {
                        window.clearInterval(intervalRef.current!);
                        setRunning(false);
                        setDone(true);
                        return 0;
                    }
                    return t - 1;
                });
            }, 1000);
        } else {
            if (intervalRef.current) window.clearInterval(intervalRef.current);
        }
        return () => { if (intervalRef.current) window.clearInterval(intervalRef.current); };
    }, [running]);

    const total = PRESETS[selectedPreset].seconds;
    const progress = (timeLeft / total) * 100;
    const pct = 1 - timeLeft / total;
    const r = 100;
    const circ = 2 * Math.PI * r;

    const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
    const ss = String(timeLeft % 60).padStart(2, '0');

    return (
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-2xl flex flex-col items-center justify-center transition-all">
            {/* Ambient glow */}
            <div className="absolute inset-0 pointer-events-none">
                <div className={`absolute w-[680px] h-[680px] rounded-full blur-3xl top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-1000 ${done ? 'bg-white/12' : running ? 'bg-white/10' : 'bg-white/6'}`} />
            </div>

            {/* Close button */}
            <button
                onClick={onClose}
                className="absolute top-6 right-6 p-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-gray-400 hover:text-white transition-all border border-white/[0.08]"
            >
                <X className="w-5 h-5" />
            </button>

            <div className="relative z-10 w-full max-w-[520px] px-4 sm:px-0 animate-fade-in">
                <div className="premium-card p-6 sm:p-8 border-white/15 shadow-2xl shadow-black/60">
                {/* Header */}
                <div className="text-center">
                    <div className="flex items-center justify-center gap-2 mb-2">
                        <Focus className="w-5 h-5 text-white" />
                        <span className="text-white/80 text-sm font-semibold tracking-[0.22em] uppercase">Focus Mode</span>
                    </div>
                    {habitName && (
                        <p className="text-gray-400 text-base">{habitName}</p>
                    )}
                </div>

                {/* Timer ring */}
                <div className="mt-8 flex items-center justify-center">
                  <div className="relative w-64 h-64">
                    <svg className="w-64 h-64 -rotate-90" viewBox="0 0 220 220">
                        <circle cx="110" cy="110" r={r} stroke="rgba(255,255,255,0.06)" strokeWidth="6" fill="none" />
                        <circle
                            cx="110" cy="110" r={r}
                            stroke={done ? '#ffffff' : running ? '#ffffff' : '#a1a1aa'}
                            strokeWidth="6"
                            fill="none"
                            strokeDasharray={circ}
                            strokeDashoffset={circ * pct}
                            strokeLinecap="round"
                            className="transition-all duration-1000 ease-linear"
                            style={{ filter: `drop-shadow(0 0 14px ${done ? '#ffffff' : running ? '#ffffff' : '#a1a1aa'})` }}
                        />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        {done ? (
                            <div className="text-center animate-scale-in">
                                <Check className="w-14 h-14 text-white mx-auto mb-1" />
                                <p className="text-white/85 font-semibold text-sm">Session Complete</p>
                            </div>
                        ) : (
                            <>
                                <span className="text-6xl font-black text-white tabular-nums tracking-tighter">{mm}:{ss}</span>
                                <span className="text-gray-500 text-sm mt-1">{running ? 'in focus' : 'ready'}</span>
                            </>
                        )}
                    </div>
                  </div>
                </div>

                {/* Preset buttons */}
                {!running && !done && (
                    <div className="mt-7 flex gap-2 justify-center">
                        {PRESETS.map((p, i) => (
                            <button
                                key={p.label}
                                onClick={() => { setSelectedPreset(i); reset(i); }}
                                className={`h-10 px-4 rounded-xl text-sm font-semibold transition-all border active:scale-95 ${selectedPreset === i
                                    ? 'bg-white/[0.14] text-white border-white/25'
                                    : 'bg-white/[0.05] text-gray-400 border-white/[0.08] hover:bg-white/10 hover:text-white'}`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                )}

                {/* Controls */}
                <div className="mt-8 flex items-center justify-center gap-4">
                    <button
                        onClick={() => reset()}
                        className="btn-ghost h-12 w-12 p-0 inline-flex items-center justify-center"
                        title="Reset"
                    >
                        <RotateCcw className="w-5 h-5" />
                    </button>

                    <button
                        onClick={toggleTimer}
                        className={`h-12 px-10 rounded-2xl font-bold text-white text-lg shadow-xl transition-all active:scale-95 border ${done
                            ? 'bg-white text-zinc-950 border-white/20 shadow-white/10'
                            : running
                              ? 'bg-white/[0.12] hover:bg-white/[0.16] border-white/20 shadow-black/40'
                              : 'bg-white text-zinc-950 border-white/20 shadow-white/10 hover:bg-white/90'}`}
                    >
                        {done ? (
                            <span className="flex items-center gap-2"><RotateCcw className="w-5 h-5" /> Again</span>
                        ) : running ? (
                            <span className="flex items-center gap-2"><Pause className="w-5 h-5" /> Pause</span>
                        ) : (
                            <span className="flex items-center gap-2"><Play className="w-5 h-5" /> Start</span>
                        )}
                    </button>
                </div>

                {done && (
                    <div className="text-center animate-fade-in">
                        <p className="mt-7 text-white/65 text-sm">Great session — you earned XP for staying focused.</p>
                        <button onClick={onClose} className="mt-3 text-white/80 text-sm hover:text-white transition-colors">
                            Return to Dashboard →
                        </button>
                    </div>
                )}
                </div>
            </div>
        </div>
    );
}
