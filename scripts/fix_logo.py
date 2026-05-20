from pathlib import Path

p = Path(r"d:\Projects\tracker\src\components\Logo.tsx")
t = p.read_text(encoding="utf-8")
old = "    <div>\n      <div>"
new = "    <motionLamp>\n      <motionLamp>"
new = new.replace("motionLamp", "div")
new = (
    '    <div className="flex items-center gap-2 group cursor-pointer">\n'
    '      <div className={`${sizeClasses[size]} relative`}>'
)
if old in t:
    t = t.replace(old, new, 1)
    p.write_text(t, encoding="utf-8")
    print("ok")
else:
    print("not found", repr(t[:200]))
