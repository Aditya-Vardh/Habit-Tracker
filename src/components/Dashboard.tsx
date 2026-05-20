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
import { getLevel, getLevelProgress, getDailyGreeting, getDailyQuote, estimateTotalXP } from '../lib/XPSystem';
import LevelBadge from './ui/LevelBadge';
import PageBackground from './ui/PageBackground';
import PremiumNav from './ui/PremiumNav';
import FloatingActionMenu from './ui/FloatingActionMenu';
import ViewErrorBoundary from './ui/ViewErrorBoundary';
import { applyTheme, getStoredTheme, setStoredTheme, type ThemePreference } from '../lib/theme';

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
    <div className={`${sz} rounded-xl bg-white flex items-center justify-center text-zinc-950 font-bold shadow-lg shadow-white/10 ring-2 ring-white/20 flex-shrink-0`}>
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
  const [themePref, setThemePref] = useState<ThemePreference>(() => getStoredTheme());
  const [showFocusMode, setShowFocusMode] = useState(false);
  const [showAICoach, setShowAICoach] = useState(false);
  const [showKeyboardHints, setShowKeyboardHints] = useState(false);

  const [totalXP, setTotalXP] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [completionRate, setCompletionRate] = useState(0);
  const [habitsCount, setHabitsCount] = useState(0);

  const [celebrationActive, setCelebrationActive] = useState(false);
  const [celebrationColor, setCelebrationColor] = useState<string | null>(null);
  const [celebrationFull, setCelebrationFull] = useState(false);
  const celebrateTimeout = useRef<number | null>(null);
  const lastFullDismiss = useRef<number | null>(null);
  const hasShownFullForCurrent100 = useRef(false);

  const { toasts, toast, removeToast } = useToast();

  // Register global toast handler so components can call it without prop-drilling
  useEffect(() => {
    registerToastHandler((msg, type, dur) => toast[type](msg, dur));
  }, [toast]);

  const refreshGamification = async () => {
    if (!user) return;
    type HabitStat = Pick<Database['public']['Tables']['habits']['Row'], 'current_streak' | 'best_streak' | 'is_active'>;
    type LogStat = Pick<Database['public']['Tables']['habit_logs']['Row'], 'status'>;

    const [habitsRes, logsRes, tasksRes] = await Promise.all([
      supabase.from('habits').select('current_streak, best_streak, is_active').eq('user_id', user.id),
      supabase.from('habit_logs').select('status').eq('user_id', user.id),
      supabase.from('task_history').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
    ]);

    const habits = (habitsRes.data ?? []) as HabitStat[];
    const logs = (logsRes.data ?? []) as LogStat[];
    const habitsCompleted = logs.filter(l => l.status === 'completed').length;
    const tasksCompleted = tasksRes.count ?? 0;
    const best = habits.length ? Math.max(...habits.map(h => h.best_streak || 0), 0) : 0;

    setHabitsCount(habits.filter(h => h.is_active).length);
    setMaxStreak(best);
    if (logs.length) {
      setCompletionRate(Math.round((habitsCompleted / logs.length) * 100));
    }
    setTotalXP(estimateTotalXP(habitsCompleted, tasksCompleted, best));
  };

  useEffect(() => {
    refreshGamification();
    const onData = () => refreshGamification();
    window.addEventListener('dataChanged', onData);
    window.addEventListener('itemCompleted', onData);
    return () => {
      window.removeEventListener('dataChanged', onData);
      window.removeEventListener('itemCompleted', onData);
    };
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
      const progress = Number(detail.progress || 0);
      if (progress < 100) {
        hasShownFullForCurrent100.current = false;
        return;
      }
      if (progress === 100) {
        if (hasShownFullForCurrent100.current) return;
        const dismissedAt = lastFullDismiss.current;
        if (dismissedAt && Date.now() - dismissedAt < 5000) return;
        hasShownFullForCurrent100.current = true;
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
  const dailyQuote = getDailyQuote(user?.id || 'global');

  useEffect(() => {
    // Ensure first logged-in experience defaults to dark.
    try {
      const raw = localStorage.getItem('habitflow:theme');
      if (!raw) setThemePref('dark');
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    setStoredTheme(themePref);
    applyTheme(themePref);
  }, [themePref]);
  const level = getLevel(totalXP);
  const levelPct = getLevelProgress(totalXP);

  if (loading) {
    return (
      <PageBackground>
        <div className="min-h-screen flex items-center justify-center"><div className="text-center animate-fade-in">
          <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mx-auto mb-4" />
          <p className="text-gray-500 text-sm">Loading your dashboard…</p>
        </div></div>
      </PageBackground>
    );
  }

  const navItems = [
    { id: 'today' as View, label: 'Today', icon: Home, shortcut: 'T' },
    { id: 'habits' as View, label: 'Habits', icon: TrendingUp, shortcut: 'H' },
    { id: 'tasks' as View, label: 'Tasks', icon: CheckCircle, shortcut: 'K' },
    { id: 'history' as View, label: 'History', icon: History, shortcut: 'Y' },
  ];

  return (
    <PageBackground celebrationActive={celebrationActive}>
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
          <div
            className="celebration-content pointer-events-auto w-full max-w-xl mx-auto p-4 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="premium-card p-6 sm:p-8 text-center border-white/15 shadow-2xl shadow-black/60">
              <div className="celebration-badge w-20 h-20 sm:w-24 sm:h-24 rounded-2xl mx-auto mb-6 flex items-center justify-center text-3xl sm:text-4xl shadow-lg">
                🎉
              </div>
              <h1 className="text-4xl sm:text-6xl font-extrabold text-white mb-2 animate-scale-in tracking-tight">
                You did it!
              </h1>
              <p className="text-white/75 mb-6">
                You’ve reached 100% of today’s goals — amazing work. Keep it up!
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                <button
                  onClick={() => {
                    setCelebrationActive(false); setCelebrationColor(null); setCelebrationFull(false);
                    lastFullDismiss.current = Date.now();
                    if (celebrateTimeout.current) { window.clearTimeout(celebrateTimeout.current); celebrateTimeout.current = null; }
                  }}
                  className="btn-ghost h-11 px-6 justify-center"
                >
                  Nice
                </button>
                <button
                  onClick={() => setShowAICoach(true)}
                  className="btn-primary h-11 px-6 justify-center"
                >
                  Coach Tips
                </button>
              </div>

              <div className="sparkles" aria-hidden />
            </div>
          </div>
        </div>
      )}

      <div className="relative z-10">
        {/* ─── Header ─────────────────────────────── */}
        <header className="premium-header sticky top-0 z-50">
          {/* XP Level bar */}
          <div className="h-0.5 w-full bg-white/[0.04] overflow-hidden">
            <div
              className="h-full xp-bar-inner"
              style={{ width: `${levelPct}%` }}
            />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center justify-between gap-3 min-h-[44px]">
              <div className="flex items-center gap-3 min-w-0 flex-shrink-0">
                <Logo size="md" />
                <div className="hidden sm:flex items-center gap-2.5">
                  <Avatar name={displayName} size="sm" />
                  <div>
                    <p className="text-xs text-zinc-500 truncate leading-none">{greeting}</p>
                    <p className="text-sm text-white font-semibold leading-tight truncate mt-0.5">{displayName}</p>
                  </div>
                </div>
              </div>

              <div className="hidden md:flex flex-1 justify-center px-3 min-w-0 max-w-sm mx-2">
                <div className="flex items-center min-h-[40px] px-4 py-2 rounded-xl border border-white/[0.08] bg-white/[0.04] text-xs text-zinc-400 w-full">
                  <span className="truncate text-center w-full">{dailyQuote}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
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
                  onClick={() => setThemePref((p) => (p === 'light' ? 'dark' : 'light'))}
                  title="Toggle theme"
                  className="inline-flex items-center justify-center h-10 w-10 rounded-xl bg-white/[0.06] hover:bg-white/10 text-zinc-400 hover:text-white border border-white/[0.08] active:scale-95"
                >
                  {themePref === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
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
              </div>
            </div>
          </div>
        </header>

        {/* ─── Navigation ─────────────────────────── */}
        <nav className="sticky top-[52px] z-40 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between gap-4 min-h-[52px]">
            <PremiumNav items={navItems} active={currentView} onChange={setCurrentView} />

            <button
              onClick={() => setShowKeyboardHints(prev => !prev)}
              title="Keyboard shortcuts (?)"
              className="hidden sm:inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl text-zinc-500 hover:text-white transition-colors text-xs border border-white/[0.08] hover:border-white/15 hover:bg-white/[0.04] shrink-0"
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
          {currentView === 'today' && (
            <ViewErrorBoundary viewName="Today">
              <TodayView />
            </ViewErrorBoundary>
          )}
          {currentView === 'habits' && (
            <ViewErrorBoundary viewName="Habits">
              <HabitsView />
            </ViewErrorBoundary>
          )}
          {currentView === 'tasks' && (
            <ViewErrorBoundary viewName="Tasks">
              <TasksView />
            </ViewErrorBoundary>
          )}
          {currentView === 'history' && (
            <ViewErrorBoundary viewName="History">
              <HistoryView />
            </ViewErrorBoundary>
          )}
        </main>
      </div>

      {/* ─── Modal: Settings ─────────────────── */}
      {showSettings && (
        <ErrorBoundary onReset={() => setShowSettings(false)}>
          <Suspense
            fallback={
              <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
                <div className="text-center">
                  <Loader2 className="w-10 h-10 text-white/80 animate-spin mx-auto mb-2" />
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

      <FloatingActionMenu
        options={[
          { label: 'Focus', icon: Focus, onClick: () => setShowFocusMode(true), accent: 'text-cyan-400' },
          { label: 'AI Coach', icon: Bot, onClick: () => setShowAICoach(true), accent: 'text-purple-400' },
          { label: 'Settings', icon: SettingsIcon, onClick: () => setShowSettings(true), accent: 'text-gray-300' },
        ]}
      />
    </PageBackground>
  );
}