export interface Badge {
    id: string;
    name: string;
    emoji: string;
    description: string;
}

export interface Level {
    level: number;
    title: string;
    minXP: number;
    maxXP: number;
    color: string;
}

const LEVELS: Level[] = [
    { level: 1, title: 'Beginner', minXP: 0, maxXP: 100, color: '#94a3b8' },
    { level: 2, title: 'Explorer', minXP: 100, maxXP: 250, color: '#22d3ee' },
    { level: 3, title: 'Builder', minXP: 250, maxXP: 500, color: '#3b82f6' },
    { level: 4, title: 'Achiever', minXP: 500, maxXP: 900, color: '#8b5cf6' },
    { level: 5, title: 'Champion', minXP: 900, maxXP: 1400, color: '#f59e0b' },
    { level: 6, title: 'Master', minXP: 1400, maxXP: 2000, color: '#f97316' },
    { level: 7, title: 'Legend', minXP: 2000, maxXP: 3000, color: '#ef4444' },
    { level: 8, title: 'Myth', minXP: 3000, maxXP: 99999, color: '#ec4899' },
];

export function getXPForAction(type: 'habit' | 'task' | 'streak', streakCount = 0): number {
    switch (type) {
        case 'habit': return 10;
        case 'task': return 15;
        case 'streak': return Math.min(streakCount * 5, 50); // bonus XP, capped
        default: return 0;
    }
}

export function getLevel(xp: number): Level {
    for (let i = LEVELS.length - 1; i >= 0; i--) {
        if (xp >= LEVELS[i].minXP) return LEVELS[i];
    }
    return LEVELS[0];
}

export function getLevelProgress(xp: number): number {
    const lvl = getLevel(xp);
    if (lvl.maxXP === 99999) return 100;
    const range = lvl.maxXP - lvl.minXP;
    const earned = xp - lvl.minXP;
    return Math.round((earned / range) * 100);
}

export function getXPProgressDetails(xp: number) {
    const level = getLevel(xp);
    const progressPct = getLevelProgress(xp);
    const xpInLevel = xp - level.minXP;
    const xpToNext =
        level.maxXP === 99999 ? 0 : Math.max(0, level.maxXP - xp);
    const nextLevel =
        level.maxXP === 99999
            ? null
            : LEVELS.find((l) => l.level === level.level + 1) ?? null;
    return {
        level,
        progressPct,
        xpInLevel,
        xpToNext,
        nextLevel,
        totalXP: xp,
    };
}

export function estimateTotalXP(habitsCompleted: number, tasksCompleted: number, maxStreak: number): number {
    return habitsCompleted * 10 + tasksCompleted * 15 + Math.min(maxStreak * 5, 200);
}

export function getBadges(maxHabitStreak: number, totalHabitsCompleted: number, totalTasksCompleted: number): Badge[] {
    const badges: Badge[] = [];

    if (maxHabitStreak >= 3) badges.push({ id: 'streak3', name: '3-Day Streak', emoji: '🔥', description: 'Complete habits 3 days in a row' });
    if (maxHabitStreak >= 7) badges.push({ id: 'streak7', name: '7-Day Warrior', emoji: '⚡', description: 'Complete habits 7 days in a row' });
    if (maxHabitStreak >= 14) badges.push({ id: 'streak14', name: 'Fortnight Hero', emoji: '🏆', description: 'Complete habits 14 days in a row' });
    if (maxHabitStreak >= 30) badges.push({ id: 'streak30', name: 'Month Master', emoji: '💎', description: 'Complete habits 30 days in a row' });
    if (totalHabitsCompleted >= 10) badges.push({ id: 'hab10', name: 'Habit Starter', emoji: '🌱', description: 'Complete 10 habit logs' });
    if (totalHabitsCompleted >= 50) badges.push({ id: 'hab50', name: 'Habit Builder', emoji: '🛠️', description: 'Complete 50 habit logs' });
    if (totalHabitsCompleted >= 100) badges.push({ id: 'hab100', name: 'Habit Machine', emoji: '🤖', description: 'Complete 100 habit logs' });
    if (totalTasksCompleted >= 5) badges.push({ id: 'task5', name: 'Task Starter', emoji: '✅', description: 'Complete 5 tasks' });
    if (totalTasksCompleted >= 20) badges.push({ id: 'task20', name: 'Task Pro', emoji: '⭐', description: 'Complete 20 tasks' });

    return badges;
}

export function getMotivationalInsight(maxStreak: number, completionRate: number, completedToday: number): string {
    if (maxStreak >= 7 && completionRate >= 80) return `🔥 ${maxStreak} day streak — you're on fire! Keep the momentum!`;
    if (maxStreak >= 3) return `⚡ ${maxStreak} day streak — keep it going! You're building a great habit!`;
    if (completionRate >= 90) return `🌟 Amazing ${completionRate}% success rate! You're crushing it!`;
    if (completionRate >= 70) return `📈 ${completionRate}% completion rate — stronger every week!`;
    if (completedToday > 0) return `✨ You've completed ${completedToday} item${completedToday > 1 ? 's' : ''} today — great start!`;
    return `🚀 Start today — consistency is the key to success!`;
}

export function getDailyGreeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    if (h < 21) return 'Good evening';
    return 'Good night';
}

const DAILY_QUOTES = [
  'Discipline beats motivation.',
  'Small steps. Every day.',
  'Show up — even if it’s messy.',
  'Consistency is a superpower.',
  'Start where you are. Use what you have.',
  'Your future self is watching.',
  'Make it easy. Then make it automatic.',
  'One good decision at a time.',
  'Progress over perfection.',
  'Win the day — then repeat.',
  'You don’t need more time. You need a plan.',
  'Focus is saying no to the noise.',
];

function hashString(input: string) {
  // simple deterministic hash
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Stable “random” quote that changes once per day. */
export function getDailyQuote(seed: string = 'global', date = new Date()): string {
  const key = `${date.toISOString().slice(0, 10)}:${seed}`;
  const idx = hashString(key) % DAILY_QUOTES.length;
  return DAILY_QUOTES[idx];
}
