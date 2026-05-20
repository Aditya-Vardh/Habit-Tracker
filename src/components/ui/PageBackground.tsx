import { motion } from 'framer-motion';

type Props = {
  celebrationActive?: boolean;
  children?: React.ReactNode;
};

/** Ambient dashboard background with soft animated orbs */
export default function PageBackground({ celebrationActive, children }: Props) {
  return (
    <div className={`page-bg min-h-screen relative overflow-hidden ${celebrationActive ? 'celebrate-active' : ''}`}>
      <div className="absolute inset-0 bg-[#030712]" />
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-950/20 via-transparent to-violet-950/20" />

      <motion.div
        className="absolute -top-40 -left-40 w-[560px] h-[560px] rounded-full bg-cyan-500/20 blur-[100px]"
        animate={{ x: [0, 40, 0], y: [0, -30, 0], scale: [1, 1.08, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute top-1/2 -right-32 w-[480px] h-[480px] rounded-full bg-violet-600/15 blur-[90px]"
        animate={{ x: [0, -30, 0], y: [0, 40, 0], scale: [1, 0.95, 1] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute bottom-0 left-1/3 w-[400px] h-[400px] rounded-full bg-blue-600/10 blur-[80px]"
        animate={{ opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motionLamp />
      <div className="celebrate-overlay" />
      {children}
    </div>
  );
}
