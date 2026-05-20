import { motion } from 'framer-motion';

export type StatPillItem<T extends string> = {
  id: T;
  label: string;
  count: number;
  colorClass?: string;
};

type Props<T extends string> = {
  items: StatPillItem<T>[];
  active: T;
  onChange: (id: T) => void;
};

export default function StatPills<T extends string>({ items, active, onChange }: Props<T>) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08, duration: 0.35 }}
      className="grid grid-cols-2 sm:grid-cols-4 gap-3"
    >
      {items.map((item) => {
        const isActive = active === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`stat-pill relative p-4 rounded-2xl text-left transition-all duration-300 border hover:scale-[1.02] active:scale-[0.98] ${
              isActive
                ? 'stat-pill-active bg-white/[0.1] border-white/25 shadow-lg shadow-white/5'
                : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.06] hover:border-white/15'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="stat-pill-glow"
                className="absolute inset-0 rounded-2xl ring-1 ring-white/20"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            <p className={`relative text-2xl font-bold tabular-nums ${item.colorClass ?? 'text-white'}`}>
              {item.count}
            </p>
            <p className="relative text-xs text-gray-500 mt-1 font-medium">{item.label}</p>
          </button>
        );
      })}
    </motion.div>
  );
}
