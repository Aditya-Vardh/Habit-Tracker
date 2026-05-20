import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, CheckCircle, Clock, AlertCircle, X, ListTodo, GripVertical } from 'lucide-react';
import ViewHeader from './ui/ViewHeader';
import StatPills from './ui/StatPills';
import { Database } from '../lib/database.types';
import { toast } from '../lib/useToast';

type Task = Database['public']['Tables']['tasks']['Row'];
type TaskInsert = Database['public']['Tables']['tasks']['Insert'];
type TaskUpdate = Database['public']['Tables']['tasks']['Update'];
type TaskHistoryInsert = Database['public']['Tables']['task_history']['Insert'];

const priorityConfig = {
  low: { bg: 'bg-white/[0.05]', text: 'text-zinc-400', border: 'border-white/[0.10]', bar: '#a1a1aa', glow: 'shadow-black/30', label: 'Low' },
  medium: { bg: 'bg-white/[0.07]', text: 'text-zinc-200', border: 'border-white/[0.12]', bar: '#ffffff', glow: 'shadow-black/30', label: 'Medium' },
  high: { bg: 'bg-white/[0.10]', text: 'text-white', border: 'border-white/[0.16]', bar: '#ffffff', glow: 'shadow-black/30', label: 'High' },
};

const statusConfig = {
  pending: { bg: 'bg-white/[0.05]', text: 'text-zinc-400', label: 'Pending', dot: 'bg-white/30' },
  in_progress: { bg: 'bg-white/[0.07]', text: 'text-zinc-200', label: 'In Progress', dot: 'bg-white/60' },
  completed: { bg: 'bg-white/[0.10]', text: 'text-white', label: 'Completed', dot: 'bg-white' },
};

export default function TasksView() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const loadStoredOrder = (items: Task[]) => {
    try {
      const stored = JSON.parse(localStorage.getItem('tasksOrder') || '[]');
      if (Array.isArray(stored) && stored.length) {
        const byId = new Map(items.map(h => [h.id, h]));
        const ordered = stored.map((id: string) => byId.get(id)).filter(Boolean) as Task[];
        const remaining = items.filter(h => !stored.includes(h.id));
        return [...ordered, ...remaining];
      }
    } catch {}
    return items;
  };
  const persistTaskOrder = (items: Task[]) => {
    localStorage.setItem('tasksOrder', JSON.stringify(items.map(h => h.id)));
  };
  const dragStartIndex = useRef<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed'>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '', description: '',
    priority: 'medium' as 'low' | 'medium' | 'high',
    status: 'pending' as 'pending' | 'in_progress' | 'completed',
    due_date: '',
  });

  useEffect(() => {
    if (user) loadTasks();
    const handler = () => loadTasks();
    window.addEventListener('settings:tasksReset', handler as EventListener);
    window.addEventListener('settings:resetAll', handler as EventListener);
    window.addEventListener('dataChanged', handler as EventListener);
    return () => {
      window.removeEventListener('settings:tasksReset', handler as EventListener);
      window.removeEventListener('settings:resetAll', handler as EventListener);
      window.removeEventListener('dataChanged', handler as EventListener);
    };
  }, [user]);

  const createSampleTasks = async () => {
    const sampleTasks = [
      { title: 'Review project documentation', description: 'Update requirements and docs', priority: 'high' as const, status: 'pending' as const, due_date: new Date(Date.now() + 86400000).toISOString().split('T')[0] },
      { title: 'Team meeting preparation', description: 'Prepare agenda for weekly sync', priority: 'medium' as const, status: 'pending' as const, due_date: null },
      { title: 'Code review', description: 'Review pull requests and provide feedback', priority: 'high' as const, status: 'in_progress' as const, due_date: new Date().toISOString().split('T')[0] },
      { title: 'Update dependencies', description: 'Check and update npm packages', priority: 'low' as const, status: 'pending' as const, due_date: null },
      { title: 'Write unit tests', description: 'Add test coverage for new features', priority: 'medium' as const, status: 'pending' as const, due_date: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0] },
    ];
    try {
      const { error } = await supabase.from('tasks').insert(sampleTasks.map(t => ({ ...t, user_id: user!.id })) as any);
      if (error) throw error;
      await loadTasks();
    } catch (error) { console.error('Error creating sample tasks:', error); }
  };

  const loadTasks = async () => {
    try {
      const { data, error } = await supabase.from('tasks').select('*').eq('user_id', user!.id).order('created_at', { ascending: false });
      if (error) throw error;
      let list: Task[] = data || [];
      if (list.length === 0) { await createSampleTasks(); return; }
      list = loadStoredOrder(list);
      // keep incomplete tasks on top, completed sink to bottom
      const rank = (s: Task['status']) => (s === 'completed' ? 2 : s === 'in_progress' ? 1 : 0);
      list = [...list].sort((a, b) => rank(a.status) - rank(b.status));
      setTasks(list);
      persistTaskOrder(list);
    } catch (error) {
      console.error('Error loading tasks:', error);
      toast.error('Failed to load tasks. Please try again.');
    }
    finally { setLoading(false); }
  };

  const openModal = (task?: Task) => {
    if (task) {
      setEditingTask(task);
      setFormData({ title: task.title, description: task.description, priority: task.priority, status: task.status, due_date: task.due_date || '' });
    } else {
      setEditingTask(null);
      setFormData({ title: '', description: '', priority: 'medium', status: 'pending', due_date: '' });
    }
    setShowModal(true);
  };

  const closeModal = () => { setShowModal(false); setEditingTask(null); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) { toast.error('Please enter a task title'); return; }
    if (formData.title.length > 150) { toast.error('Task title must be less than 150 characters'); return; }
    try {
      const taskData = { title: formData.title.trim(), description: formData.description.trim(), priority: formData.priority, status: formData.status, due_date: formData.due_date || null };
      if (editingTask) {
        const { error } = await (supabase.from('tasks') as any).update(taskData as TaskUpdate).eq('id', editingTask.id);
        if (error) throw error;
        toast.success('Task updated! ✨');
      } else {
        const insertData: TaskInsert = { ...taskData, user_id: user!.id, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
        const { error } = await supabase.from('tasks').insert(insertData as any);
        if (error) throw error;
        toast.success('Task created! 📋');
      }
      await loadTasks();
      closeModal();
    } catch (error) { console.error('Error saving task:', error); toast.error('Failed to save task.'); }
  };

  const deleteTask = async (id: string) => {
    setDeletingId(id);
  };

  const confirmDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) throw error;
      setDeletingId(null);
      toast.success('Task deleted.');
      await loadTasks();
    } catch (error) { console.error('Error deleting task:', error); toast.error('Failed to delete task.'); setDeletingId(null); }
  };

  const updateTaskStatus = async (taskId: string, newStatus: Task['status']) => {
    try {
      const updateData: TaskUpdate = { status: newStatus };
      if (newStatus === 'completed') {
        const completedAt = new Date().toISOString();
        updateData.completed_at = completedAt;
        const task = tasks.find(t => t.id === taskId);
        if (task) {
          const historyData: TaskHistoryInsert = { user_id: user!.id, task_id: task.id, title: task.title, description: task.description, priority: task.priority, due_date: task.due_date, completed_at: completedAt, created_at: task.created_at };
          try {
            const { data: profile } = await supabase.from('profiles').select('history_started_at').eq('id', user!.id).maybeSingle() as any;
            const historyStarted = profile?.history_started_at ? new Date(profile.history_started_at).toISOString() : null;
            if (!historyStarted || new Date(completedAt) >= new Date(historyStarted)) {
              await (supabase.from('task_history') as any).insert(historyData as any);
            }
          } catch (e) { console.error('Error inserting task history:', e); }
        }
        toast.xp('+15 XP — task complete! ⚡');
      } else {
        updateData.completed_at = null;
      }
      const { error } = await (supabase.from('tasks') as any).update(updateData).eq('id', taskId);
      if (error) throw error;
      await loadTasks();
      if (newStatus === 'completed') {
        try { window.dispatchEvent(new CustomEvent('itemCompleted', { detail: { type: 'task', id: taskId, source: 'tasks' } })); } catch { /* ignore */ }
      }
    } catch (error) { console.error('Error updating task:', error); toast.error('Failed to update task.'); }
  };

  const filteredTasks = tasks.filter(t => filter === 'all' || t.status === filter);

  // Summary stats
  const pendingCount = tasks.filter(t => t.status === 'pending').length;
  const inProgressCount = tasks.filter(t => t.status === 'in_progress').length;
  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const completionRate = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div className="skeleton h-7 w-28" />
          <div className="skeleton h-10 w-28 rounded-xl" />
        </div>
        <div className="grid grid-cols-4 gap-3">
          {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-16 rounded-xl" />)}
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <div key={i} className="skeleton h-40 rounded-2xl" style={{ animationDelay: `${i * 60}ms` }} />)}
        </div>
      </div>
    );
  }

  const inputClass = 'input-mono';

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="view-page">
      <ViewHeader
        title="My Tasks"
        subtitle={`${completionRate}% complete · ${inProgressCount} in progress`}
        hint="Drag cards to reorder · tap a stat to filter"
        actionLabel="New Task"
        actionIcon={Plus}
        onAction={() => openModal()}
      />

      <StatPills
        active={filter}
        onChange={setFilter}
        items={[
          { id: 'all', label: 'All', count: tasks.length, colorClass: 'text-white' },
          { id: 'pending', label: 'Pending', count: pendingCount, colorClass: 'text-zinc-300' },
          { id: 'in_progress', label: 'In Progress', count: inProgressCount, colorClass: 'text-zinc-200' },
          { id: 'completed', label: 'Done', count: completedCount, colorClass: 'text-white' },
        ]}
      />

      {/* Task grid */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredTasks.map((task, i) => {
          const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';
          const pc = priorityConfig[task.priority];
          const sc = statusConfig[task.status];
          const isDeleting = deletingId === task.id;

          return (
            <div
              key={task.id}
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
                const updated = [...tasks];
                const [moved] = updated.splice(from, 1);
                updated.splice(to, 0, moved);
                setTasks(updated);
                persistTaskOrder(updated);
                toast.success('Order updated');
              }}
              style={{ animationDelay: `${i * 40}ms`, borderLeftColor: pc.bar }}
              className={`task-card-premium group border-l-[3px] animate-slide-up overflow-hidden ${isOverdue ? 'shadow-[inset_0_0_0_1px_rgba(239,68,68,0.12)]' : ''}`}
            >
              <div className="p-5">
                <div className="flex items-start gap-2 mb-3">
                  <div title="Drag to reorder" className="drag-handle pt-0.5 shrink-0">
                    <GripVertical className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-semibold text-sm leading-snug ${task.status === 'completed' ? 'line-through text-gray-500' : 'text-white'}`}>
                      {task.title}
                    </h3>
                    <div className="flex items-center gap-1.5 flex-wrap mt-2">
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${pc.bg} ${pc.text}`}>
                        {pc.label.toUpperCase()}
                      </span>
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-1 ${sc.bg} ${sc.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${sc.dot} inline-block`} />
                        {sc.label.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0 ml-1">
                    {isDeleting ? (
                      <div className="flex items-center gap-1 animate-scale-in">
                        <button onClick={() => confirmDelete(task.id)} className="px-2 py-1 rounded-lg bg-red-500/20 text-red-400 text-xs border border-red-500/30 hover:bg-red-500/30">Yes</button>
                        <button onClick={() => setDeletingId(null)} className="px-2 py-1 rounded-lg bg-white/[0.06] text-gray-400 text-xs border border-white/[0.08]">No</button>
                      </div>
                    ) : (
                      <>
                        <button onClick={(e) => { e.stopPropagation(); openModal(task); }} className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.10] text-gray-600 hover:text-white transition-all border border-white/[0.06]">
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); deleteTask(task.id); }} className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-red-500/20 text-gray-600 hover:text-red-400 transition-all border border-white/[0.06]">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {task.description && <p className="text-xs text-gray-600 mb-3 line-clamp-2">{task.description}</p>}

                {task.due_date && (
                  <div className={`flex items-center gap-1.5 text-xs mb-3 ${isOverdue ? 'text-red-400' : 'text-gray-600'}`}>
                    {isOverdue ? <AlertCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                    {isOverdue ? 'Overdue!' : `Due ${new Date(task.due_date).toLocaleDateString()}`}
                  </div>
                )}

                <div className="flex gap-2 pt-3 border-t border-white/[0.06]">
                  {task.status === 'pending' && (
                    <button
                      onClick={(e) => { e.stopPropagation(); updateTaskStatus(task.id, 'in_progress'); }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-white/[0.06] text-zinc-200 text-xs font-semibold hover:bg-white/[0.10] transition-all active:scale-95 border border-white/[0.10]"
                    >
                      Start
                    </button>
                  )}
                  {task.status !== 'completed' ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); updateTaskStatus(task.id, 'completed'); }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-white text-zinc-950 text-xs font-semibold hover:bg-white/90 transition-all active:scale-95 flex items-center justify-center gap-1 border border-white/[0.15]"
                    >
                      <CheckCircle className="w-3 h-3" /> Complete
                    </button>
                  ) : (
                    <button
                      onClick={(e) => { e.stopPropagation(); updateTaskStatus(task.id, 'pending'); }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-white/[0.05] text-zinc-300 text-xs font-semibold hover:bg-white/[0.08] transition-all active:scale-95 border border-white/[0.10]"
                    >
                      Reopen
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredTasks.length === 0 && (
          <div className="col-span-full premium-card p-12 border-white/[0.06] text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.06] border border-white/[0.10] flex items-center justify-center mx-auto mb-4">
              <ListTodo className="w-8 h-8 text-white/70" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-1">No tasks found</h3>
            <p className="text-gray-600 text-sm mb-5">
              {filter === 'all' ? 'Create your first task and earn +15 XP each time you complete one!' : `No ${filter.replace('_', ' ')} tasks right now.`}
            </p>
            {filter === 'all' && (
              <button onClick={() => openModal()} className="btn-primary gap-2 px-5 py-2.5 text-sm">
                <Plus className="w-4 h-4" /> Create Your First Task
              </button>
            )}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-[70] p-4 animate-fade-in" onClick={closeModal}>
          <div className="premium-card border-white/[0.10] max-w-md w-full shadow-2xl shadow-black/60 animate-scale-in max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-white/[0.07] sticky top-0 bg-black/60 backdrop-blur-xl rounded-t-2xl">
              <h3 className="text-lg font-bold text-white">{editingTask ? 'Edit Task' : 'New Task'}</h3>
              <button onClick={closeModal} className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.10] text-gray-500 hover:text-white transition-colors border border-white/[0.07]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Title *</label>
                <input type="text" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} className={inputClass} placeholder="e.g., Complete project proposal" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Description</label>
                <textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className={`${inputClass} resize-none`} placeholder="Add details about the task" rows={2} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Priority</label>
                  <select value={formData.priority} onChange={e => setFormData({ ...formData, priority: e.target.value as any })} className={`${inputClass} cursor-pointer transition-all duration-200`}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Status</label>
                  <select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value as any })} className={`${inputClass} cursor-pointer transition-all duration-200`}>
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Due Date</label>
                <input type="date" value={formData.due_date} onChange={e => setFormData({ ...formData, due_date: e.target.value })} className={inputClass} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeModal} className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.05] text-gray-300 text-sm font-semibold hover:bg-white/[0.10] transition-colors border border-white/[0.08]">Cancel</button>
                <button type="submit" className="btn-primary flex-1 px-4 py-2.5 text-sm">
                  {editingTask ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
}
