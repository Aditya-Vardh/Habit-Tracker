import { TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <motion.div
      whileHover={{ y: -1 }}
      className="flex items-center gap-2 group cursor-pointer select-none"
    >
      <div className={`${sizeClasses[size]} relative`}>
        <motion.div
          className="absolute inset-0 rounded-xl bg-gradient-to-br from-white via-zinc-200 to-zinc-400 shadow-lg shadow-white/15"
          animate={{ rotate: [10, 16, 10] }}
          transition={{ duration: 4.5, ease: 'easeInOut', repeat: Infinity }}
        />
        <div className="absolute inset-[2px] bg-black rounded-[10px] flex items-center justify-center border border-white/10">
          <TrendingUp className={`${size === 'sm' ? 'w-4 h-4' : size === 'md' ? 'w-5 h-5' : 'w-7 h-7'} text-white group-hover:scale-110 transition-transform duration-300`} />
        </div>
      </div>
      <span
        className={`font-bold gradient-text transition-all ${
          size === 'sm' ? 'text-lg' : size === 'md' ? 'text-xl' : 'text-2xl'
        }`}
      >
        HabitFlow
      </span>
    </motion.div>
  );
}
