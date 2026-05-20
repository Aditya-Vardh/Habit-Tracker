from pathlib import Path

p = Path(r"d:\Projects\tracker\src\components\Dashboard.tsx")
t = p.read_text(encoding="utf-8")

start = t.find("  return (\n    <motionLamp>")
if start == -1:
    start = t.find('  return (\n    <div className={`min-h-screen')
if start == -1:
    raise SystemExit("return block not found")

confetti = t.find("      {/* Confetti */}", start)
z10 = t.find('      <div className="relative z-10">', confetti)
if z10 == -1:
    raise SystemExit("z10 not found")

t = (
    t[:start]
    + "  return (\n    <PageBackground celebrationActive={celebrationActive}>\n"
    + t[confetti:z10]
    + t[z10:]
)

t = t.replace(
    '      {/* Shimmer overlay */}\n      <div className="absolute inset-0 animate-shimmer pointer-events-none opacity-30" />\n\n',
    "",
)

t = t.replace(
    'className="backdrop-blur-2xl bg-black/50 border-b border-white/[0.08] sticky top-0 z-50 shadow-2xl shadow-black/40"',
    'className="premium-header sticky top-0 z-50"',
)

nav_old = """            <div className="inline-flex gap-1 bg-white/5 rounded-2xl p-1.5 border border-white/10 backdrop-blur-sm overflow-x-auto max-w-full">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setCurrentView(item.id)}
                    title={`${item.label} (${item.shortcut})`}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all duration-300 whitespace-nowrap text-sm ${isActive
                      ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-white shadow-lg shadow-cyan-500/30 animate-gradient'
                      : 'text-gray-400 hover:text-white hover:bg-white/10 active:scale-95'}`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                    {item.label}
                  </button>
                );
              })}
            </div>"""

nav_new = """            <PremiumNav items={navItems} active={currentView} onChange={setCurrentView} />"""

if nav_old not in t:
    raise SystemExit("nav block not found")
t = t.replace(nav_old, nav_new)

fab_old = """      {/* ─── Floating settings (mobile) ──────── */}
      <button
        onClick={() => setShowSettings(true)}
        className="fixed bottom-6 right-6 z-50 sm:hidden flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 text-white shadow-lg shadow-cyan-500/30"
        aria-label="Open settings"
      >
        <SettingsIcon className="w-5 h-5" />
      </button>
    </div>"""

fab_new = """      <FloatingActionMenu
        options={[
          { label: 'Focus', icon: Focus, onClick: () => setShowFocusMode(true), accent: 'text-cyan-400' },
          { label: 'AI Coach', icon: Bot, onClick: () => setShowAICoach(true), accent: 'text-purple-400' },
          { label: 'Settings', icon: SettingsIcon, onClick: () => setShowSettings(true), accent: 'text-gray-300' },
        ]}
      />
    </PageBackground>"""

if fab_old not in t:
    raise SystemExit("fab block not found")
t = t.replace(fab_old, fab_new)

p.write_text(t, encoding="utf-8")
print("Dashboard patched OK")
