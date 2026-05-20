import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Plus, Edit2, Trash2, TrendingUp, X, Flame, Zap, GripVertical } from 'lucide-react';
import { Database } from '../lib/database.types';
import { toast } from '../lib/useToast';
import { getBadges } from '../lib/XPSystem';

type Habit = Database['public']['Tables']['habits']['Row'];
type HabitInsert = Database['public']['Tables']['habits']['Insert'];
type HabitUpdate = Database['public']['Tables']['habits']['Update'];

const habitColors = [
  { hex: '#3b82f6', label: 'Blue' },
  { hex: '#10b981', label: 'Green' },
  { hex: '#f59e0b', label: 'Amber' },
  { hex: '#ef4444', label: 'Red' },
  { hex: '#8b5cf6', label: 'Purple' },
  { hex: '#ec4899', label: 'Pink' },
  { hex: '#06b6d4', label: 'Cyan' },
  { hex: '#84cc16', label: 'Lime' },
];

const habitEmojis = ['💪', '📚', '💧', '🧘', '✍️', '🏃', '🎯', '🌱', '🧠', '🎵', '🛌', '🥗'];

export default function HabitsView() {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  // load/save order from localStorage for drag & drop
  const loadStoredOrder = (items: Habit[]) => {
    try {
      const stored = JSON.parse(localStorage.getItem('habitsOrder') || '[]');
      if (Array.isArray(stored) && stored.length) {
        const byId = new Map(items.map(h => [h.id, h]));
        const ordered = stored.map((id: string) => byId.get(id)).filter(Boolean) as Habit[];
        const remaining = items.filter(h => !stored.includes(h.id));
        return [...ordered, ...remaining];
      }
    } catch {}
    return items;
  };

  const persistOrder = (items: Habit[]) => {
    localStorage.setItem('habitsOrder', JSON.stringify(items.map(h => h.id)));
  };

  // drag state helpers
  const dragStartIndex = useRef<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [formData, setFormData] = useState({ title: '', description: '', frequency: 'daily', icon: '🎯', color: '#3b82f6' });
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (user) loadHabits();
    const handler = () => loadHabits();
    window.addEventListener('settings:habitsReset', handler as EventListener);
    window.addEventListener('settings:resetAll', handler as EventListener);
    window.addEventListener('dataChanged', handler as EventListener);
    return () => {
      window.removeEventListener('settings:habitsReset', handler as EventListener);
      window.removeEventListener('settings:resetAll', handler as EventListener);
      window.removeEventListener('dataChanged', handler as EventListener);
    };
  }, [user]);

  const createSampleHabits = async () => {
    const sampleHabits = [
      { title: 'Morning Exercise', description: 'Start your day with 30 minutes of physical activity', frequency: 'daily', icon: '💪', color: '#3b82f6' },
      { title: 'Read for 30 minutes', description: 'Expand your knowledge by reading daily', frequency: 'daily', icon: '📚', color: '#10b981' },
      { title: 'Drink 8 glasses of water', description: 'Stay hydrated throughout the day', frequency: 'daily', icon: '💧', color: '#06b6d4' },
      { title: 'Meditation', description: 'Take 10 minutes for mindfulness', frequency: 'daily', icon: '🧘', color: '#8b5cf6' },
      { title: 'Journal Writing', description: 'Reflect on your day', frequency: 'daily', icon: '✍️', color: '#f59e0b' },
    ];
    try {
      const habitsToInsert = sampleHabits.map(h => ({ ...h, user_id: user!.id }));
      const { error } = await supabase.from('habits').insert(habitsToInsert as any);
      if (error) throw error;
      await loadHabits();
    } catch (error) { console.error('Error creating sample habits:', error); }
  };

  const loadHabits = async () => {
    try {
      const { data, error } = await supabase.from('habits').select('*').eq('user_id', user!.id).order('created_at', { ascending: false });
      if (error) throw error;
      let list: Habit[] = data || [];
      if (list.length === 0) { await createSampleHabits(); return; }
      // apply stored order if available
      list = loadStoredOrder(list);
      setHabits(list);
      // ensure order storage includes any new items
      persistOrder(list);
    } catch (error) {
      console.error('Error loading habits:', error);
      toast.error('Failed to load habits. Please try again.');
    }
    finally { setLoading(false); }
  };

  const openModal = (habit?: Habit) => {
    if (habit) {
      setEditingHabit(habit);
      setFormData({ title: habit.title, description: habit.description, frequency: habit.frequency, icon: habit.icon, color: habit.color });
    } else {
      setEditingHabit(null);
      setFormData({ title: '', description: '', frequency: 'daily', icon: '🎯', color: '#3b82f6' });
    }
    setShowModal(true);
  };

  const closeModal = () => { setShowModal(false); setEditingHabit(null); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) { toast.error('Please enter a habit title'); return; }
    if (formData.title.length > 100) { toast.error('Habit title must be less than 100 characters'); return; }
    try {
      if (editingHabit) {
        const updateData: HabitUpdate = { title: formData.title.trim(), description: formData.description.trim(), frequency: formData.frequency, icon: formData.icon, color: formData.color };
        const { error } = await (supabase.from('habits') as any).update(updateData).eq('id', editingHabit.id);
        if (error) throw error;
        toast.success('Habit updated! ✨');
      } else {
        const insertData: HabitInsert = { title: formData.title.trim(), description: formData.description.trim(), frequency: formData.frequency, icon: formData.icon, color: formData.color, user_id: user!.id };
        const { error } = await supabase.from('habits').insert(insertData as any);
        if (error) throw error;
        toast.success('New habit created! 🎯');
        toast.xp('+10 XP per completion unlocked!');
      }
      await loadHabits();
      closeModal();
    } catch (error) {
      console.error('Error saving habit:', error);
      toast.error('Failed to save habit. Please try again.');
    }
  };

  const deleteHabit = async (id: string) => {
    setDeletingId(id);
  };

  const confirmDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('habits').delete().eq('id', id);
      if (error) throw error;
      setDeletingId(null);
      toast.success('Habit deleted.');
      await loadHabits();
    } catch (error) {
      console.error('Error deleting habit:', error);
      toast.error('Failed to delete habit.');
      setDeletingId(null);
    }
  };

  const toggleActive = async (habit: Habit) => {
    try {
      const updateData: HabitUpdate = { is_active: !habit.is_active };
      const { error } = await (supabase.from('habits') as any).update(updateData).eq('id', habit.id);
      if (error) throw error;
      toast.info(habit.is_active ? 'Habit paused.' : 'Habit activated! 🔥');
      await loadHabits();
    } catch (error) { console.error('Error toggling habit:', error); }
  };

  // Calculate stats
  const totalCompleted = habits.reduce((s, h) => s + (h.current_streak || 0), 0);
  const maxStreak = habits.length > 0 ? Math.max(...habits.map(h => h.best_streak || 0)) : 0;
  const badges = getBadges(maxStreak, totalCompleted, 0);

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="skeleton h-7 w-32" />
            <div className="skeleton h-4 w-48" />
          </div>
          <div className="skeleton h-10 w-28 rounded-xl" />
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map(i => <div key={i} className="skeleton h-48 rounded-2xl" style={{ animationDelay: `${i * 80}ms` }} />)}
        </div>
      </div>
    );
  }

  const inputClass = 'w-full px-4 py-3 bg-white/[0.05] border border-white/10 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 focus:border-cyan-400/40 transition-all duration-200 text-sm';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">My Habits</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {habits.filter(h => h.is_active).length} active · {habits.filter(h => h.current_streak > 0).length} on streak
          </p>
          <p className="text-xs text-gray-400 mt-1">Drag cards to reorder your habits</p>
        </div>
        <button
          onClick={() => openModal()}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-white text-sm font-semibold hover:from-cyan-500 hover:to-blue-600 transition-all duration-200 shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 hover:scale-105 active:scale-95"
        >
          <Plus className="w-4 h-4" /> New Habit
        </button>
      </div>

      {/* Achievements badges */}
      {/* tooltips via title attribute on badges */}
      {badges.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {badges.map(b => (
            <div
              key={b.id}
              title={b.description}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/20 text-yellow-300 text-xs font-semibold cursor-default hover:from-yellow-500/20 transition-all"
            >
              <span>{b.emoji}</span>
              <span>{b.name}</span>
            </div>
          ))}
        </div>
      )}

      {/* Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {habits.map((habit, i) => {
          const isDeleting = deletingId === habit.id;
          const streakPct = Math.min((habit.current_streak / Math.max(habit.best_streak, 1)) * 100, 100);
          const isAtBest = habit.current_streak > 0 && habit.current_streak >= habit.best_streak;
          return (
            <div
              key={habit.id}
              data-index={i}
              draggable
              onDragStart={e => {
                dragStartIndex.current = i;
                e.currentTarget.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragEnd={e => {
                e.currentTarget.classList.remove('dragging');
                dragStartIndex.current = null;
              }}
              onDragOver={e => { e.preventDefault(); e.currentTarget.classList.add('drag-over'); }}
              onDragLeave={e => { e.currentTarget.classList.remove('drag-over'); }}
              onDrop={e => {
                e.preventDefault();
                e.currentTarget.classList.remove('drag-over');
                const from = dragStartIndex.current;
                const to = Number(e.currentTarget.dataset.index);
                if (from == null || isNaN(to) || from === to) return;
                const updated = [...habits];
                const [moved] = updated.splice(from, 1);
                updated.splice(to, 0, moved);
                setHabits(updated);
                persistOrder(updated);
                toast.success('Order updated');
              }}
              style={{ animationDelay: `${i * 50}ms`, borderTopColor: habit.is_active ? habit.color : undefined }}
              className={`glass-card relative border-white/[0.07] animate-slide-up transition-all duration-300 overflow-hidden group ${habit.is_active
                ? 'border-t-2 hover:shadow-[0_8px_32px_rgba(0,0,0,0.4)] hover:scale-[1.02] hover:-translate-y-0.5'
                : 'opacity-50 hover:opacity-70'}`}
            >
              {/* drag handle + color accent */}
              <div title="Drag to reorder" className="absolute top-2 right-2 drag-handle text-gray-400 hover:text-gray-200">
                <GripVertical className="w-5 h-5" />
              </div>
              <div className="h-0.5 w-full" style={{ backgroundColor: habit.color + '60' }} />

              <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                  {/* Icon */}
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-lg shadow-lg transition-transform duration-300 group-hover:scale-110"
                    style={{ backgroundColor: habit.color + '22', border: `1.5px solid ${habit.color}44` }}
                  >
                    <span style={{ color: habit.color }}>{habit.icon}</span>
                  </div>

                  {/* Action buttons */}
                  {isDeleting ? (
                    <div className="flex items-center gap-1.5 animate-scale-in">
                      <span className="text-xs text-gray-500">Delete?</span>
                      <button onClick={() => confirmDelete(habit.id)} className="px-2 py-1 rounded-lg bg-red-500/20 text-red-400 text-xs border border-red-500/30 hover:bg-red-500/30 transition-all">Yes</button>
                      <button onClick={() => setDeletingId(null)} className="px-2 py-1 rounded-lg bg-white/[0.06] text-gray-400 text-xs border border-white/[0.08] hover:bg-white/10 transition-all">No</button>
                    </div>
                  ) : (
                    <div className="flex gap-1.5">
                      <button onClick={(e) => { e.stopPropagation(); openModal(habit); }} className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.10] text-gray-500 hover:text-white transition-all duration-200 border border-white/[0.06]">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); deleteHabit(habit.id); }} className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-red-500/20 text-gray-500 hover:text-red-400 transition-all duration-200 border border-white/[0.06]">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <h3 className="text-base font-semibold text-white mb-1 truncate">{habit.title}</h3>
                {habit.description && <p className="text-xs text-gray-600 mb-3 line-clamp-2">{habit.description}</p>}

                {/* Streak */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <Flame className={`w-4 h-4 ${habit.current_streak >= 7 ? 'text-orange-400' : habit.current_streak >= 3 ? 'text-orange-400/70' : 'text-orange-400/40'}`} />
                    <span className={`text-sm font-bold ${habit.current_streak >= 3 ? 'text-white' : 'text-gray-400'}`}>{habit.current_streak}</span>
                    <span className="text-xs text-gray-600">day streak</span>
                    {isAtBest && habit.current_streak > 0 && (
                      <span className="text-xs bg-yellow-500/15 text-yellow-400 px-1.5 py-0.5 rounded-lg border border-yellow-500/20 font-semibold">🏆 Best!</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-3 h-3 text-yellow-400/50" />
                    <span className="text-xs text-gray-600">Best: <span className="text-gray-400">{habit.best_streak}d</span></span>
                  </div>
                </div>

                {/* Streak progress bar */}
                <div className="h-1 bg-white/[0.05] rounded-full mb-4 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${streakPct}%`, backgroundColor: habit.color, boxShadow: isAtBest ? `0 0 8px ${habit.color}aa` : undefined }}
                  />
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                  <span className="text-xs text-gray-600 capitalize">{habit.frequency}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleActive(habit); }}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-all duration-200 active:scale-95 ${habit.is_active
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20 hover:bg-green-500/20'
                      : 'bg-gray-500/10 text-gray-500 border border-gray-500/20 hover:bg-gray-500/20'}`}
                  >
                    {habit.is_active ? '● Active' : '○ Paused'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {habits.length === 0 && (
          <div className="col-span-full glass-card p-12 border-white/[0.06] text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/10 flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-8 h-8 text-gray-700" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-1">No habits yet</h3>
            <p className="text-gray-600 text-sm mb-5">Start building better habits today! Earn +10 XP per completion.</p>
            <button onClick={() => openModal()} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-white text-sm font-semibold hover:from-cyan-500 hover:to-blue-600 transition-all duration-200 shadow-lg shadow-cyan-500/25">
              <Plus className="w-4 h-4" /> Create Your First Habit
            </button>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in" onClick={closeModal}>
          <div className="glass-card border-white/[0.10] max-w-md w-full shadow-2xl shadow-black/60 animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-white/[0.07]">
              <h3 className="text-lg font-bold text-white">{editingHabit ? 'Edit Habit' : 'New Habit'}</h3>
              <button onClick={closeModal} className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.10] text-gray-500 hover:text-white transition-colors border border-white/[0.07]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Title *</label>
                <input type="text" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} className={inputClass} placeholder="e.g., Morning Exercise" required />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Description</label>
                <textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className={`${inputClass} resize-none`} placeholder="Optional description" rows={2} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Emoji Icon</label>
                <div className="flex gap-2 flex-wrap">
                  {habitEmojis.map(emoji => (
                    <button key={emoji} type="button" onClick={() => setFormData({ ...formData, icon: emoji })}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg transition-all duration-150 ${formData.icon === emoji ? 'bg-white/20 scale-110 ring-2 ring-white/30' : 'bg-white/[0.05] hover:bg-white/15 hover:scale-110'}`}>
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Frequency</label>
                <select value={formData.frequency} onChange={e => setFormData({ ...formData, frequency: e.target.value })} className={`${inputClass} cursor-pointer transition-all duration-200`}>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="custom">Custom</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Color</label>
                <div className="flex gap-2 flex-wrap">
                  {habitColors.map(({ hex, label }) => (
                    <button key={hex} type="button" title={label} onClick={() => setFormData({ ...formData, color: hex })}
                      className={`w-8 h-8 rounded-lg transition-all duration-200 ${formData.color === hex ? 'ring-2 ring-white scale-110 ring-offset-1 ring-offset-black' : 'hover:scale-110 opacity-70 hover:opacity-100'}`}
                      style={{ backgroundColor: hex }} />
                  ))}
                </div>
              </div>

              {/* Preview */}
              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.07] flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg" style={{ backgroundColor: formData.color + '22', border: `1.5px solid ${formData.color}44` }}>
                  <span style={{ color: formData.color }}>{formData.icon}</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{formData.title || 'Habit name'}</p>
                  <p className="text-xs text-gray-600">Preview</p>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeModal} className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.05] text-gray-300 text-sm font-semibold hover:bg-white/[0.10] transition-colors border border-white/[0.08]">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-white text-sm font-semibold hover:from-cyan-500 hover:to-blue-600 transition-all duration-200 shadow-lg shadow-cyan-500/20">
                  {editingHabit ? 'Save Changes' : 'Create Habit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
