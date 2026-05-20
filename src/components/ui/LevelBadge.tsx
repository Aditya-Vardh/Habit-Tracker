import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, TrendingUp } from 'lucide-react';
import { getXPProgressDetails } from '../../lib/XPSystem';

type Props = {
  xp: number;
  className?: string;
};

export default function LevelBadge({ xp, className = '' }: Props) {
  const [open, setOpen] = useState(false);
  const details = getXPProgressDetails(xp);
  const { level, progressPct, xpInLevel, xpToNext, nextLevel, totalXP } = details;

  return (
    <div
      className={`relative ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <motion.div
        role="button"
        tabIndex={0}
        whileHover={{ scale: 1.04, y: -1 }}
        whileTap={{ scale: 0.98 }}
        className="flex items-center gap-2.5 h-10 pl-2.5 pr-3 rounded-xl bg-white/[0.06] border border-white/[0.10] hover:border-white/25 hover:bg-white/[0.1] transition-colors cursor-pointer select-none"
        aria-label={`Level ${level.level}, ${totalXP} XP. Hover for details.`}
      >
        <div className="relative w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center overflow-hidden">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 32 32">
            <circle cx="16" cy="16" r="13" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
            <circle
              cx="16"
              cy="16"
              r="13"
              fill="none"
              stroke="white"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 13}
              strokeDashoffset={2 * Math.PI * 13 * (1 - progressPct / 100)}
              className="transition-all duration-700"
            />
          </svg>
          <motion.div animate={open ? { scale: [1, 1.2, 1], rotate: [0, -8, 8, 0] } : {}} transition={{ duration: 0.5 }}>
            <Zap className="relative w-3.5 h-3.5 text-white" />
          </motion.div>
        </div>
        <div className="flex flex-col justify-center min-w-0">
          <span className="text-xs font-bold text-white leading-none tabular-nums">Lv.{level.level}</span>
          <span className="text-[10px] text-zinc-500 leading-tight truncate max-w-[72px]">{level.title}</span>
        </div>
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="absolute right-0 top-[calc(100%+8px)] z-[60] w-72 premium-card p-4 border-white/15 shadow-2xl shadow-black/60"
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Your XP</p>
                <p className="text-2xl font-bold text-white tabular-nums">{totalXP.toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-zinc-400">Level {level.level}</p>
                <p className="text-sm font-semibold text-white">{level.title}</p>
              </div>
            </div>

            <div className="mb-3">
              <div className="flex justify-between text-[10px] text-zinc-500 mb-1.5">
                <span>Progress to {nextLevel ? `Lv.${nextLevel.level}` : 'max'}</span>
                <span className="text-white font-medium">{progressPct}%</span>
              </div>
              <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
                  className="h-full progress-bar-mono rounded-full"
                />
              </div>
            </div>

            {nextLevel && xpToNext > 0 ? (
              <p className="text-xs text-zinc-400 mb-3">
                <span className="text-white font-semibold">{xpToNext} XP</span> until {nextLevel.title}
              </p>
            ) : (
              <p className="text-xs text-zinc-400 mb-3">Max level reached — legendary!</p>
            )}

            <div className="pt-3 border-t border-white/[0.08] space-y-1.5">
              <p className="text-[10px] uppercase tracking-wider text-zinc-600 font-semibold mb-1">Earn XP</p>
              {[
                { label: 'Complete a habit', xp: '+10' },
                { label: 'Complete a task', xp: '+15' },
                { label: 'Streak bonus', xp: 'up to +50' },
              ].map((row) => (
                <div key={row.label} className="flex justify-between text-xs">
                  <span className="text-zinc-500">{row.label}</span>
                  <span className="text-white font-medium tabular-nums">{row.xp}</span>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-1.5 text-[10px] text-zinc-600">
              <TrendingUp className="w-3 h-3" />
              <span>{xpInLevel} XP earned this level</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
