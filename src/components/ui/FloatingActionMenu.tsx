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
                  className="flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-full bg-zinc-950/95 border border-white/12 text-white shadow-xl shadow-black/50 hover:border-white/25 hover:bg-zinc-900/95 transition-all duration-300 group"
                >
                  <span className="text-sm font-medium text-zinc-300 group-hover:text-white transition-colors">{opt.label}</span>
                  <span className={`flex items-center justify-center w-9 h-9 rounded-full bg-white/10 group-hover:bg-white/15 transition-colors ${opt.accent ?? ''}`}>
                    <Icon className="w-4 h-4 text-white" />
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
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.92 }}
        className="flex items-center justify-center w-14 h-14 rounded-full bg-white text-zinc-950 shadow-lg shadow-black/50 border border-white/20"
        aria-label={open ? 'Close menu' : 'Quick actions'}
        aria-expanded={open}
      >
        <motion.div animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}>
          {open ? <X className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
        </motion.div>
      </motion.button>
    </div>
  );
}
