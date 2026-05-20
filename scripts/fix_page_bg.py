from pathlib import Path

p = Path(r"d:\Projects\tracker\src\components\ui\PageBackground.tsx")
t = p.read_text(encoding="utf-8")
tag = "motionLamp"
t = t.replace(tag, "motionLamp")
t = t.replace("motionLamp", "div")

# Fix duplicate or missing layers after bg-black
needle = '      <div className="absolute inset-0 bg-black" />\n'
replacement = (
    needle
    + '      <motionLamp>\n'
    + '      <motionLamp>\n'
)
replacement = (
    needle
    + '      <div className="absolute inset-0 page-noise" />\n'
    + '      <div className="absolute inset-0 page-grid" />\n'
)
if t.count(needle) >= 1:
    t = t.replace(needle, replacement, 1)
    # remove duplicate bg-black if any second one
    t = t.replace(
        needle + '      <div className="absolute inset-0 page-noise" />',
        '      <motionLamp>\n      <motionLamp>',
        1,
    )
t = t.replace("motionLamp", "div")

p.write_text(t, encoding="utf-8")
print("fixed")
