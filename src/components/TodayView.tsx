import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { CheckCircle, Clock, AlertCircle, Sparkles, TrendingUp, Flame, Zap } from 'lucide-react';
import { Database } from '../lib/database.types';
import { checkAndCreateMissedLogs, updateHabitStreaks } from '../lib/habitUtils';
import { toast } from '../lib/useToast';
import { getMotivationalInsight } from '../lib/XPSystem';

type Habit = Database['public']['Tables']['habits']['Row'];
type Task = Database['public']['Tables']['tasks']['Row'];
type HabitLog = Database['public']['Tables']['habit_logs']['Row'];
type HabitLogInsert = Database['public']['Tables']['habit_logs']['Insert'];
type HabitLogUpdate = Database['public']['Tables']['habit_logs']['Update'];
type TaskUpdate = Database['public']['Tables']['tasks']['Update'];
type TaskHistoryInsert = Database['public']['Tables']['task_history']['Insert'];

// Animated counter hook
function useAnimatedCounter(target: number, duration = 600): number {
  const [value, setValue] = useState(0);
  const frame = useRef<number | null>(null);
  const start = useRef<number | null>(null);
  const lastTarget = useRef(0);

  useEffect(() => {
    if (target === lastTarget.current) return;
    lastTarget.current = target;
    const from = value;
    start.current = null;

    const step = (timestamp: number) => {
      if (!start.current) start.current = timestamp;
      const pct = Math.min((timestamp - start.current) / duration, 1);
      const ease = 1 - (1 - pct) * (1 - pct);
      setValue(Math.round(from + (target - from) * ease));
      if (pct < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => { if (frame.current) cancelAnimationFrame(frame.current); };
  }, [target]);

  return value;
}

// Skeleton card
function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <div className="premium-card p-6 border-white/[0.07]">
      <div className="skeleton h-5 w-32 mb-4" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-12 mb-2.5 rounded-xl" style={{ animationDelay: `${i * 80}ms` }} />
      ))}
    </div>
  );
}

// Animated check icon
function AnimatedCheck({ checked }: { checked: boolean }) {
  return (
    <div className={`relative w-5 h-5 flex-shrink-0 transition-all duration-300 ${checked ? 'scale-110' : 'scale-100'}`}>
      {checked ? (
        <svg viewBox="0 0 20 20" className="w-5 h-5">
          <circle cx="10" cy="10" r="10" fill="rgba(52,211,153,0.15)" />
          <circle cx="10" cy="10" r="9" stroke="rgba(52,211,153,0.6)" strokeWidth="1" fill="none" />
          <path
            d="M5.5 10 L8.5 13 L14.5 7"
            stroke="#34d399"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-check-draw"
            key={`check-${checked}`}
          />
        </svg>
      ) : (
        <div className="w-5 h-5 rounded-full border-2 border-gray-600/60 hover:border-gray-500 transition-colors" />
      )}
    </div>
  );
}

export default function TodayView() {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [allTasksCount, setAllTasksCount] = useState(0);
  const [completedTasksCount, setCompletedTasksCount] = useState(0);
  const [habitLogs, setHabitLogs] = useState<Record<string, HabitLog>>({});
  const [loading, setLoading] = useState(true);
  const [isPulsing, setIsPulsing] = useState(false);
  const [completingHabits, setCompletingHabits] = useState<Set<string>>(new Set());

  const today = new Date().toISOString().split('T')[0];

  const completedHabitsCount = habits.filter(h => habitLogs[h.id]?.status === 'completed').length;
  const progress = (() => {
    const total = habits.length + allTasksCount;
    if (total === 0) return 0;
    return Math.round(((completedHabitsCount + completedTasksCount) / total) * 100);
  })();

  const animProgress = useAnimatedCounter(progress, 800);
  const animHabits = useAnimatedCounter(completedHabitsCount, 500);
  const animTasks = useAnimatedCounter(completedTasksCount, 500);

  const maxStreak = habits.length > 0 ? Math.max(...habits.map(h => h.current_streak || 0)) : 0;
  const motivational = getMotivationalInsight(maxStreak, progress, completedHabitsCount + completedTasksCount);

  useEffect(() => {
    if (user) loadTodayData();
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      if (detail.source === 'today') return;
      if (user) loadTodayData();
    };
    const fullHandler = () => {
      setIsPulsing(true);
      window.setTimeout(() => setIsPulsing(false), 1400);
    };
    window.addEventListener('itemCompleted', handler as EventListener);
    window.addEventListener('celebrationFull', fullHandler as EventListener);
    return () => {
      window.removeEventListener('itemCompleted', handler as EventListener);
      window.removeEventListener('celebrationFull', fullHandler as EventListener);
    };
  }, [user]);

  const loadTodayData = async () => {
    try {
      await checkAndCreateMissedLogs(user!.id);
      await updateHabitStreaks(user!.id);
      const [habitsRes, tasksRes, logsRes] = await Promise.all([
        supabase.from('habits').select('*').eq('user_id', user!.id).eq('is_active', true).order('created_at', { ascending: false }),
        supabase.from('tasks').select('*').eq('user_id', user!.id).order('due_date', { ascending: true }),
        supabase.from('habit_logs').select('*').eq('user_id', user!.id).eq('date', today),
      ]);
      if (habitsRes.error) throw habitsRes.error;
      if (tasksRes.error) throw tasksRes.error;
      if (logsRes.error) throw logsRes.error;
      setHabits(habitsRes.data || []);
      const allTasks: Task[] = tasksRes.data || [];
      setTasks(allTasks.filter(t => t.status !== 'completed'));
      setAllTasksCount(allTasks.length);
      setCompletedTasksCount(allTasks.filter(t => t.status === 'completed').length);
      const logsMap: Record<string, HabitLog> = {};
      ((logsRes.data || []) as HabitLog[]).forEach(log => { logsMap[log.habit_id] = log; });
      setHabitLogs(logsMap);
      try {
        const p = (() => {
          const total = (habitsRes.data || []).length + allTasks.length;
          if (total === 0) return 0;
          const comp = (logsRes.data || []).filter((l: any) => l.status === 'completed').length + allTasks.filter(t => t.status === 'completed').length;
          return Math.round((comp / total) * 100);
        })();
        window.dispatchEvent(new CustomEvent('progressUpdated', { detail: { progress: p } }));
      } catch { /* ignore */ }
    } catch (error) {
      console.error('Error loading today data:', error);
      toast.error('Failed to load today data.');
    } finally {
      setLoading(false);
    }
  };

  const toggleHabit = async (habitId: string) => {
    const existingLog = habitLogs[habitId];
    const newStatus = existingLog?.status === 'completed' ? 'missed' : 'completed';

    // Optimistic update
    setHabitLogs(prev => ({
      ...prev,
      [habitId]: {
        ...(prev[habitId] || { habit_id: habitId, user_id: user!.id, date: today, id: 'temp-' + habitId }),
        status: newStatus,
        completed_at: newStatus === 'completed' ? new Date().toISOString() : null,
      } as HabitLog,
    }));

    // Animate completing state
    if (newStatus === 'completed') {
      setCompletingHabits(prev => new Set(prev).add(habitId));
      window.setTimeout(() => setCompletingHabits(prev => { const s = new Set(prev); s.delete(habitId); return s; }), 600);
      toast.xp('+10 XP — habit completed! 🔥');
    }

    try {
      if (existingLog) {
        const updateData: HabitLogUpdate = { status: newStatus, completed_at: newStatus === 'completed' ? new Date().toISOString() : null };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error } = await supabase.from('habit_logs').update(updateData as any).eq('id', existingLog.id);
        if (error) throw error;
      } else {
        const insertData: HabitLogInsert = { habit_id: habitId, user_id: user!.id, date: today, status: 'completed', completed_at: new Date().toISOString() };
        const { error } = await supabase.from('habit_logs').insert(insertData as any);
        if (error) throw error;
      }
      await updateHabitStreaks(user!.id);
      try {
        const { data: logsRes, error: logsError } = await supabase.from('habit_logs').select('*').eq('user_id', user!.id).eq('date', today);
        if (!logsError && logsRes) {
          const logsMap: Record<string, HabitLog> = {};
          (logsRes as HabitLog[]).forEach(log => { logsMap[log.habit_id] = log; });
          setHabitLogs(logsMap);
        }
      } catch { /* ignore */ }
      try { window.dispatchEvent(new CustomEvent('itemCompleted', { detail: { type: 'habit', id: habitId, source: 'today' } })); } catch { /* ignore */ }
    } catch (error) {
      console.error('Error toggling habit:', error);
      toast.error('Failed to update habit. Please try again.');
      await loadTodayData();
    }
  };

  const updateTaskStatus = async (taskId: string, newStatus: Task['status']) => {
    try {
      const updateData: TaskUpdate = { status: newStatus };
      if (newStatus === 'completed') {
        const completedAt = new Date().toISOString();
        updateData.completed_at = completedAt;
        const task = tasks.find(t => t.id === taskId);
        if (task) {
          const historyData: TaskHistoryInsert = { user_id: user!.id, task_id: task.id, title: task.title, description: task.description, priority: task.priority, due_date: task.due_date, completed_at: completedAt, created_at: task.created_at, archived_at: new Date().toISOString() };
          try {
            const { data: profile } = await supabase.from('profiles').select('history_started_at').eq('id', user!.id).maybeSingle() as any;
            const historyStarted = profile?.history_started_at ? new Date(profile.history_started_at).toISOString() : null;
            if (!historyStarted || new Date(completedAt) >= new Date(historyStarted)) {
              await supabase.from('task_history').insert(historyData as any);
            }
          } catch (e) { console.error('Error inserting task history:', e); }
        }
        toast.xp('+15 XP — task complete! ⚡');
      }
      const { error } = await (supabase.from('tasks') as any).update(updateData).eq('id', taskId);
      if (error) throw error;
      await loadTodayData();
      if (newStatus === 'completed') {
        try { window.dispatchEvent(new CustomEvent('itemCompleted', { detail: { type: 'task', id: taskId } })); } catch { /* ignore */ }
      }
    } catch (error) {
      console.error('Error updating task:', error);
      toast.error('Failed to update task.');
    }
  };

  const circumference = 2 * Math.PI * 56;

  const getProgressGlow = () => {
    if (progress >= 100) return 'drop-shadow(0 0 20px rgba(255,255,255,0.5))';
    if (progress >= 75) return 'drop-shadow(0 0 14px rgba(255,255,255,0.35))';
    if (progress >= 50) return 'drop-shadow(0 0 12px rgba(255,255,255,0.25))';
    if (progress > 0) return 'drop-shadow(0 0 8px rgba(255,255,255,0.15))';
    return 'none';
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        {/* Skeleton progress card */}
        <div className="glass-card p-8 border-white/[0.07]">
          <div className="flex items-center gap-8">
            <div className="skeleton w-32 h-32 rounded-full flex-shrink-0" />
            <div className="flex-1 space-y-3">
              <div className="skeleton h-5 w-48" />
              <div className="skeleton h-3 w-32" />
              <div className="skeleton h-3 w-36" />
            </div>
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <SkeletonCard rows={4} />
          <SkeletonCard rows={3} />
        </div>
      </div>
    );
  }

  const sortedHabits = [...habits].sort((a, b) => {
    const aDone = habitLogs[a.id]?.status === 'completed';
    const bDone = habitLogs[b.id]?.status === 'completed';
    if (aDone !== bDone) return aDone ? 1 : -1;
    // stable-ish: higher streaks first among incompletes
    const as = a.current_streak || 0;
    const bs = b.current_streak || 0;
    if (as !== bs) return bs - as;
    return a.title.localeCompare(b.title);
  });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className="view-page">
      {/* Motivational banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="insight-banner flex items-center gap-3 px-5 py-3.5 rounded-2xl backdrop-blur-sm"
      >
        <Sparkles className="w-4 h-4 text-white flex-shrink-0" />
        <p className="text-sm text-gray-300 flex-1">{motivational}</p>
      </motion.div>

      {/* Progress card */}
      <div title={`Overall progress ${progress}%`} className="premium-card p-8 border-white/[0.07] shadow-2xl shadow-black/40 hover:shadow-black/50 transition-shadow">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white mb-1">Today's Progress</h2>
            <p className="text-sm text-gray-500">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {maxStreak >= 3 && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500/10 border border-orange-500/20">
                <Flame className="w-4 h-4 text-orange-400" />
                <span className="text-sm font-bold text-orange-300">{maxStreak}d</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-8">
          {/* Progress ring */}
          <div className={`relative flex-shrink-0 w-32 h-32 ${isPulsing ? 'pulse-ring' : ''}`}>
            <svg className="transform -rotate-90 w-32 h-32" viewBox="0 0 128 128">
              <circle cx="64" cy="64" r="56" stroke="rgba(255,255,255,0.06)" strokeWidth="10" fill="none" />
              <circle
                cx="64" cy="64" r="56"
                stroke={progress === 100 ? 'url(#progressGradComplete)' : 'url(#progressGrad)'}
                strokeWidth="10"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - animProgress / 100)}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
                style={{ filter: getProgressGlow() }}
              />
              <defs>
                <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#52525b" />
                  <stop offset="100%" stopColor="#fafafa" />
                </linearGradient>
                <linearGradient id="progressGradComplete" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#e4e4e7" />
                  <stop offset="100%" stopColor="#ffffff" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-black text-white animate-counter-up">{animProgress}%</span>
              {progress === 100 && <span className="text-xs text-white font-semibold mt-0.5">Done! 🎉</span>}
            </div>
          </div>

          {/* Stats */}
          <div className="flex-1 min-w-0">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm">
                  <Flame className="w-4 h-4 text-white" />
                  <span className="text-gray-400">Habits</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white font-bold">{animHabits}</span>
                  <span className="text-gray-600">/ {habits.length}</span>
                  {habits.length > 0 && (
                    <div className="w-16 h-1 bg-white/[0.06] rounded-full overflow-hidden">
                      <div
                        className="h-full progress-bar-mono"
                        style={{ width: `${habits.length > 0 ? (completedHabitsCount / habits.length) * 100 : 0}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm">
                  <Zap className="w-4 h-4 text-blue-400" />
                  <span className="text-gray-400">Tasks</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white font-bold">{animTasks}</span>
                  <span className="text-gray-600">/ {allTasksCount}</span>
                  {allTasksCount > 0 && (
                    <div className="w-16 h-1 bg-white/[0.06] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-400 to-purple-500 rounded-full transition-all duration-700"
                        style={{ width: `${allTasksCount > 0 ? (completedTasksCount / allTasksCount) * 100 : 0}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
            {/* Mini progress bar */}
            <div className="mt-4 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${animProgress}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Habits & Tasks grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Habits */}
        <div className="premium-card p-6 border-white/[0.07]">
          <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-cyan-400" />
            Today's Habits
            <span className="ml-auto text-xs text-gray-600 font-normal">
              {completedHabitsCount}/{habits.length}
            </span>
          </h3>
          <div className="space-y-2.5">
            {habits.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/10 flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="w-8 h-8 text-gray-700" />
                </div>
                <p className="text-gray-500 text-sm font-medium mb-1">No habits yet</p>
                <p className="text-gray-700 text-xs">Go to Habits tab to create your first habit!</p>
              </div>
            ) : (
              sortedHabits.map((habit, i) => {
                const log = habitLogs[habit.id];
                const isCompleted = log?.status === 'completed';
                const isCompleting = completingHabits.has(habit.id);
                return (
                  <button
                    key={habit.id}
                    onClick={() => toggleHabit(habit.id)}
                    style={{ animationDelay: `${i * 50}ms` }}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-xl transition-all duration-200 will-change-transform animate-slide-up hover:scale-[1.02] active:scale-[0.98] text-left ${isCompleted
                      ? 'bg-green-500/10 border border-green-500/20 shadow-sm shadow-green-500/10'
                      : 'bg-white/[0.04] border border-white/[0.08] hover:border-white/15 hover:bg-white/[0.07]'
                      } ${isCompleting ? 'scale-[1.03]' : ''}`}
                  >
                    <AnimatedCheck checked={isCompleted} />
                    <div
                      className="w-1 h-8 rounded-full flex-shrink-0 transition-opacity duration-300"
                      style={{ backgroundColor: habit.color + (isCompleted ? 'cc' : '55') }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium truncate transition-all duration-300 ${isCompleted ? 'text-green-300 line-through opacity-60' : 'text-white'}`}>
                        {habit.title}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Flame className={`w-3 h-3 ${habit.current_streak >= 3 ? 'text-orange-400' : 'text-gray-700'}`} />
                        <p className="text-xs text-gray-600">{habit.current_streak} day streak</p>
                      </div>
                    </div>
                    {isCompleted && (
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-green-500/10 flex-shrink-0">
                        <Zap className="w-3 h-3 text-green-400" />
                        <span className="text-xs text-green-400 font-semibold">+10</span>
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Tasks */}
        <div className="premium-card p-6 border-white/[0.07]">
          <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-blue-400" />
            Today's Tasks
            <span className="ml-auto text-xs text-gray-600 font-normal">
              {completedTasksCount}/{allTasksCount}
            </span>
          </h3>
          <div className="space-y-2.5">
            {tasks.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/10 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8 text-gray-700" />
                </div>
                <p className="text-gray-500 text-sm font-medium mb-1">All caught up! ✨</p>
                <p className="text-gray-700 text-xs">No pending tasks right now.</p>
              </div>
            ) : (
              tasks.map((task, i) => {
                const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';
                const priorityAccent = { low: '#10b981', medium: '#f59e0b', high: '#ef4444' };
                const priorityBgs = { low: 'bg-green-400', medium: 'bg-yellow-400', high: 'bg-red-400' };
                return (
                  <div
                    key={task.id}
                    style={{ animationDelay: `${i * 50}ms`, borderLeftColor: priorityAccent[task.priority] }}
                    className={`p-3.5 rounded-xl border border-l-2 transition-all duration-200 animate-slide-up ${isOverdue
                      ? 'bg-red-500/[0.06] border-red-500/20'
                      : task.status === 'in_progress'
                        ? 'bg-blue-500/[0.06] border-blue-500/20'
                        : 'bg-white/[0.04] border-white/[0.08]'
                      }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p className="text-sm font-medium text-white truncate">{task.title}</p>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${task.priority === 'high' ? 'bg-red-500/20 text-red-300' :
                              task.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                                'bg-green-500/20 text-green-300'
                            }`}>{task.priority.toUpperCase()}</span>
                        </div>
                        {task.due_date && (
                          <div className={`flex items-center gap-1 text-xs mb-2 ${isOverdue ? 'text-red-400' : 'text-gray-600'}`}>
                            {isOverdue ? <AlertCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            {isOverdue ? 'Overdue' : new Date(task.due_date).toLocaleDateString()}
                          </div>
                        )}
                        <div className="flex gap-2 mt-2">
                          {task.status !== 'in_progress' && task.status !== 'completed' && (
                            <button
                              onClick={() => updateTaskStatus(task.id, 'in_progress')}
                              className="px-2.5 py-1 rounded-lg bg-blue-500/15 text-blue-300 text-xs font-medium hover:bg-blue-500/25 transition-all active:scale-95"
                            >Start</button>
                          )}
                          {task.status !== 'completed' && (
                            <button
                              onClick={() => updateTaskStatus(task.id, 'completed')}
                              className="px-2.5 py-1 rounded-lg bg-green-500/15 text-green-300 text-xs font-medium hover:bg-green-500/25 transition-all active:scale-95 flex items-center gap-1"
                            >
                              <CheckCircle className="w-3 h-3" /> Complete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
