import React, { useState, useEffect, lazy, Suspense, useRef } from 'react';
import { toast as globalToast } from '../lib/useToast';
import type { Database } from '../lib/database.types';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  LogOut, Home, CheckCircle, TrendingUp, History, Loader2,
  Settings as SettingsIcon, Focus, Bot, Sun, Moon, Zap, Keyboard
} from 'lucide-react';
import TodayView from './TodayView';
import HabitsView from './HabitsView';
import TasksView from './TasksView';
import HistoryView from './HistoryView';
import Logo from './Logo';
import Confetti from './Confetti';
import FocusMode from './FocusMode';
import AICoach from './AICoach';
import ToastContainer from './Toast';
import { useToast, registerToastHandler } from '../lib/useToast';
import { getLevel, getLevelProgress, getDailyGreeting, getMotivationalInsight } from '../lib/XPSystem';

class ErrorBoundary extends React.Component<{ children?: React.ReactNode; onReset?: () => void }, { hasError: boolean }> {
  constructor(props: any) { super(props); this.state = { hasError: false }; }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error: any, info: any) { console.error('ErrorBoundary caught an error:', error, info); globalToast.error('Unable to load settings. Please try again.'); }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="bg-red-700/90 text-white p-6 rounded-xl max-w-md w-full">
            <p className="font-bold">Failed to load the Settings component.</p>
            <p className="mt-2 text-sm">Try closing and reopening Settings, or reload the app.</p>
            <div className="mt-4 flex gap-2">
              <button onClick={() => { this.setState({ hasError: false }); this.props.onReset?.(); }} className="px-3 py-2 rounded bg-white/10">Close</button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children || null;
  }
}

type View = 'today' | 'habits' | 'tasks' | 'history';

// Avatar component — gradient initials
function Avatar({ name, size = 'sm' }: { name: string; size?: 'sm' | 'md' }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('');
  const sz = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';
  return (
    <div className={`${sz} rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-white font-bold shadow-lg shadow-cyan-500/30 ring-2 ring-white/10 flex-shrink-0`}>
      {initials || '?'}
    </div>
  );
}

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const [currentView, setCurrentView] = useState<View>('today');
  // order of views for transition direction
  const viewOrder: View[] = ['today', 'habits', 'tasks', 'history'];
  const prevViewIndex = useRef<number>(0);
  const [viewAnim, setViewAnim] = useState('animate-fade-in');

  // update animation class when view changes
  useEffect(() => {
    const idx = viewOrder.indexOf(currentView);
    if (idx > prevViewIndex.current) setViewAnim('animate-slide-in-right');
    else if (idx < prevViewIndex.current) setViewAnim('animate-slide-in-left');
    else setViewAnim('animate-fade-in');
    prevViewIndex.current = idx;
  }, [currentView]);
  const [profile, setProfile] = useState<Database['public']['Tables']['profiles']['Row'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [showFocusMode, setShowFocusMode] = useState(false);
  const [showAICoach, setShowAICoach] = useState(false);
  const [showKeyboardHints, setShowKeyboardHints] = useState(false);

  // Gamification state (estimated from placeholder — real would come from DB)
  const [xp] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [completionRate, setCompletionRate] = useState(0);
  const [habitsCount, setHabitsCount] = useState(0);

  const [celebrationActive, setCelebrationActive] = useState(false);
  const [celebrationColor, setCelebrationColor] = useState<string | null>(null);
  const [celebrationFull, setCelebrationFull] = useState(false);
  const celebrateTimeout = useRef<number | null>(null);
  const lastFullDismiss = useRef<number | null>(null);

  const { toasts, toast, removeToast } = useToast();

  // Register global toast handler so components can call it without prop-drilling
  useEffect(() => {
    registerToastHandler((msg, type, dur) => toast[type](msg, dur));
  }, [toast]);

  // Load gamification stats from habits
  useEffect(() => {
    if (!user) return;
    type HabitStat = Pick<Database['public']['Tables']['habits']['Row'], 'current_streak' | 'best_streak' | 'is_active'>;
    type LogStat = Pick<Database['public']['Tables']['habit_logs']['Row'], 'status'>;

    supabase.from('habits').select('current_streak, best_streak, is_active').eq('user_id', user.id)
      .then(({ data }) => {
        const habits = (data ?? []) as HabitStat[];
        if (!habits.length) return;
        const active = habits.filter(h => h.is_active);
        setHabitsCount(active.length);
        const best = Math.max(...habits.map(h => h.best_streak || 0), 0);
        setMaxStreak(best);
      });
    supabase.from('habit_logs').select('status').eq('user_id', user.id)
      .then(({ data }) => {
        const logs = (data ?? []) as LogStat[];
        if (!logs.length) return;
        const comp = logs.filter(l => l.status === 'completed').length;
        const rate = Math.round((comp / logs.length) * 100);
        setCompletionRate(rate);
      });
  }, [user]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;
      switch (e.key.toLowerCase()) {
        case 't': setCurrentView('today'); break;
        case 'h': setCurrentView('habits'); break;
        case 'k': setCurrentView('tasks'); break;
        case 'y': setCurrentView('history'); break;
        case 'f': setShowFocusMode(prev => !prev); break;
        case 'a': setShowAICoach(prev => !prev); break;
        case '?': setShowKeyboardHints(prev => !prev); break;
        default: break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    const itemHandler = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      const type = detail.type || 'task';
      const color = type === 'habit' ? '#34d399' : '#22d3ee';
      setCelebrationColor(color);
      setCelebrationActive(true);
      if (celebrateTimeout.current) window.clearTimeout(celebrateTimeout.current);
      celebrateTimeout.current = window.setTimeout(() => {
        setCelebrationActive(false);
        setCelebrationColor(null);
        celebrateTimeout.current = null;
      }, 2600);
    };

    const progressHandler = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      if (Number(detail.progress || 0) === 100) {
        const dismissedAt = lastFullDismiss.current;
        if (dismissedAt && Date.now() - dismissedAt < 5000) return;
        setCelebrationColor('#fb7185');
        setCelebrationFull(true);
        setCelebrationActive(true);
        try { window.dispatchEvent(new CustomEvent('celebrationFull')); } catch { /* ignore */ }
        if (celebrateTimeout.current) window.clearTimeout(celebrateTimeout.current);
        celebrateTimeout.current = window.setTimeout(() => {
          setCelebrationActive(false);
          setCelebrationColor(null);
          setCelebrationFull(false);
          lastFullDismiss.current = Date.now();
          celebrateTimeout.current = null;
        }, 4500);
      }
    };

    window.addEventListener('itemCompleted', itemHandler as EventListener);
    window.addEventListener('progressUpdated', progressHandler as EventListener);
    return () => {
      window.removeEventListener('itemCompleted', itemHandler as EventListener);
      window.removeEventListener('progressUpdated', progressHandler as EventListener);
      if (celebrateTimeout.current) window.clearTimeout(celebrateTimeout.current);
    };
  }, []);

  useEffect(() => {
    if (user) loadProfile();
    else setLoading(false);
  }, [user]);

  const loadProfile = async () => {
    if (!user) { setLoading(false); return; }
    try {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
      if (!error) setProfile(data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  const [showSettings, setShowSettings] = useState(false);
  const SettingsLazy = lazy(() => import('./Settings'));

  const handleSignOut = async () => {
    try { await signOut(); }
    catch (error) { console.error('Error signing out:', error); }
  };

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User';
  const greeting = getDailyGreeting();
  const motivational = getMotivationalInsight(maxStreak, completionRate, 0);
  const level = getLevel(xp);
  const levelPct = getLevelProgress(xp);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mx-auto mb-4" />
          <p className="text-gray-500 text-sm">Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'today' as View, label: 'Today', icon: Home, shortcut: 'T' },
    { id: 'habits' as View, label: 'Habits', icon: TrendingUp, shortcut: 'H' },
    { id: 'tasks' as View, label: 'Tasks', icon: CheckCircle, shortcut: 'K' },
    { id: 'history' as View, label: 'History', icon: History, shortcut: 'Y' },
  ];

  return (
    <div className={`min-h-screen bg-gradient-to-br from-black via-gray-900 to-black relative overflow-hidden ${celebrationActive ? 'celebrate-active' : ''}`}>
      {/* Base gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-900 to-black animate-gradient" />
      <div className="celebrate-overlay" />

      {/* Animated orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute w-[600px] h-[600px] bg-gradient-to-br from-cyan-500/20 via-blue-500/10 to-transparent rounded-full blur-3xl animate-float" />
        <div className="absolute w-[500px] h-[500px] bg-gradient-to-br from-blue-500/20 via-purple-500/10 to-transparent rounded-full blur-3xl animate-float-reverse" style={{ top: '60%', right: '10%' }} />
        <div className="absolute w-[400px] h-[400px] bg-gradient-to-br from-purple-500/15 via-pink-500/10 to-transparent rounded-full blur-3xl animate-float" style={{ bottom: '20%', left: '20%' }} />
        <div className="absolute w-[700px] h-[700px] bg-[radial-gradient(circle,rgba(56,189,248,0.1),transparent_70%)] rounded-full blur-3xl animate-pulse-slow" style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
      </div>

      {/* Grid overlay */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iZ3JpZCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNIDQwIDAgTCAwIDAgMCA0MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDMpIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-30 fixed pointer-events-none" />

      {/* Rotating rings */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 border border-cyan-500/10 rounded-full animate-rotate-slow" style={{ transform: 'translate(-50%, -50%)' }} />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 border border-blue-500/10 rounded-full animate-rotate-slow" style={{ transform: 'translate(50%, 50%)', animationDirection: 'reverse' }} />
        <div className="absolute top-1/2 right-1/3 w-64 h-64 border border-purple-500/10 rounded-full animate-rotate-slow" style={{ transform: 'translate(50%, -50%)', animationDuration: '40s' }} />
      </div>

      {/* Confetti */}
      {celebrationActive && (
        <div className={celebrationFull ? 'celebrate-full' : ''}>
          <Confetti
            count={celebrationFull ? 100 : 36}
            duration={celebrationFull ? 4200 : 2400}
            colors={[celebrationColor || '#22d3ee', '#34d399', '#f97316', '#fb7185']}
          />
        </div>
      )}

      {/* Full celebration overlay */}
      {celebrationFull && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center full-celebration-overlay"
          onClick={() => {
            setCelebrationActive(false); setCelebrationColor(null); setCelebrationFull(false);
            if (celebrateTimeout.current) { window.clearTimeout(celebrateTimeout.current); celebrateTimeout.current = null; }
          }}
        >
          <div className="celebration-content text-center pointer-events-auto p-6 max-w-xl mx-auto">
            <div className="celebration-badge w-28 h-28 rounded-full mx-auto mb-6 flex items-center justify-center text-4xl shadow-lg">🎉</div>
            <h1 className="text-4xl sm:text-6xl font-extrabold text-white mb-2 animate-scale-in">You did it!</h1>
            <p className="text-white/80 mb-4">You've reached 100% of today's goals — amazing work. Keep it up!</p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setCelebrationActive(false); setCelebrationColor(null); setCelebrationFull(false);
                  lastFullDismiss.current = Date.now();
                  if (celebrateTimeout.current) { window.clearTimeout(celebrateTimeout.current); celebrateTimeout.current = null; }
                }}
                className="px-6 py-3 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-all"
              >
                Nice!
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); setShowAICoach(true); }}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-yellow-400 text-white font-semibold hover:scale-105 transition-transform"
              >
                🤖 Coach Tips
              </button>
            </div>
            <div className="sparkles" aria-hidden />
          </div>
        </div>
      )}

      {/* Shimmer overlay */}
      <div className="absolute inset-0 animate-shimmer pointer-events-none opacity-30" />

      <div className="relative z-10">
        {/* ─── Header ─────────────────────────────── */}
        <header className="backdrop-blur-2xl bg-black/50 border-b border-white/[0.08] sticky top-0 z-50 shadow-2xl shadow-black/40">
          {/* XP Level bar */}
          <div className="h-0.5 w-full bg-white/[0.04] overflow-hidden">
            <div
              className="h-full xp-bar-inner"
              style={{ width: `${levelPct}%` }}
            />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center justify-between gap-3">
              {/* Left: Logo + User */}
              <div className="flex items-center gap-3 min-w-0">
                <Logo size="md" />
                <div className="hidden sm:flex items-center gap-2.5">
                  <Avatar name={displayName} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 truncate">{greeting}</p>
                    <p className="text-sm text-white font-semibold leading-tight truncate">{displayName}</p>
                  </div>
                </div>
              </div>

              {/* Center: Motivational insight (md+) */}
              <div className="hidden md:flex items-center gap-2 text-xs text-gray-400 bg-white/[0.04] px-4 py-2 rounded-xl border border-white/[0.06] max-w-xs truncate">
                <span className="truncate">{motivational}</span>
              </div>

              {/* Right: Level badge + actions */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Level pill */}
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] border border-white/[0.08]">
                  <Zap className="w-3.5 h-3.5 text-yellow-400" />
                  <span className="text-xs font-bold text-white">Lv.{level.level}</span>
                  <span className="text-xs text-gray-500">{level.title}</span>
                </div>

                {/* Focus Mode */}
                <button
                  onClick={() => setShowFocusMode(true)}
                  title="Focus Mode (F)"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-cyan-400/10 text-gray-400 hover:text-cyan-400 transition-all duration-200 border border-white/[0.08] hover:border-cyan-400/30 active:scale-95"
                >
                  <Focus className="w-4 h-4" />
                  <span className="hidden lg:inline text-sm">Focus</span>
                </button>

                {/* AI Coach */}
                <button
                  onClick={() => setShowAICoach(prev => !prev)}
                  title="AI Coach (A)"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all duration-200 border active:scale-95 ${showAICoach
                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                    : 'bg-white/[0.06] hover:bg-purple-500/10 text-gray-400 hover:text-purple-400 border-white/[0.08] hover:border-purple-500/30'}`}
                >
                  <Bot className="w-4 h-4" />
                  <span className="hidden lg:inline text-sm">Coach</span>
                </button>

                {/* Dark/Light toggle */}
                <button
                  onClick={() => setDarkMode(prev => !prev)}
                  title="Toggle theme"
                  className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/10 text-gray-400 hover:text-white transition-all border border-white/[0.08] active:scale-95"
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                {/* Settings */}
                <button
                  onClick={() => setShowSettings(true)}
                  title="Settings"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 text-gray-300 hover:text-white transition-all duration-200 border border-white/[0.08] hover:border-white/20 active:scale-95"
                >
                  <SettingsIcon className="w-4 h-4" />
                  <span className="hidden sm:inline text-sm">Settings</span>
                </button>

                {/* Sign Out */}
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-red-500/15 text-gray-300 hover:text-red-300 transition-all duration-200 border border-white/[0.08] hover:border-red-500/30 active:scale-95"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline text-sm">Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* ─── Navigation ─────────────────────────── */}
        <nav className="sticky top-14 z-40 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="flex items-center justify-between">
            <div className="inline-flex gap-1 bg-white/5 rounded-2xl p-1.5 border border-white/10 backdrop-blur-sm overflow-x-auto max-w-full">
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
            </div>

            {/* Keyboard shortcuts hint */}
            <button
              onClick={() => setShowKeyboardHints(prev => !prev)}
              title="Keyboard shortcuts (?)"
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl text-gray-600 hover:text-gray-300 transition-colors text-xs border border-transparent hover:border-white/10"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Shortcuts</span>
            </button>
          </div>

          {/* Keyboard shortcuts panel */}
          {showKeyboardHints && (
            <div className="mt-3 glass-card border-white/[0.07] p-4 animate-slide-up">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Keyboard Shortcuts</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { key: 'T', label: 'Today view' },
                  { key: 'H', label: 'Habits view' },
                  { key: 'K', label: 'Tasks view' },
                  { key: 'Y', label: 'History view' },
                  { key: 'F', label: 'Focus Mode' },
                  { key: 'A', label: 'AI Coach' },
                  { key: '?', label: 'Shortcuts' },
                  { key: 'ESC', label: 'Close Focus' },
                ].map(s => (
                  <div key={s.key} className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-mono text-xs border border-white/15">{s.key}</kbd>
                    <span className="text-gray-400">{s.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </nav>

        {/* ─── Main content ────────────────────────── */}
        <main className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 ${viewAnim}`}>
          {currentView === 'today' && <TodayView />}
          {currentView === 'habits' && <HabitsView />}
          {currentView === 'tasks' && <TasksView />}
          {currentView === 'history' && <HistoryView />}
        </main>
      </div>

      {/* ─── Modal: Settings ─────────────────── */}
      {showSettings && (
        <ErrorBoundary onReset={() => setShowSettings(false)}>
          <Suspense
            fallback={
              <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
                <div className="text-center">
                  <Loader2 className="w-10 h-10 text-cyan-400 animate-spin mx-auto mb-2" />
                  <p className="text-gray-300 text-sm">Loading settings…</p>
                </div>
              </div>
            }
          >
            <SettingsLazy open={showSettings} onClose={() => setShowSettings(false)} />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* ─── Focus Mode ──────────────────────── */}
      {showFocusMode && <FocusMode onClose={() => setShowFocusMode(false)} />}

      {/* ─── AI Coach panel ──────────────────── */}
      {showAICoach && (
        <AICoach
          onClose={() => setShowAICoach(false)}
          maxStreak={maxStreak}
          completionRate={completionRate}
          habitsCount={habitsCount}
        />
      )}

      {/* ─── Toast notifications ─────────────── */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* ─── Floating settings (mobile) ──────── */}
      <button
        onClick={() => setShowSettings(true)}
        className="fixed bottom-6 right-6 z-50 sm:hidden flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 text-white shadow-lg shadow-cyan-500/30"
        aria-label="Open settings"
      >
        <SettingsIcon className="w-5 h-5" />
      </button>
    </div>
  );
}
