from pathlib import Path

# Auth hero
auth = Path(r"d:\Projects\tracker\src\components\Auth.tsx")
t = auth.read_text(encoding="utf-8")

if "import Lamp from" not in t:
    t = t.replace(
        "import { useAuth } from '../contexts/AuthContext';",
        "import { useAuth } from '../contexts/AuthContext';\nimport Lamp from './ui/Lamp';",
    )

hero_old = """        <motionLamp>
          <Logo size="lg" />
        </motionLamp>
        <motionLamp>
          <Sparkles className="w-3.5 h-3.5" /> Premium habit & task tracker
        </motionLamp>
        <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white tracking-tight leading-[1.08] mb-5">"""

hero_old = """        <div className="mb-8"><Logo size="lg" /></div>
        <motionLamp>
          <Sparkles className="w-3.5 h-3.5" /> Premium habit & task tracker
        </motionLamp>
        <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white tracking-tight leading-[1.08] mb-5">"""

hero_old = """        <div className="mb-8"><Logo size="lg" /></div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-semibold tracking-wide mb-6">
          <Sparkles className="w-3.5 h-3.5" /> Premium habit & task tracker
        </div>
        <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white tracking-tight leading-[1.08] mb-5">"""

hero_new = """        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-6">
          <Logo size="lg" />
        </motion.div>
        <Lamp className="mb-2" />
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-semibold tracking-wide mb-6"
        >
          <Sparkles className="w-3.5 h-3.5" /> Premium habit & task tracker
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6 }}
          className="text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white tracking-tight leading-[1.08] mb-5"
        >"""

if hero_old in t:
    t = t.replace(hero_old, hero_new)
    t = t.replace(
        """        </h1>
        <p className="text-lg text-gray-400 leading-relaxed mb-10 max-w-md">
          HabitFlow combines streaks, tasks, focus sessions, and insights — so you stay consistent without juggling five apps.
        </p>""",
        """        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          className="text-lg text-gray-400 leading-relaxed mb-10 max-w-md"
        >
          HabitFlow combines streaks, tasks, focus sessions, and insights — so you stay consistent without juggling five apps.
        </motion.p>""",
        1,
    )
else:
    print("Auth hero block not found")

t = t.replace(
    'className="backdrop-blur-2xl bg-black/60 rounded-3xl shadow-2xl shadow-black/60 border border-white/[0.08] p-8 space-y-6"',
    'className="premium-card backdrop-blur-2xl bg-black/60 rounded-3xl shadow-2xl shadow-black/60 border border-white/[0.08] p-8 space-y-6"',
)

auth.write_text(t, encoding="utf-8")
print("Auth patched")

# TodayView
today = Path(r"d:\Projects\tracker\src\components\TodayView.tsx")
tv = today.read_text(encoding="utf-8")
if "framer-motion" not in tv:
    tv = tv.replace(
        "import { useState, useEffect, useRef } from 'react';",
        "import { useState, useEffect, useRef } from 'react';\nimport { motion } from 'framer-motion';",
    )

tv = tv.replace("glass-card p-6 border-white/[0.07]", "premium-card p-6 border-white/[0.07]")
tv = tv.replace(
    'glass-card p-8 border-white/[0.07] shadow-2xl',
    'premium-card p-8 border-white/[0.07] shadow-2xl',
)
tv = tv.replace(
    """      <div className="flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.07] backdrop-blur-sm">""",
    """      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="insight-banner flex items-center gap-3 px-5 py-3.5 rounded-2xl backdrop-blur-sm"
      >""",
)
tv = tv.replace(
    """        <p className="text-sm text-gray-300 flex-1">{motivational}</p>
      </div>""",
    """        <p className="text-sm text-gray-300 flex-1">{motivational}</p>
      </motion.div>""",
)

tv = tv.replace(
    "  return (\n    <div className=\"space-y-6 animate-fade-in\">",
    "  return (\n    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className=\"space-y-6\">",
)
tv = tv.replace("\n    </div>\n  );\n}", "\n    </motion.div>\n  );\n}", 1)

today.write_text(tv, encoding="utf-8")
print("TodayView patched")
