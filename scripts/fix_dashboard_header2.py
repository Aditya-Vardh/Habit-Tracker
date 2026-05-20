from pathlib import Path

p = Path(r"d:\Projects\tracker\src\components\Dashboard.tsx")
lines = p.read_text(encoding="utf-8").splitlines()

start = 313
end = 379

new_lines = Path(r"d:\Projects\tracker\scripts\header_block.txt").read_text(encoding="utf-8")
new_lines = new_lines.replace("motionLamp", "div").splitlines()

out = lines[:start] + new_lines + lines[end + 1:]
p.write_text("\n".join(out), encoding="utf-8")
print("ok")
