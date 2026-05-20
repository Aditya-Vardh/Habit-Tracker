import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Plus, Edit2, Trash2, CheckCircle, Clock, AlertCircle, X, ListTodo, Zap, BarChart2, GripVertical } from 'lucide-react';
import { Database } from '../lib/database.types';
import { toast } from '../lib/useToast';

type Task = Database['public']['Tables']['tasks']['Row'];
type TaskInsert = Database['public']['Tables']['tasks']['Insert'];
type TaskUpdate = Database['public']['Tables']['tasks']['Update'];
type TaskHistoryInsert = Database['public']['Tables']['task_history']['Insert'];

const priorityConfig = {
  low: { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/20', bar: '#10b981', glow: 'shadow-green-500/20', label: 'Low' },
  medium: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/20', bar: '#f59e0b', glow: 'shadow-yellow-500/20', label: 'Medium' },
  high: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20', bar: '#ef4444', glow: 'shadow-red-500/20', label: 'High' },
};

const statusConfig = {
  pending: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'Pending', dot: 'bg-gray-500' },
  in_progress: { bg: 'bg-blue-500/10', text: 'text-blue-400', label: 'In Progress', dot: 'bg-blue-400' },
  completed: { bg: 'bg-green-500/10', text: 'text-green-400', label: 'Completed', dot: 'bg-green-400' },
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

  const inputClass = 'w-full px-4 py-3 bg-white/[0.05] border border-white/10 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 focus:border-cyan-400/40 transition-all duration-200 text-sm';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">My Tasks</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {completionRate}% complete · {inProgressCount} in progress
          </p>
          <p className="text-xs text-gray-400 mt-1">Drag tasks to reorder your list</p>
        </div>
        <button
          onClick={() => openModal()}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-white text-sm font-semibold hover:from-cyan-500 hover:to-blue-600 transition-all duration-200 shadow-lg shadow-cyan-500/25 hover:scale-105 active:scale-95"
        >
          <Plus className="w-4 h-4" /> New Task
        </button>
      </div>

      {/* Stats bar (hover for details) */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'All', count: tasks.length, color: 'text-gray-300', active: filter === 'all', id: 'all' as const },
          { label: 'Pending', count: pendingCount, color: 'text-gray-400', active: filter === 'pending', id: 'pending' as const },
          { label: 'In Progress', count: inProgressCount, color: 'text-blue-400', active: filter === 'in_progress', id: 'in_progress' as const },
          { label: 'Done', count: completedCount, color: 'text-green-400', active: filter === 'completed', id: 'completed' as const },
        ].map(s => (
          <button
            key={s.id}
            onClick={() => setFilter(s.id)}
            className={`p-3 rounded-xl text-left transition-all border ${s.active
              ? 'bg-white/[0.08] border-white/20'
              : 'bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.06]'}`}
          >
            <p className={`text-xl font-black ${s.color}`}>{s.count}</p>
            <p className="text-xs text-gray-600 mt-0.5">{s.label}</p>
          </button>
        ))}
      </div>

      {/* Task grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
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
              className={`glass-card border-white/[0.07] border-l-2 animate-slide-up transition-all duration-300 overflow-hidden group hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-[0_8px_30px_rgba(0,0,0,0.35)] ${isOverdue ? 'shadow-[inset_0_0_0_1px_rgba(239,68,68,0.12)]' : ''}`}
            >
              <div className="p-5">
                <div className="flex items-start gap-3 mb-3 relative">
                  <div title="Drag to reorder" className="absolute top-2 right-2 drag-handle text-gray-400 hover:text-gray-200">
                    <GripVertical className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-semibold text-sm leading-tight mb-2 transition-colors duration-200 ${task.status === 'completed' ? 'line-through text-gray-500' : 'text-white'}`}>
                      {task.title}
                    </h3>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${pc.bg} ${pc.text}`}>
                        {pc.label.toUpperCase()}
                      </span>
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-1 ${sc.bg} ${sc.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${sc.dot} inline-block`} />
                        {sc.label.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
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
                    <button onClick={(e) => { e.stopPropagation(); updateTaskStatus(task.id, 'in_progress'); }} className="flex-1 px-2.5 py-1.5 rounded-lg bg-blue-500/10 text-blue-400 text-xs font-semibold hover:bg-blue-500/20 transition-all active:scale-95">
                      Start
                    </button>
                  )}
                  {task.status !== 'completed' ? (
                    <button onClick={(e) => { e.stopPropagation(); updateTaskStatus(task.id, 'completed'); }} className="flex-1 px-2.5 py-1.5 rounded-lg bg-green-500/10 text-green-400 text-xs font-semibold hover:bg-green-500/20 transition-all active:scale-95 flex items-center justify-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Complete
                    </button>
                  ) : (
                    <button onClick={(e) => { e.stopPropagation(); updateTaskStatus(task.id, 'pending'); }} className="flex-1 px-2.5 py-1.5 rounded-lg bg-gray-500/10 text-gray-400 text-xs font-semibold hover:bg-gray-500/20 transition-all active:scale-95">
                      Reopen
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredTasks.length === 0 && (
          <div className="col-span-full glass-card p-12 border-white/[0.06] text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/10 flex items-center justify-center mx-auto mb-4">
              <ListTodo className="w-8 h-8 text-gray-700" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-1">No tasks found</h3>
            <p className="text-gray-600 text-sm mb-5">
              {filter === 'all' ? 'Create your first task and earn +15 XP each time you complete one!' : `No ${filter.replace('_', ' ')} tasks right now.`}
            </p>
            {filter === 'all' && (
              <button onClick={() => openModal()} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-white text-sm font-semibold hover:from-cyan-500 hover:to-blue-600 transition-all duration-200 shadow-lg shadow-cyan-500/25">
                <Plus className="w-4 h-4" /> Create Your First Task
              </button>
            )}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in" onClick={closeModal}>
          <div className="glass-card border-white/[0.10] max-w-md w-full shadow-2xl shadow-black/60 animate-scale-in max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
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
                <button type="submit" className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-white text-sm font-semibold hover:from-cyan-500 hover:to-blue-600 transition-all duration-200 shadow-lg shadow-cyan-500/20">
                  {editingTask ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
