import { motion } from 'framer-motion';

type Props = {
  celebrationActive?: boolean;
  children?: React.ReactNode;
};

export default function PageBackground({ celebrationActive, children }: Props) {
  return (
    <div className={`page-bg min-h-screen relative overflow-hidden ${celebrationActive ? 'celebrate-active' : ''}`}>
      <div className="absolute inset-0" style={{ background: 'var(--bg-base)' }} />
      <div className="absolute inset-0 page-noise" />
      <div className="absolute inset-0 page-grid" />

      <motion.div
        className="absolute -top-48 left-1/4 w-[520px] h-[520px] rounded-full blur-[120px] pointer-events-none"
        style={{ background: 'var(--orb-1)' }}
        animate={{ x: [0, 30, 0], y: [0, -20, 0], opacity: [0.5, 0.8, 0.5] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute top-1/3 -right-24 w-[440px] h-[440px] rounded-full blur-[100px] pointer-events-none"
        style={{ background: 'var(--orb-2)' }}
        animate={{ x: [0, -25, 0], y: [0, 30, 0], opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -bottom-32 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full blur-[90px] pointer-events-none"
        style={{ background: 'var(--orb-3)' }}
        animate={{ opacity: [0.3, 0.55, 0.3], scale: [1, 1.05, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="celebrate-overlay" />
      {children}
    </div>
  );
}
