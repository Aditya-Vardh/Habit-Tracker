import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import Lamp from './ui/Lamp';
import {
  LogIn, UserPlus, Loader2, Eye, EyeOff,
  Flame, Target, BarChart3, Zap, CheckCircle2, Sparkles,
} from 'lucide-react';
import Logo from './Logo';

const FEATURES = [
  { icon: Flame, label: 'Streak tracking', desc: 'Build momentum day by day' },
  { icon: Target, label: 'Smart tasks', desc: 'Priorities that actually stick' },
  { icon: BarChart3, label: 'Rich history', desc: 'See progress over time' },
  { icon: Zap, label: 'Focus mode', desc: 'Deep work without distractions' },
] as const;

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [shakeError, setShakeError] = useState(false);
  const { signIn, signUp, signInWithGoogle } = useAuth();

  const triggerShake = () => {
    setShakeError(true);
    setTimeout(() => setShakeError(false), 500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      if (isLogin) {
        await signIn(email, password);
      } else {
        if (!fullName.trim()) {
          setError('Please enter your full name');
          setIsLoading(false);
          triggerShake();
          return;
        }
        await signUp(email, password, fullName);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      if (errorMessage.includes('Failed to fetch') || errorMessage.includes('fetch')) {
        setError('Unable to connect. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local');
      } else {
        setError(errorMessage);
      }
      triggerShake();
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass =
    'w-full px-4 py-3 bg-white/[0.06] border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/60 focus:border-cyan-400/50 transition-all duration-200 input-glow';

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#030712]">
      <LandingBackground />
      <div className="relative z-10 min-h-screen flex flex-col lg:flex-row">
        <HeroSection />
        <AuthPanel
          isLogin={isLogin}
          setIsLogin={setIsLogin}
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          fullName={fullName}
          setFullName={setFullName}
          error={error}
          setError={setError}
          isLoading={isLoading}
          setIsLoading={setIsLoading}
          showPassword={showPassword}
          setShowPassword={setShowPassword}
          shakeError={shakeError}
          inputClass={inputClass}
          handleSubmit={handleSubmit}
          signInWithGoogle={signInWithGoogle}
          triggerShake={triggerShake}
        />
      </div>
    </div>
  );
}

function LandingBackground() {
  return (
    <>
      <div className="absolute inset-0 bg-gradient-to-br from-[#030712] via-[#0f172a] to-[#030712] animate-gradient" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-[520px] h-[520px] bg-gradient-to-br from-cyan-500/25 via-blue-600/10 to-transparent rounded-full blur-3xl animate-float" />
        <div className="absolute top-1/3 -right-24 w-[480px] h-[480px] bg-gradient-to-br from-violet-600/20 via-fuchsia-500/10 to-transparent rounded-full blur-3xl animate-float-reverse" />
      </div>
      <div className="absolute inset-0 animate-shimmer pointer-events-none opacity-[0.12]" />
    </>
  );
}

function HeroSection() {
  return (
    <section className="flex-1 flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-16 lg:py-20 xl:px-24">
      <div className="max-w-xl mx-auto lg:mx-0">
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-6">
          <Logo size="lg" />
        </motion.div>
        <Lamp className="mb-2" />
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-semibold tracking-wide mb-6"
        >
          <Sparkles className="w-3.5 h-3.5" /> Premium habit & task tracker
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6 }}
          className="text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white tracking-tight leading-[1.08] mb-5"
        >
          Build habits that{' '}
          <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">actually stick</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          className="text-lg text-gray-400 leading-relaxed mb-10 max-w-md"
        >
          HabitFlow combines streaks, tasks, focus sessions, and insights — so you stay consistent without juggling five apps.
        </motion.p>
        <ul className="grid sm:grid-cols-2 gap-4 mb-10">
          {FEATURES.map(({ icon: Icon, label, desc }) => (
            <li key={label} className="flex gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-cyan-500/20 hover:bg-white/[0.05] transition-all duration-300">
              <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center border border-cyan-500/20">
                <Icon className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <p className="font-semibold text-white text-sm">{label}</p>
                <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
              </div>
            </li>
          ))}
        </ul>
        <ProductPreview />
      </div>
    </section>
  );
}

type AuthPanelProps = {
  isLogin: boolean;
  setIsLogin: (v: boolean) => void;
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  fullName: string;
  setFullName: (v: string) => void;
  error: string;
  setError: (v: string) => void;
  isLoading: boolean;
  setIsLoading: (v: boolean) => void;
  showPassword: boolean;
  setShowPassword: (v: boolean) => void;
  shakeError: boolean;
  inputClass: string;
  handleSubmit: (e: React.FormEvent) => void;
  signInWithGoogle: () => Promise<string | void>;
  triggerShake: () => void;
};

function AuthPanel(props: AuthPanelProps) {
  const { isLogin, setIsLogin, email, setEmail, password, setPassword, fullName, setFullName, error, setError, isLoading, setIsLoading, showPassword, setShowPassword, shakeError, inputClass, handleSubmit, signInWithGoogle, triggerShake } = props;
  return (
    <section className="flex items-center justify-center px-4 py-10 lg:py-16 lg:px-12 lg:w-[min(480px,42vw)] lg:flex-shrink-0 lg:border-l lg:border-white/[0.06] lg:bg-black/20">
      <div className="w-full max-w-md animate-scale-in">
        <div className="premium-card backdrop-blur-2xl bg-black/60 rounded-3xl shadow-2xl shadow-black/60 border border-white/[0.08] p-8 space-y-6">
          <div className="text-center lg:hidden"><Logo size="md" /></div>
          <div className="flex flex-col items-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/30">
              {isLogin ? <LogIn className="w-7 h-7 text-white" /> : <UserPlus className="w-7 h-7 text-white" />}
            </div>
            <div className="text-center mt-3">
              <h2 className="text-2xl font-bold text-white tracking-tight">{isLogin ? 'Welcome back' : 'Create account'}</h2>
              <p className="text-sm text-gray-500 mt-1">{isLogin ? 'Sign in to continue your streak' : 'Free to start — no credit card'}</p>
            </div>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label htmlFor="fullName" className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Full Name</label>
                <input id="fullName" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} placeholder="John Doe" required />
              </div>
            )}
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Email</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="you@example.com" required autoComplete="email" />
            </div>
            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Password</label>
              <div className="relative">
                <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} pr-11`} placeholder="••••••••" required autoComplete={isLogin ? 'current-password' : 'new-password'} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {error && <div className={`bg-red-500/10 border border-red-500/20 text-red-300 px-4 py-3 rounded-xl text-sm ${shakeError ? 'animate-shake' : ''}`}>{error}</div>}
            <button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-cyan-400 to-blue-500 text-white font-semibold py-3 rounded-xl hover:from-cyan-500 hover:to-blue-600 transition-all shadow-lg shadow-cyan-500/25 disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98]">
              {isLoading ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing…</> : isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 h-px bg-white/[0.06]" />
              <span className="text-xs text-gray-600 uppercase">or</span>
              <div className="flex-1 h-px bg-white/[0.06]" />
            </div>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setError('');
                setIsLoading(true);
                const popup = window.open('', 'google_oauth', 'width=600,height=700');
                (async () => {
                  try {
                    const redirectUrl = await signInWithGoogle();
                    if (redirectUrl) popup?.location.assign(redirectUrl);
                    else { popup?.close(); setError('Could not initiate Google sign-in.'); }
                  } catch (err) {
                    popup?.close();
                    setError(err instanceof Error ? err.message : 'Google sign-in failed');
                    triggerShake();
                  } finally {
                    setIsLoading(false);
                  }
                })();
              }}
              className="w-full border border-white/[0.08] rounded-xl px-4 py-3 flex items-center justify-center gap-3 bg-white/[0.04] hover:bg-white/[0.08] text-gray-200 hover:text-white transition-all active:scale-[0.98]"
            >
              <GoogleIcon /><span className="text-sm font-medium">Continue with Google</span>
            </button>
          </div>
          <div className="text-center">
            <button type="button" onClick={() => { setIsLogin(!isLogin); setError(''); }} className="text-sm text-gray-500 hover:text-gray-300">
              {isLogin ? <>Don&apos;t have an account? <span className="text-cyan-400 font-semibold">Sign up</span></> : <>Already have an account? <span className="text-cyan-400 font-semibold">Sign in</span></>}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProductPreview() {
  const habits = [
    { emoji: '💪', title: 'Morning Exercise', done: true, streak: 12 },
    { emoji: '📚', title: 'Read 20 min', done: true, streak: 8 },
    { emoji: '💧', title: 'Drink Water', done: false, streak: 5 },
  ];
  return (
    <div className="hidden md:block glass-card p-5 shadow-2xl shadow-cyan-500/5 border-cyan-500/10 max-w-md">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-white">Today</span>
        <span className="text-xs text-cyan-400 font-medium">Live preview</span>
      </div>
      <ul className="space-y-2.5 mt-4">
        {habits.map((h) => (
          <li key={h.title} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.05]">
            <span className="text-xl">{h.emoji}</span>
            <p className={`flex-1 text-sm font-medium truncate ${h.done ? 'text-gray-500 line-through' : 'text-white'}`}>{h.title}</p>
            {h.done ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <div className="w-5 h-5 rounded-full border-2 border-white/20" />}
            <span className="text-xs font-semibold text-orange-400 flex items-center gap-0.5"><Flame className="w-3 h-3" />{h.streak}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 pt-4 border-t border-white/[0.06] flex justify-between text-xs text-gray-500">
        <span>Today&apos;s progress</span><span className="text-cyan-400 font-semibold">67% complete</span>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-white/[0.06] overflow-hidden"><div className="h-full w-2/3 xp-bar-inner rounded-full" /></div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 533.5 544.3" className="w-4 h-4" aria-hidden>
      <path fill="#4285F4" d="M533.5 278.4c0-18.5-1.5-36.3-4.4-53.6H272v101.4h146.9c-6.4 34.8-25.8 64.3-55.1 84v69.7h88.9c52-47.9 81.8-118.7 81.8-201.5z" />
      <path fill="#34A853" d="M272 544.3c73.7 0 135.7-24.4 181-66.5l-88.9-69.7c-24.7 16.6-56.3 26.3-92.2 26.3-70.9 0-131.1-47.8-152.6-111.9H28.2v70.6C73.7 481 166.6 544.3 272 544.3z" />
      <path fill="#FBBC05" d="M119.4 325.9c-10.9-32.6-10.9-67.3 0-99.9V155.4H28.2c-39.8 79.2-39.8 173.8 0 253L119.4 325.9z" />
      <path fill="#EA4335" d="M272 107.7c39.8-.6 78.9 14.2 108.6 40.6l81.5-81.5C402.5 24.3 336.2-.6 272 0 166.6 0 73.7 63.3 28.2 155.4l91.2 70.6C140.9 189.8 201.1 107.7 272 107.7z" />
    </svg>
  );
}
