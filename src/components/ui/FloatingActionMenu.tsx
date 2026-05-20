import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, type LucideIcon } from 'lucide-react';

export type FabOption = {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  accent?: string;
};

type Props = {
  options: FabOption[];
  className?: string;
};

export default function FloatingActionMenu({ options, className = '' }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className={`fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 ${className}`}>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-end gap-2"
          >
            {options.map((opt, i) => {
              const Icon = opt.icon;
              return (
                <motion.button
                  key={opt.label}
                  type="button"
                  initial={{ opacity: 0, y: 12, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ delay: i * 0.05, type: 'spring', stiffness: 400, damping: 28 }}
                  onClick={() => {
                    opt.onClick();
                    setOpen(false);
                  }}
                  className="flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-full bg-zinc-900/95 border border-white/10 text-white shadow-xl shadow-black/40 hover:border-cyan-500/30 hover:bg-zinc-800/95 transition-colors group"
                >
                  <span className="text-sm font-medium text-gray-200 group-hover:text-white">{opt.label}</span>
                  <span className={`flex items-center justify-center w-9 h-9 rounded-full bg-white/10 ${opt.accent ?? ''}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileTap={{ scale: 0.92 }}
        className="flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-lg shadow-cyan-500/35 border border-white/20"
        aria-label={open ? 'Close menu' : 'Quick actions'}
        aria-expanded={open}
      >
        <motion.div animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.2 }}>
          {open ? <X className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
        </motion.div>
      </motion.button>
    </div>
  );
}
