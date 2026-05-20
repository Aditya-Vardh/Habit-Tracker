import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

export type NavItem<T extends string> = {
  id: T;
  label: string;
  icon: LucideIcon;
  shortcut?: string;
};

type Props<T extends string> = {
  items: NavItem<T>[];
  active: T;
  onChange: (id: T) => void;
};

export default function PremiumNav<T extends string>({ items, active, onChange }: Props<T>) {
  return (
    <div className="premium-nav">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            title={item.shortcut ? `${item.label} (${item.shortcut})` : item.label}
            className={`premium-nav-btn relative z-10 flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
              isActive ? 'text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="nav-pill"
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 shadow-lg shadow-cyan-500/25"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
            <Icon className={`relative w-4 h-4 ${isActive ? 'text-white' : ''}`} />
            <span className="relative">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
