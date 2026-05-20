import { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Calendar, CheckCircle, XCircle, Filter, TrendingUp, Award, Trash2, ChevronLeft, ChevronRight, BarChart2, Target } from 'lucide-react';
import ViewHeader from './ui/ViewHeader';
import { Database } from '../lib/database.types';
import { toast } from '../lib/useToast';

type HabitLog = Database['public']['Tables']['habit_logs']['Row'] & {
  habits?: { title: string; color: string };
};
type TaskHistory = Database['public']['Tables']['task_history']['Row'];

// Animated counter hook
function useAnimatedCounter(target: number, duration = 600) {
  const [value, setValue] = useState(0);
  const frame = useRef<number | null>(null);
  const start = useRef<number | null>(null);
  const prev = useRef(0);

  useEffect(() => {
    if (target === prev.current) return;
    const from = prev.current;
    prev.current = target;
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
  }, [target, duration]);

  return value;
}

// Circular progress ring
function ProgressRing({ value, color, size = 80, label }: { value: number; color: string; size?: number; label: string }) {
  const r = size / 2 - 6;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - value / 100);
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg className="-rotate-90" width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.05)" strokeWidth="5" fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          stroke={color}
          strokeWidth="5"
          fill="none"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
          style={{ filter: `drop-shadow(0 0 6px ${color}88)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-black text-white">{value}%</span>
        <span className="text-[9px] text-gray-600 leading-tight">{label}</span>
      </div>
    </div>
  );
}

export default function HistoryView() {
  const { user } = useAuth();
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [taskHistory, setTaskHistory] = useState<TaskHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'habits' | 'tasks' | 'calendar'>('habits');
  const [calendarLogs, setCalendarLogs] = useState<HabitLog[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [dateFilter, setDateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [profileCreatedAt, setProfileCreatedAt] = useState<string | null>(null);
  const [isNewUser, setIsNewUser] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [heatHover, setHeatHover] = useState<{
    date: string;
    total: number;
    habitsCompleted: number;
    tasksCompleted: number;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    if (user) {
      if (view === 'calendar') loadCalendarData();
      else loadProfileAndHistory();
    }
  }, [user, view, currentMonth]);

  const loadCalendarData = async () => {
    try {
      setLoading(true);
      const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).toISOString().split('T')[0];
      const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).toISOString().split('T')[0];
      const { data, error } = await supabase.from('habit_logs').select('*, habits(title, color)').eq('user_id', user!.id).gte('date', startOfMonth).lte('date', endOfMonth);
      if (error) throw error;
      setCalendarLogs(data || []);
    } catch (error) { console.error('Error loading calendar data:', error); toast.error('Failed to load calendar data.'); }
    finally { setLoading(false); }
  };

  const loadProfileAndHistory = async () => {
    try {
      const { data: profile, error: profileError } = await supabase.from('profiles').select('created_at').eq('id', user!.id).maybeSingle() as any;
      if (profileError) throw profileError;
      const createdAt = profile?.created_at ?? null;
      setProfileCreatedAt(createdAt);
      if (createdAt) {
        const createdDateObj = new Date(createdAt);
        const createdDate = createdDateObj.toISOString().split('T')[0];
        const days = (Date.now() - createdDateObj.getTime()) / (1000 * 60 * 60 * 24);
        setIsNewUser(days <= 1);
        if (days <= 1) {
          try { await supabase.from('task_history').delete().lt('completed_at', createdAt).eq('user_id', user!.id); } catch { /* ignore */ }
          try { await supabase.from('habit_logs').delete().lt('date', createdDate).eq('user_id', user!.id); } catch { /* ignore */ }
          await loadHistory(createdDate, createdAt);
          return;
        }
      }
      await loadHistory();
    } catch (error) { console.error('Error loading profile/history:', error); setLoading(false); }
  };

  const loadHistory = async (sinceHabitDate?: string, sinceTaskIso?: string) => {
    try {
      const habitQuery = supabase.from('habit_logs').select('*, habits(title, color)').eq('user_id', user!.id).order('date', { ascending: false }).limit(100);
      const taskQuery = supabase.from('task_history').select('*').eq('user_id', user!.id).order('completed_at', { ascending: false }).limit(100);
      if (sinceHabitDate) habitQuery.gte('date', sinceHabitDate);
      if (sinceTaskIso) taskQuery.gte('completed_at', sinceTaskIso);
      const [logsRes, historyRes] = await Promise.all([habitQuery, taskQuery]);
      if (logsRes.error) throw logsRes.error;
      if (historyRes.error) throw historyRes.error;
      setHabitLogs(logsRes.data || []);
      setTaskHistory(historyRes.data || []);
    } catch (error) { console.error('Error loading history:', error); toast.error('Failed to load history.'); }
    finally { setLoading(false); }
  };

  const getFilteredLogs = () => {
    let filtered = habitLogs;
    if (statusFilter !== 'all') filtered = filtered.filter(log => log.status === statusFilter);
    if (dateFilter === 'week') { const d = new Date(); d.setDate(d.getDate() - 7); filtered = filtered.filter(log => new Date(log.date) >= d); }
    else if (dateFilter === 'month') { const d = new Date(); d.setMonth(d.getMonth() - 1); filtered = filtered.filter(log => new Date(log.date) >= d); }
    return filtered;
  };

  const getFilteredTasks = () => {
    let filtered = taskHistory;
    if (dateFilter === 'week') { const d = new Date(); d.setDate(d.getDate() - 7); filtered = filtered.filter(t => new Date(t.completed_at) >= d); }
    else if (dateFilter === 'month') { const d = new Date(); d.setMonth(d.getMonth() - 1); filtered = filtered.filter(t => new Date(t.completed_at) >= d); }
    return filtered;
  };

  const calculateStats = () => {
    const completed = habitLogs.filter(log => log.status === 'completed').length;
    const missed = habitLogs.filter(log => log.status === 'missed').length;
    const total = habitLogs.length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    // Weekly comparison
    const now = new Date();
    const weekAgo = new Date(); weekAgo.setDate(now.getDate() - 7);
    const twoWeeksAgo = new Date(); twoWeeksAgo.setDate(now.getDate() - 14);
    const thisWeek = habitLogs.filter(l => new Date(l.date) >= weekAgo && l.status === 'completed').length;
    const lastWeek = habitLogs.filter(l => new Date(l.date) >= twoWeeksAgo && new Date(l.date) < weekAgo && l.status === 'completed').length;
    return { completed, missed, total, completionRate, thisWeek, lastWeek };
  };

  const stats = calculateStats();
  const animCompleted = useAnimatedCounter(stats.completed, 800);
  const animMissed = useAnimatedCounter(stats.missed, 800);
  const animRate = useAnimatedCounter(stats.completionRate, 1000);
  const animTasks = useAnimatedCounter(taskHistory.length, 800);

  const getTrendInsight = () => {
    if (stats.total === 0) return null;
    if (stats.thisWeek > stats.lastWeek && stats.lastWeek > 0) {
      const pct = Math.round(((stats.thisWeek - stats.lastWeek) / stats.lastWeek) * 100);
      return { text: `📈 ${pct}% more habits completed this week vs last week. Outstanding!`, positive: true };
    }
    if (stats.thisWeek < stats.lastWeek && stats.lastWeek > 0) {
      return { text: `📉 Fewer habits this week vs last. You got this — stay consistent!`, positive: false };
    }
    if (stats.completionRate >= 80) return { text: `🌟 ${stats.completionRate}% success rate — you're in the top tier of habit builders!`, positive: true };
    if (stats.completionRate >= 60) return { text: `✨ ${stats.completionRate}% completion rate — solid foundation. Keep building!`, positive: true };
    return { text: `💪 Every completion counts. Small steps build big results!`, positive: true };
  };

  const trend = getTrendInsight();

  const heatmap = useMemo(() => {
    // last 16 weeks (112 days), start at Monday
    const weeks = 16;
    const days = weeks * 7;
    const today = new Date();
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const start = new Date(end);
    start.setDate(start.getDate() - (days - 1));

    const toKey = (d: Date) => d.toISOString().slice(0, 10);
    const addDays = (d: Date, n: number) => {
      const x = new Date(d);
      x.setDate(x.getDate() + n);
      return x;
    };

    const habitByDay = new Map<string, number>();
    habitLogs.forEach((l) => {
      if (l.status !== 'completed') return;
      const k = l.date;
      habitByDay.set(k, (habitByDay.get(k) || 0) + 1);
    });

    const taskByDay = new Map<string, number>();
    taskHistory.forEach((t) => {
      const rawDate =
        (t as any).completed_at ||
        (t as any).archived_at ||
        (t as any).created_at ||
        null;
      if (!rawDate) return;
      const k = new Date(rawDate).toISOString().slice(0, 10);
      taskByDay.set(k, (taskByDay.get(k) || 0) + 1);
    });

    const cells: { date: string; inRange: boolean; habitsCompleted: number; tasksCompleted: number; total: number }[] = [];
    for (let i = 0; i < days; i++) {
      const d = addDays(start, i);
      const key = toKey(d);
      const inRange = d <= end;
      const habitsCompleted = habitByDay.get(key) || 0;
      const tasksCompleted = taskByDay.get(key) || 0;
      const total = habitsCompleted + tasksCompleted;
      cells.push({ date: key, inRange, habitsCompleted, tasksCompleted, total });
    }

    const max = Math.max(1, ...cells.map((c) => c.total));
    return { weeks, days, cells, max };
  }, [habitLogs, taskHistory]);

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="skeleton h-7 w-40" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-24 rounded-2xl" style={{ animationDelay: `${i * 60}ms` }} />)}
        </div>
        <div className="skeleton h-96 rounded-2xl" />
      </div>
    );
  }

  const statCards = [
    { label: 'Completed', value: animCompleted, icon: CheckCircle },
    { label: 'Missed', value: animMissed, icon: XCircle },
    { label: 'Success Rate', value: `${animRate}%`, icon: TrendingUp },
    { label: 'Tasks Done', value: animTasks, icon: Award },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className="view-page">
      <ViewHeader
        title="History & Analytics"
        subtitle="Review your past achievements and discover patterns"
        hint="Filter by date or switch between habit logs, calendar, and tasks"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.35 }}
              whileHover={{ y: -3, scale: 1.02 }}
              className="premium-card p-5 group cursor-default"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center group-hover:bg-white/10 group-hover:border-white/15 transition-colors">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <span className="text-2xl font-bold text-white tabular-nums">{card.value}</span>
              </div>
              <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide">{card.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Activity heatmap */}
      <div className="premium-card p-5 border-white/[0.10] overflow-hidden relative">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-white" />
              Activity Heatmap
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">Habits + tasks completed per day (last 16 weeks)</p>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-zinc-500">
            <span>Less</span>
            <div className="flex items-center gap-1">
              {[
                'heat-cell-0',
                'heat-cell-1',
                'heat-cell-2',
                'heat-cell-3',
              ].map((cls) => (
                <div key={cls} className={`w-3.5 h-3.5 rounded-[5px] border ${cls}`} />
              ))}
            </div>
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="inline-grid grid-flow-col auto-cols-max gap-2 p-1.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            {Array.from({ length: heatmap.weeks }).map((_, weekIdx) => (
              <div key={weekIdx} className="grid grid-rows-7 gap-1">
                {Array.from({ length: 7 }).map((_, dayIdx) => {
                  const idx = weekIdx * 7 + dayIdx;
                  const cell = heatmap.cells[idx];
                  const t = cell.total;
                  // perceptual scaling: small non-zero values still look “filled”
                  const intensity = t === 0 ? 0 : Math.sqrt(Math.min(1, t / heatmap.max));
                  const level = t === 0 ? 0 : intensity < 0.45 ? 1 : intensity < 0.78 ? 2 : 3;
                  const cls = [
                    'heat-cell-0 hover:opacity-90',
                    'heat-cell-1 hover:opacity-95',
                    'heat-cell-2 hover:opacity-100',
                    'heat-cell-3 hover:opacity-100',
                  ][level];
                  const muted = cell.inRange ? '' : 'opacity-35';
                  return (
                    <motion.button
                      key={cell.date}
                      type="button"
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.25, delay: Math.min(weekIdx * 0.01, 0.15) }}
                      className={`w-5 h-5 rounded-[7px] border ${cls} ${muted} transition-opacity active:scale-95`}
                      onMouseEnter={(e) => {
                        const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                        setHeatHover({
                          date: cell.date,
                          total: cell.total,
                          habitsCompleted: cell.habitsCompleted,
                          tasksCompleted: cell.tasksCompleted,
                          x: rect.left + rect.width / 2,
                          y: rect.top,
                        });
                      }}
                      onMouseMove={(e) => {
                        const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                        setHeatHover((prev) =>
                          prev
                            ? { ...prev, x: rect.left + rect.width / 2, y: rect.top }
                            : {
                                date: cell.date,
                                total: cell.total,
                                habitsCompleted: cell.habitsCompleted,
                                tasksCompleted: cell.tasksCompleted,
                                x: rect.left + rect.width / 2,
                                y: rect.top,
                              },
                        );
                      }}
                      onMouseLeave={() => setHeatHover(null)}
                      aria-label={`${cell.date}: ${cell.total} total (${cell.habitsCompleted} habits, ${cell.tasksCompleted} tasks)`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {!heatmap.cells.some((c) => c.total > 0) && (
          <div className="mt-4 text-xs text-zinc-500">
            No completions yet — once you complete habits or tasks, the heatmap will light up.
          </div>
        )}

        {heatHover && (
          <div
            className="fixed z-[200] pointer-events-none"
            style={{ left: heatHover.x, top: heatHover.y, transform: 'translate(-50%, -10px)' }}
          >
            <div className="premium-card px-3 py-2 border-white/15 shadow-2xl shadow-black/70">
              <p className="text-[10px] text-zinc-500">{heatHover.date}</p>
              <p className="text-xs text-white font-semibold tabular-nums">
                {heatHover.total} total
                <span className="text-zinc-500 font-normal"> · {heatHover.habitsCompleted} habits · {heatHover.tasksCompleted} tasks</span>
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Trend Insight */}
      {trend && (
        <div className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl border ${trend.positive ? 'bg-white/[0.06] border-white/15' : 'bg-white/[0.04] border-white/10'}`}>
          <p className="text-sm text-gray-300">{trend.text}</p>
        </div>
      )}

      {/* Success rate ring + productivity score */}
      {stats.total > 0 && (
        <div className="glass-card border-white/[0.07] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-white" />
              Productivity Metrics
            </h3>
          </div>
          <div className="flex items-center gap-6 flex-wrap">
            <ProgressRing value={stats.completionRate} color="#ffffff" size={90} label="Habit Rate" />
            <ProgressRing value={Math.min(Math.round((taskHistory.length / Math.max(stats.total / 4, 1)) * 100), 100)} color="#a1a1aa" size={90} label="Task Rate" />
            <div className="flex-1 min-w-[160px] space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">This week</span>
                  <span className="text-white font-semibold">{stats.thisWeek}</span>
                </div>
                <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                  <div className="h-full progress-bar-mono" style={{ width: `${Math.min((stats.thisWeek / Math.max(stats.completed / 4, 1)) * 100, 100)}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">Last week</span>
                  <span className="text-white font-semibold">{stats.lastWeek}</span>
                </div>
                <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                  <div className="h-full progress-bar-mono rounded-full transition-all duration-700 opacity-70" style={{ width: `${Math.min((stats.lastWeek / Math.max(stats.completed / 4, 1)) * 100, 100)}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {isNewUser && (
        <div className="p-3.5 rounded-xl bg-yellow-500/[0.07] border border-yellow-500/20 text-yellow-400/80 text-xs">
          ℹ️ New account — older history entries were pruned to keep your history focused on your activity.
        </div>
      )}

      {/* Main history panel */}
      <div className="glass-card border-white/[0.07] overflow-hidden">
        {/* Tabs + filters */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 border-b border-white/[0.06]">
          <div className="inline-flex gap-1 bg-white/[0.04] rounded-xl p-1 border border-white/[0.07]">
            {(['habits', 'calendar', 'tasks'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${view === v
                  ? 'bg-white text-zinc-950 shadow-sm shadow-white/10'
                  : 'text-gray-500 hover:text-gray-300'}`}
              >
                {v === 'habits' ? 'Log List' : v === 'calendar' ? '🗓 Calendar' : '✅ Tasks Done'}
              </button>
            ))}
          </div>

          <div className="flex gap-2 items-center flex-wrap">
            <Filter className="w-4 h-4 text-gray-600" />
            {view !== 'calendar' && (
              <select value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="px-3 py-1.5 bg-white/[0.05] border border-white/[0.08] rounded-xl text-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-white/20 transition-all duration-200">
                <option value="all">All Time</option>
                <option value="week">Last 7 Days</option>
                <option value="month">Last Month</option>
              </select>
            )}
            {view === 'habits' && (
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-1.5 bg-white/[0.05] border border-white/[0.08] rounded-xl text-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-white/20 transition-all duration-200">
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="missed">Missed</option>
                <option value="skipped">Skipped</option>
              </select>
            )}
            <button
              onClick={async () => {
                if (!window.confirm('Clear all history? This will permanently delete your habit logs and completed tasks.')) return;
                setActionLoading(true);
                try {
                  const [{ error: thErr }, { error: hlErr }] = await Promise.all([
                    supabase.from('task_history').delete().eq('user_id', user!.id),
                    supabase.from('habit_logs').delete().eq('user_id', user!.id),
                  ]);
                  if (thErr || hlErr) { toast.error('Failed to clear history.'); }
                  else { setTaskHistory([]); setHabitLogs([]); toast.success('History cleared.'); }
                } catch { toast.error('Error clearing history.'); }
                finally { setActionLoading(false); }
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${actionLoading ? 'opacity-60 cursor-wait' : 'bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20'}`}
              disabled={actionLoading}
            >
              {actionLoading ? '…' : 'Clear'}
            </button>
          </div>
        </div>

        <div className="p-5">
          {/* Habit log list */}
          {view === 'habits' && (
            <div key={`${view}-${dateFilter}-${statusFilter}`} className="space-y-2.5 animate-fade-in">
              {getFilteredLogs().length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/10 flex items-center justify-center mx-auto mb-4">
                    <Calendar className="w-8 h-8 text-gray-700" />
                  </div>
                  <p className="text-gray-500 text-sm font-medium mb-1">No habit logs found</p>
                  <p className="text-gray-700 text-xs">Complete habits in Today view to see logs here.</p>
                </div>
              ) : (
                getFilteredLogs().map((log) => {
                  const statusConfig = {
                    completed: { bg: 'bg-green-500/10', border: 'border-green-500/20', text: 'text-green-400', icon: CheckCircle },
                    missed: { bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-400', icon: XCircle },
                    skipped: { bg: 'bg-gray-500/10', border: 'border-gray-500/20', text: 'text-gray-400', icon: XCircle },
                  };
                  const colors = statusConfig[log.status as keyof typeof statusConfig] || statusConfig.skipped;
                  const StatusIcon = colors.icon;
                  return (
                    <div key={log.id} className={`flex items-center justify-between p-3.5 rounded-xl border ${colors.bg} ${colors.border} transition-all hover:scale-[1.005]`}>
                      <div className="flex items-center gap-3">
                        <StatusIcon className={`w-4 h-4 ${colors.text} flex-shrink-0`} />
                        {log.habits?.color && <div className="w-1 h-6 rounded-full flex-shrink-0" style={{ backgroundColor: log.habits.color }} />}
                        <div>
                          <p className="text-sm font-medium text-white">{log.habits?.title || 'Unknown Habit'}</p>
                          <p className="text-xs text-gray-600">{new Date(log.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {log.completed_at && <span className="text-xs text-gray-600">{new Date(log.completed_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>}
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${colors.bg} ${colors.text} uppercase`}>{log.status}</span>
                        <button
                          onClick={async () => {
                            try {
                              const { error } = await supabase.from('habit_logs').delete().eq('id', log.id).eq('user_id', user!.id);
                              if (error) throw error;
                              setHabitLogs(prev => prev.filter(h => h.id !== log.id));
                              toast.success('Log entry deleted.');
                            } catch { toast.error('Failed to delete.'); }
                          }}
                          className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-red-500/20 text-gray-600 hover:text-red-400 transition-colors border border-white/[0.06]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Calendar */}
          {view === 'calendar' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">{currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
                <div className="flex items-center gap-1">
                  <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))} className="btn-ghost h-9 w-9 p-0 inline-flex items-center justify-center">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button onClick={() => setCurrentMonth(new Date())} className="btn-ghost h-9 px-3 text-xs">Today</button>
                  <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))} className="btn-ghost h-9 w-9 p-0 inline-flex items-center justify-center">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="premium-card p-4 border-white/[0.08]">
                <div className="grid grid-cols-7 gap-2">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                    <div key={day} className="text-center text-zinc-500 text-[10px] py-1.5 font-semibold uppercase tracking-wider">{day}</div>
                  ))}
                {(() => {
                  const year = currentMonth.getFullYear();
                  const month = currentMonth.getMonth();
                  const daysInMonth = new Date(year, month + 1, 0).getDate();
                  // shift to Monday-start calendar
                  const firstDay = new Date(year, month, 1).getDay();
                  const firstDayMon = (firstDay + 6) % 7;
                  const days = [];
                  for (let i = 0; i < firstDayMon; i++) days.push(<div key={`e-${i}`} className="aspect-square" />);
                  for (let i = 1; i <= daysInMonth; i++) {
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
                    const dayLogs = calendarLogs.filter(l => l.date === dateStr);
                    const completedCount = dayLogs.filter(l => l.status === 'completed').length;
                    const missedCount = dayLogs.filter(l => l.status === 'missed').length;
                    const isToday = new Date().toISOString().split('T')[0] === dateStr;
                    const total = completedCount + missedCount;
                    const intensity = total === 0 ? 0 : Math.sqrt(Math.min(1, total / 6));
                    const level = total === 0 ? 0 : intensity < 0.45 ? 1 : intensity < 0.78 ? 2 : 3;
                    const bgClass = [
                      'bg-white/[0.03] border-white/[0.06]',
                      'bg-emerald-500/20 border-emerald-500/35',
                      'bg-emerald-500/35 border-emerald-500/50',
                      'bg-emerald-500/55 border-emerald-400/70',
                    ][level];
                    days.push(
                      <div key={i} className={`aspect-square rounded-xl border flex flex-col items-center justify-center relative group transition-all duration-200 cursor-default hover:scale-[1.06] ${bgClass} ${isToday ? 'ring-2 ring-white/30 ring-offset-1 ring-offset-black' : ''}`}>
                        <span className={`text-xs font-semibold ${total > 0 ? 'text-white' : 'text-zinc-500'}`}>{i}</span>
                        {total > 0 && (
                          <div className="flex gap-0.5 mt-0.5 opacity-80">
                            {[...Array(Math.min(3, total))].map((_, idx) => <div key={idx} className="w-1 h-1 rounded-full bg-white/70" />)}
                            {total > 3 && <div className="text-white/70 leading-none text-[8px]">+</div>}
                          </div>
                        )}
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 premium-card text-white text-[10px] px-2.5 py-1.5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none border-white/15 shadow-lg">
                          <span className="text-white">✓{completedCount}</span> <span className="text-zinc-500">✗{missedCount}</span>
                        </div>
                      </div>
                    );
                  }
                  return days;
                })()}
                </div>

                <div className="mt-4 flex items-center gap-2 text-[10px] text-zinc-500 justify-end">
                  <span>Less</span>
                  <div className="flex items-center gap-1">
                    <div className="w-3.5 h-3.5 rounded-[6px] border bg-white/[0.03] border-white/[0.06]" />
                    <div className="w-3.5 h-3.5 rounded-[6px] border bg-emerald-500/20 border-emerald-500/35" />
                    <div className="w-3.5 h-3.5 rounded-[6px] border bg-emerald-500/35 border-emerald-500/50" />
                    <div className="w-3.5 h-3.5 rounded-[6px] border bg-emerald-500/55 border-emerald-400/70" />
                  </div>
                  <span>More</span>
                </div>
              </div>
            </div>
          )}

          {/* Completed tasks */}
          {view === 'tasks' && (
            <div className="space-y-2.5">
              {getFilteredTasks().length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/10 flex items-center justify-center mx-auto mb-4">
                    <Award className="w-8 h-8 text-gray-700" />
                  </div>
                  <p className="text-gray-500 text-sm font-medium mb-1">No completed tasks yet</p>
                  <p className="text-gray-700 text-xs">Complete tasks to see them here.</p>
                </div>
              ) : (
                getFilteredTasks().map((task) => {
                  const pc = {
                    low: { bg: 'bg-green-500/10', text: 'text-green-400' },
                    medium: { bg: 'bg-yellow-500/10', text: 'text-yellow-400' },
                    high: { bg: 'bg-red-500/10', text: 'text-red-400' },
                  }[task.priority];
                  return (
                    <div key={task.id} className="flex items-start justify-between p-4 rounded-xl border bg-white/[0.03] border-white/[0.07] hover:border-white/[0.12] transition-all hover:scale-[1.005]">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                          <h4 className="text-sm font-medium text-white truncate">{task.title}</h4>
                        </div>
                        {task.description && <p className="text-xs text-gray-600 mb-1.5 ml-6">{task.description}</p>}
                        <div className="flex items-center gap-3 text-xs text-gray-600 ml-6">
                          <span>✓ {new Date(task.completed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          {task.due_date && <span>Due: {new Date(task.due_date).toLocaleDateString()}</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${pc.bg} ${pc.text}`}>{task.priority.toUpperCase()}</span>
                        <button
                          onClick={async () => {
                            try {
                              const { error } = await supabase.from('task_history').delete().eq('id', task.id).eq('user_id', user!.id);
                              if (error) throw error;
                              setTaskHistory(prev => prev.filter(t => t.id !== task.id));
                              toast.success('History entry deleted.');
                            } catch { toast.error('Failed to delete.'); }
                          }}
                          className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-red-500/20 text-gray-600 hover:text-red-400 transition-colors border border-white/[0.06]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
