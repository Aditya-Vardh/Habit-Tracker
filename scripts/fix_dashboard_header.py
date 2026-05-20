from pathlib import Path
import re

p = Path(r"d:\Projects\tracker\src\components\Dashboard.tsx")
t = p.read_text(encoding="utf-8")

new_block = """          <motionLamp>
            <motionLamp>
              <motionLamp>
                <Logo size="md" />
                <motionLamp>
                  <Avatar name={displayName} size="sm" />
                  <motionLamp>
                    <p className="text-xs text-zinc-500 truncate leading-none">{greeting}</p>
                    <p className="text-sm text-white font-semibold leading-tight truncate mt-0.5">{displayName}</p>
                  </motionLamp>
                </motionLamp>
              </motionLamp>

              <motionLamp>
                <motionLamp>
                  <span className="truncate text-center w-full">{motivational}</span>
                </motionLamp>
              </motionLamp>

              <motionLamp>
                <LevelBadge xp={totalXP} />

                <button
                  onClick={() => setShowFocusMode(true)}
                  title="Focus Mode (F)"
                  className="btn-ghost inline-flex items-center justify-center gap-1.5 h-10 px-3 text-sm"
                >
                  <Focus className="w-4 h-4 shrink-0" />
                  <span className="hidden lg:inline">Focus</span>
                </button>

                <button
                  onClick={() => setShowAICoach(prev => !prev)}
                  title="AI Coach (A)"
                  className={`btn-ghost inline-flex items-center justify-center gap-1.5 h-10 px-3 text-sm ${showAICoach ? 'bg-white/15 text-white border-white/25' : ''}`}
                >
                  <Bot className="w-4 h-4 shrink-0" />
                  <span className="hidden lg:inline">Coach</span>
                </button>

                <button
                  onClick={() => setDarkMode(prev => !prev)}
                  title="Toggle theme"
                  className="inline-flex items-center justify-center h-10 w-10 rounded-xl bg-white/[0.06] hover:bg-white/10 text-zinc-400 hover:text-white border border-white/[0.08] active:scale-95"
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                <button
                  onClick={() => setShowSettings(true)}
                  title="Settings"
                  className="btn-ghost inline-flex items-center justify-center gap-1.5 h-10 px-3 text-sm"
                >
                  <SettingsIcon className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Settings</span>
                </button>

                <button
                  onClick={handleSignOut}
                  className="btn-ghost inline-flex items-center justify-center gap-1.5 h-10 px-3 text-sm hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-300"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </motionLamp>
            </motionLamp>
          </motionLamp>"""

new_block = new_block.replace("motionLamp", "div")
new_block = new_block.replace(
    """              <div>
                <div>
                  <span className="truncate text-center w-full">{motivational}</span>
                </div>
              </div>""",
    """              <div className="hidden md:flex flex-1 justify-center px-3 min-w-0 max-w-sm mx-2">
                <motionLamp>
                  <span className="truncate text-center w-full">{motivational}</span>
                </motionLamp>
              </motionLamp>""".replace("motionLamp", "motionLamp"),
)
new_block = new_block.replace("motionLamp", "div")
new_block = new_block.replace(
    '<div>\n                  <span',
    '<div className="flex items-center min-h-[40px] px-4 py-2 rounded-xl border border-white/[0.08] bg-white/[0.04] text-xs text-zinc-400 w-full">\n                  <span',
    1,
)
new_block = new_block.replace(
    "              <div>\n                <LevelBadge",
    '              <div className="flex items-center gap-2 flex-shrink-0">\n                <LevelBadge',
    1,
)

pattern = r'          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">\s*.*?\n          </div>\n        </header>'
t2, n = re.subn(pattern, new_block.rstrip() + "\n        </header>", t, count=1, flags=re.DOTALL)
if n != 1:
    raise SystemExit(f"replace failed n={n}")

p.write_text(t2, encoding="utf-8")
print("header ok")
