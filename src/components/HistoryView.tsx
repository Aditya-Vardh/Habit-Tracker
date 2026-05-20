import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Calendar, CheckCircle, XCircle, Filter, TrendingUp, Award, Trash2, ChevronLeft, ChevronRight, BarChart2, Target } from 'lucide-react';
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
    { label: 'Completed', value: animCompleted, icon: CheckCircle, color: 'from-green-500/20 to-emerald-500/10', border: 'border-green-500/20', iconColor: 'text-green-400', textColor: 'text-green-300', ring: '#34d399' },
    { label: 'Missed', value: animMissed, icon: XCircle, color: 'from-red-500/20 to-rose-500/10', border: 'border-red-500/20', iconColor: 'text-red-400', textColor: 'text-red-300', ring: '#f87171' },
    { label: 'Success Rate', value: `${animRate}%`, icon: TrendingUp, color: 'from-blue-500/20 to-cyan-500/10', border: 'border-blue-500/20', iconColor: 'text-blue-400', textColor: 'text-blue-300', ring: '#22d3ee' },
    { label: 'Tasks Done', value: animTasks, icon: Award, color: 'from-purple-500/20 to-pink-500/10', border: 'border-purple-500/20', iconColor: 'text-purple-400', textColor: 'text-purple-300', ring: '#a78bfa' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-white">History & Analytics</h2>
        <p className="text-sm text-gray-500 mt-0.5">Review your past achievements and discover patterns</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <div
            key={card.label}
            style={{ animationDelay: `${i * 60}ms` }}
            className={`backdrop-blur-xl bg-gradient-to-br ${card.color} rounded-2xl p-5 border ${card.border} animate-slide-up hover:scale-[1.02] transition-all duration-200`}
          >
            <div className="flex items-center justify-between mb-2">
              <card.icon className={`w-5 h-5 ${card.iconColor}`} />
              <span className="text-2xl font-black text-white animate-counter-up">{card.value}</span>
            </div>
            <p className={`text-xs font-semibold ${card.textColor}`}>{card.label}</p>
          </div>
        ))}
      </div>

      {/* Trend Insight */}
      {trend && (
        <div className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl border ${trend.positive ? 'bg-green-500/[0.08] border-green-500/20' : 'bg-yellow-500/[0.08] border-yellow-500/20'}`}>
          <p className="text-sm text-gray-300">{trend.text}</p>
        </div>
      )}

      {/* Success rate ring + productivity score */}
      {stats.total > 0 && (
        <div className="glass-card border-white/[0.07] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-cyan-400" />
              Productivity Metrics
            </h3>
          </div>
          <div className="flex items-center gap-6 flex-wrap">
            <ProgressRing value={stats.completionRate} color="#22d3ee" size={90} label="Habit Rate" />
            <ProgressRing value={Math.min(Math.round((taskHistory.length / Math.max(stats.total / 4, 1)) * 100), 100)} color="#a78bfa" size={90} label="Task Rate" />
            <div className="flex-1 min-w-[160px] space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">This week</span>
                  <span className="text-white font-semibold">{stats.thisWeek}</span>
                </div>
                <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full transition-all duration-700" style={{ width: `${Math.min((stats.thisWeek / Math.max(stats.completed / 4, 1)) * 100, 100)}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">Last week</span>
                  <span className="text-white font-semibold">{stats.lastWeek}</span>
                </div>
                <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-400 to-purple-500 rounded-full transition-all duration-700" style={{ width: `${Math.min((stats.lastWeek / Math.max(stats.completed / 4, 1)) * 100, 100)}%` }} />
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
                  ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-300'}`}
              >
                {v === 'habits' ? 'Log List' : v === 'calendar' ? '🗓 Calendar' : '✅ Tasks Done'}
              </button>
            ))}
          </div>

          <div className="flex gap-2 items-center flex-wrap">
            <Filter className="w-4 h-4 text-gray-600" />
            {view !== 'calendar' && (
              <select value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="px-3 py-1.5 bg-white/[0.05] border border-white/[0.08] rounded-xl text-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-400/40 transition-all duration-200">
                <option value="all">All Time</option>
                <option value="week">Last 7 Days</option>
                <option value="month">Last Month</option>
              </select>
            )}
            {view === 'habits' && (
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-1.5 bg-white/[0.05] border border-white/[0.08] rounded-xl text-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-400/40 transition-all duration-200">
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
                  <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))} className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.10] text-gray-400 transition-colors border border-white/[0.06]">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button onClick={() => setCurrentMonth(new Date())} className="px-3 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.10] text-gray-400 text-xs transition-colors border border-white/[0.06]">Today</button>
                  <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))} className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.10] text-gray-400 transition-colors border border-white/[0.06]">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="text-center text-gray-600 text-[10px] py-2 font-semibold uppercase tracking-wider">{day}</div>
                ))}
                {(() => {
                  const year = currentMonth.getFullYear();
                  const month = currentMonth.getMonth();
                  const daysInMonth = new Date(year, month + 1, 0).getDate();
                  const firstDay = new Date(year, month, 1).getDay();
                  const days = [];
                  for (let i = 0; i < firstDay; i++) days.push(<div key={`e-${i}`} className="aspect-square" />);
                  for (let i = 1; i <= daysInMonth; i++) {
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
                    const dayLogs = calendarLogs.filter(l => l.date === dateStr);
                    const completedCount = dayLogs.filter(l => l.status === 'completed').length;
                    const missedCount = dayLogs.filter(l => l.status === 'missed').length;
                    const isToday = new Date().toISOString().split('T')[0] === dateStr;
                    let bgClass = 'bg-white/[0.03] border-white/[0.05]';
                    if (completedCount >= 5) bgClass = 'bg-green-500/70 border-green-400/80 shadow-[0_0_12px_rgba(34,197,94,0.4)]';
                    else if (completedCount >= 3) bgClass = 'bg-green-500/40 border-green-500/60';
                    else if (completedCount > 0) bgClass = 'bg-green-500/20 border-green-500/40';
                    else if (missedCount > 0) bgClass = 'bg-red-500/10 border-red-500/20';
                    days.push(
                      <div key={i} className={`aspect-square rounded-xl border flex flex-col items-center justify-center relative group transition-all duration-200 cursor-default hover:scale-110 ${bgClass} ${isToday ? 'ring-2 ring-cyan-400 ring-offset-1 ring-offset-black' : ''}`}>
                        <span className={`text-xs font-semibold ${completedCount > 0 ? 'text-white' : 'text-gray-500'}`}>{i}</span>
                        {completedCount > 0 && (
                          <div className="flex gap-0.5 mt-0.5">
                            {[...Array(Math.min(3, completedCount))].map((_, idx) => <div key={idx} className="w-1 h-1 rounded-full bg-white/60" />)}
                            {completedCount > 3 && <div className="text-white/60 leading-none text-[8px]">+</div>}
                          </div>
                        )}
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-black/95 text-white text-[10px] px-2.5 py-1.5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none border border-white/10 shadow-lg">
                          <span className="text-green-400">✓{completedCount}</span> <span className="text-red-400">✗{missedCount}</span>
                        </div>
                      </div>
                    );
                  }
                  return days;
                })()}
              </div>

              <div className="flex items-center gap-4 text-[10px] text-gray-600">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-md bg-white/[0.04] border border-white/[0.05]" /> None</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-md bg-green-500/20 border border-green-500/40" /> 1-2</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-md bg-green-500/40 border border-green-500/60" /> 3-4</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-md bg-green-500/70 border border-green-400/80" /> 5+</div>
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
    </div>
  );
}
