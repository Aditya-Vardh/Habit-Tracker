import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

type Props = {
  title: string;
  subtitle: string;
  hint?: string;
  actionLabel?: string;
  actionIcon?: LucideIcon;
  onAction?: () => void;
};

/** Aligned page header: title block + primary CTA on one baseline row */
export default function ViewHeader({
  title,
  subtitle,
  hint,
  actionLabel,
  actionIcon: ActionIcon,
  onAction,
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0 flex-1">
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{title}</h2>
        <p className="text-sm text-gray-400 mt-1">{subtitle}</p>
        {hint && <p className="text-xs text-gray-500 mt-0.5">{hint}</p>}
      </div>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn-primary w-full sm:w-auto shrink-0 h-11 px-5"
        >
          {ActionIcon && <ActionIcon className="w-4 h-4" />}
          {actionLabel}
        </button>
      )}
    </motion.div>
  );
}
