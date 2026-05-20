from pathlib import Path

p = Path(r"d:\Projects\tracker\src\components\Dashboard.tsx")
t = p.read_text(encoding="utf-8")
t = t.replace("motionLamp", "motionLamp")
t = t.replace("motionLamp", "div")

t = t.replace(
    "              <div>\n                <Logo size=\"md\" />",
    '              <motionLamp>',
    1,
)
t = t.replace(
    "              <motionLamp>",
    '              <div className="flex items-center gap-3 min-w-0 flex-shrink-0">',
    1,
)
t = t.replace("motionLamp", "div")

t = t.replace(
    "                <div>\n                  <Avatar name={displayName} size=\"sm\" />",
    '                <div className="hidden sm:flex items-center gap-2.5">\n                  <Avatar name={displayName} size="sm" />',
    1,
)

t = t.replace(
    """              <div>
                <motionLamp>
                  <span className="truncate text-center w-full">{motivational}</span>
                </motionLamp>
              </motionLamp>""".replace("motionLamp", "div"),
    """              <div className="hidden md:flex flex-1 justify-center px-3 min-w-0 max-w-sm mx-2">
                <div className="flex items-center min-h-[40px] px-4 py-2 rounded-xl border border-white/[0.08] bg-white/[0.04] text-xs text-zinc-400 w-full">
                  <span className="truncate text-center w-full">{motivational}</span>
                </div>
              </div>""",
    1,
)

# fallback if structure is nested divs only
old_center = """              <div>
                <motionLamp>
                  <span className="truncate text-center w-full">{motivational}</span>
                </motionLamp>
              </motionLamp>""".replace("motionLamp", "div")
if old_center in t:
    t = t.replace(old_center, """              <div className="hidden md:flex flex-1 justify-center px-3 min-w-0 max-w-sm mx-2">
                <div className="flex items-center min-h-[40px] px-4 py-2 rounded-xl border border-white/[0.08] bg-white/[0.04] text-xs text-zinc-400 w-full">
                  <span className="truncate text-center w-full">{motivational}</span>
                </div>
              </div>""", 1)

t = t.replace(
    "              <motionLamp>\n                <LevelBadge",
    '              <div className="flex items-center gap-2 flex-shrink-0">\n                <LevelBadge',
    1,
)
t = t.replace("motionLamp", "div")

p.write_text(t, encoding="utf-8")
print("classes ok")
