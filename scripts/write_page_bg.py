from pathlib import Path

content = r"""import { motion } from 'framer-motion';

type Props = {
  celebrationActive?: boolean;
  children?: React.ReactNode;
};

export default function PageBackground({ celebrationActive, children }: Props) {
  return (
    <div className={`page-bg min-h-screen relative overflow-hidden ${celebrationActive ? 'celebrate-active' : ''}`}>
      <motionLamp />
      <motionLamp />

      <motion.div
        className="absolute -top-48 left-1/4 w-[520px] h-[520px] rounded-full bg-white/[0.04] blur-[120px] pointer-events-none"
        animate={{ x: [0, 30, 0], y: [0, -20, 0], opacity: [0.5, 0.8, 0.5] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute top-1/3 -right-24 w-[440px] h-[440px] rounded-full bg-zinc-500/[0.06] blur-[100px] pointer-events-none"
        animate={{ x: [0, -25, 0], y: [0, 30, 0], opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -bottom-32 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full bg-white/[0.03] blur-[90px] pointer-events-none"
        animate={{ opacity: [0.3, 0.55, 0.3], scale: [1, 1.05, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="celebrate-overlay" />
      {children}
    </TAG_ROOT>
  );
}
"""

tag_open = "<" + "div"
tag_close = "</" + "motionLamp>"
content = content.replace("<motionLamp />", tag_open + ' className="absolute inset-0 bg-black" />')
content = content.replace("<motionLamp />", tag_open + ' className="absolute inset-0 page-noise" />', 1)
content = content.replace("<motionLamp />", tag_open + ' className="absolute inset-0 page-grid" />', 1)
content = content.replace("</TAG_ROOT>", "</" + "div>")
content = content.replace("motionLamp", "div")

Path(r"d:\Projects\tracker\src\components\ui\PageBackground.tsx").write_text(content, encoding="utf-8")
print("written")
