from pathlib import Path

replacements = [
    (
        "inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-white text-sm font-semibold hover:from-cyan-500 hover:to-blue-600 transition-all duration-200 shadow-lg shadow-cyan-500/25",
        "btn-primary gap-2 px-5 py-2.5 text-sm",
    ),
    (
        "flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-white text-sm font-semibold hover:from-cyan-500 hover:to-blue-600 transition-all duration-200 shadow-lg shadow-cyan-500/20",
        "btn-primary flex-1 px-4 py-2.5 text-sm",
    ),
    (
        "w-full bg-gradient-to-r from-cyan-400 to-blue-500 text-white font-semibold py-3 rounded-xl hover:from-cyan-500 hover:to-blue-600 transition-all shadow-lg shadow-cyan-500/25 disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98]",
        "btn-primary w-full py-3 disabled:opacity-50 gap-2",
    ),
    (
        "h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full transition-all duration-700",
        "h-full progress-bar-mono",
    ),
    (
        "? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-white shadow-sm'",
        "? 'bg-white text-zinc-950 shadow-sm shadow-white/10'",
    ),
]

files = list(Path(r"d:\Projects\tracker\src\components").rglob("*.tsx"))

for fp in files:
    t = fp.read_text(encoding="utf-8")
    orig = t
    for old, new in replacements:
        t = t.replace(old, new)
    if t != orig:
        fp.write_text(t, encoding="utf-8")
        print("updated", fp.name)
