from pathlib import Path

p = Path(r"d:\Projects\tracker\src\components\Auth.tsx")
t = p.read_text(encoding="utf-8")
t = t.replace("motionLamp", "div")

landing = """function LandingBackground() {
  return (
    <>
      <motionLamp>
      <motionLamp>
      <motionLamp>
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-[520px] h-[520px] bg-white/[0.04] rounded-full blur-3xl animate-float" />
        <div className="absolute top-1/3 -right-24 w-[480px] h-[480px] bg-zinc-500/[0.06] rounded-full blur-3xl animate-float-reverse" />
      </motionLamp>
      <div className="absolute inset-0 animate-shimmer pointer-events-none opacity-[0.12]" />
    </>
  );
}"""

landing = landing.replace("motionLamp", "div")
landing = """function LandingBackground() {
  return (
    <>
      <div className="absolute inset-0 bg-black" />
      <div className="absolute inset-0 page-noise" />
      <motionLamp />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-[520px] h-[520px] bg-white/[0.04] rounded-full blur-3xl animate-float" />
        <motionLamp />
      </motionLamp>
      <motionLamp />
    </>
  );
}"""
landing = landing.replace("motionLamp", "motionLamp")
landing = """function LandingBackground() {
  return (
    <>
      <div className="absolute inset-0 bg-black" />
      <div className="absolute inset-0 page-noise" />
      <div className="absolute inset-0 page-grid" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-[520px] h-[520px] bg-white/[0.04] rounded-full blur-3xl animate-float" />
        <div className="absolute top-1/3 -right-24 w-[480px] h-[480px] bg-zinc-500/[0.06] rounded-full blur-3xl animate-float-reverse" />
      </div>
      <div className="absolute inset-0 animate-shimmer pointer-events-none opacity-[0.08]" />
    </>
  );
}"""

import re
t = re.sub(
    r"function LandingBackground\(\) \{.*?^\}",
    landing,
    t,
    count=1,
    flags=re.DOTALL | re.MULTILINE,
)

repls = [
    ("bg-cyan-500/10 border border-cyan-500/20 text-cyan-300", "bg-white/10 border border-white/20 text-zinc-200"),
    ("bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent", "gradient-text"),
    ("hover:border-cyan-500/20", "hover:border-white/20"),
    ("bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center border border-cyan-500/20", "bg-white/10 flex items-center justify-center border border-white/15"),
    ("text-cyan-400", "text-white"),
    ("bg-gradient-to-br from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/30", "bg-white shadow-lg shadow-white/20"),
    ("text-cyan-400 font-semibold", "text-white font-semibold"),
    ("shadow-cyan-500/5 border-cyan-500/10", "shadow-black/40 border-white/10"),
    ("text-cyan-400 font-medium", "text-zinc-300 font-medium"),
    ("text-cyan-400 font-semibold\">67%", "text-white font-semibold\">67%"),
]
for a, b in repls:
    t = t.replace(a, b)

p.write_text(t, encoding="utf-8")
print("auth mono ok")
