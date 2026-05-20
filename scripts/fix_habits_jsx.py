from pathlib import Path

p = Path(r"d:\Projects\tracker\src\components\HabitsView.tsx")
t = p.read_text(encoding="utf-8")

# File contains typo tag "motionLamp" — fix to div
tag = "motionLamp"
bad = (
    f"                  </{tag}>\n"
    f"                  <{tag}>\n"
    '                    className="w-11 h-11 rounded-xl flex items-center justify-center text-lg shadow-lg transition-transform duration-300 group-hover:scale-110 shrink-0"\n'
    "                    style={{ backgroundColor: habit.color + '22', border: `1.5px solid ${habit.color}44` }}\n"
    "                  >\n"
    "                    <span style={{ color: habit.color }}>{habit.icon}</span>\n"
    f"                  </{tag}>"
)

good = bad.replace(tag, "div")

if bad not in t:
    raise SystemExit("block not found")

t = t.replace(bad, good)
p.write_text(t, encoding="utf-8")
print("fixed")
