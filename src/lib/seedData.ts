import { supabase } from './supabase';
import type { Database } from './database.types';

type HabitInsert = Database['public']['Tables']['habits']['Insert'];
type TaskInsert = Database['public']['Tables']['tasks']['Insert'];

// Default habits for new users
const DEFAULT_HABITS: Omit<HabitInsert, 'id' | 'user_id'>[] = [
  {
    title: 'Morning Exercise',
    description: 'Start your day with 30 minutes of exercise',
    frequency: 'daily',
    icon: '💪',
    color: '#FF6B6B',
    current_streak: 0,
    best_streak: 0,
    is_active: true,
  },
  {
    title: 'Drink Water',
    description: 'Drink at least 8 glasses of water',
    frequency: 'daily',
    icon: '💧',
    color: '#4ECDC4',
    current_streak: 0,
    best_streak: 0,
    is_active: true,
  },
  {
    title: 'Read',
    description: 'Read for at least 20 minutes',
    frequency: 'daily',
    icon: '📚',
    color: '#95E1D3',
    current_streak: 0,
    best_streak: 0,
    is_active: true,
  },
  {
    title: 'Meditation',
    description: 'Practice meditation or mindfulness',
    frequency: 'daily',
    icon: '🧘',
    color: '#C7CEEA',
    current_streak: 0,
    best_streak: 0,
    is_active: true,
  },
  {
    title: 'Sleep 8 Hours',
    description: 'Get a full night of sleep (8+ hours)',
    frequency: 'daily',
    icon: '😴',
    color: '#B19CD9',
    current_streak: 0,
    best_streak: 0,
    is_active: true,
  },
];

// Default tasks for new users
const DEFAULT_TASKS: Omit<TaskInsert, 'id' | 'user_id'>[] = [
  {
    title: 'Review Weekly Goals',
    description: 'Set and review your goals for the week',
    priority: 'high',
    status: 'pending',
    due_date: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Tomorrow
  },
  {
    title: 'Plan Tomorrow',
    description: 'Plan your tasks for tomorrow evening',
    priority: 'medium',
    status: 'pending',
    due_date: new Date().toISOString().split('T')[0], // Today
  },
  {
    title: 'Check Progress',
    description: 'Review your habit progress and streaks',
    priority: 'medium',
    status: 'pending',
    due_date: new Date(Date.now() + 604800000).toISOString().split('T')[0], // Next week
  },
];

export async function seedDefaultHabitsAndTasks(userId: string): Promise<void> {
  try {
    // Check if user already has habits (to avoid duplicates)
    const { data: existingHabits } = await supabase
      .from('habits')
      .select('id')
      .eq('user_id', userId)
      .is('deleted_at', null)
      .limit(1);

    if (existingHabits && existingHabits.length > 0) {
      // User already has habits, skip seeding
      return;
    }

    // Insert default habits
    const habitInsertData: HabitInsert[] = DEFAULT_HABITS.map((habit) => ({
      ...habit,
      user_id: userId,
    }));

    const { error: habitsError } = await supabase
      .from('habits')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(habitInsertData as any);

    if (habitsError) {
      console.warn('Error seeding habits:', habitsError);
      // Don't throw - continue to seed tasks
    }

    // Insert default tasks
    const taskInsertData: TaskInsert[] = DEFAULT_TASKS.map((task) => ({
      ...task,
      user_id: userId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));

    const { error: tasksError } = await supabase
      .from('tasks')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(taskInsertData as any);

    if (tasksError) {
      console.warn('Error seeding tasks:', tasksError);
      // Don't throw - let the app continue
    }
  } catch (error) {
    console.warn('Error seeding default data:', error);
    // Silently fail - user can create their own habits/tasks
  }
}
