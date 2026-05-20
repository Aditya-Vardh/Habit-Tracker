from pathlib import Path

p = Path(r"d:\Projects\tracker\src\components\HistoryView.tsx")
t = p.read_text(encoding="utf-8")

start = t.index("  const statCards = [")
end = t.index("      {/* Trend Insight */}")

new_block = r"""  const statCards = [
    { label: 'Completed', value: animCompleted, icon: CheckCircle },
    { label: 'Missed', value: animMissed, icon: XCircle },
    { label: 'Success Rate', value: `${animRate}%`, icon: TrendingUp },
    { label: 'Tasks Done', value: animTasks, icon: Award },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className="view-page">
      <ViewHeader
        title="History & Analytics"
        subtitle="Review your past achievements and discover patterns"
        hint="Filter by date or switch between habit logs, calendar, and tasks"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.35 }}
              whileHover={{ y: -3, scale: 1.02 }}
              className="premium-card p-5 group cursor-default"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center group-hover:bg-white/10 group-hover:border-white/15 transition-colors">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <span className="text-2xl font-bold text-white tabular-nums">{card.value}</span>
              </div>
              <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide">{card.label}</p>
            </motion.div>
          );
        })}
      </div>

"""

t = t[:start] + new_block + t[end:]

t = t.replace(
    "bg-green-500/[0.08] border-green-500/20' : 'bg-yellow-500/[0.08] border-yellow-500/20",
    "bg-white/[0.06] border-white/15' : 'bg-white/[0.04] border-white/10",
)
t = t.replace('className="w-5 h-5 text-cyan-400"', 'className="w-5 h-5 text-white"')
t = t.replace('color="#22d3ee"', 'color="#ffffff"')
t = t.replace('color="#a78bfa"', 'color="#a1a1aa"')
t = t.replace(
    'className="h-full bg-gradient-to-r from-blue-400 to-purple-500 rounded-full transition-all duration-700"',
    'className="h-full progress-bar-mono rounded-full transition-all duration-700 opacity-70"',
)
t = t.replace("focus:ring-cyan-400/40", "focus:ring-white/20")

closing = "      </div>\n    </div>\n  );\n}"
if closing in t:
    t = t.replace(closing, "      </div>\n    </motion.div>\n  );\n}", 1)

p.write_text(t, encoding="utf-8")
print("HistoryView patched")
