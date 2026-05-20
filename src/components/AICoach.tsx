import { useState, useRef, useEffect } from 'react';
import { X, Bot, Send, Sparkles, TrendingUp, Zap, Clock } from 'lucide-react';

interface Message {
    id: number;
    role: 'user' | 'coach';
    text: string;
}

interface AICoachProps {
    onClose: () => void;
    maxStreak?: number;
    completionRate?: number;
    habitsCount?: number;
}

function getCoachResponse(input: string, maxStreak: number, completionRate: number): string {
    const lower = input.toLowerCase();

    // Keyword-based intelligent responses
    if (lower.includes('workout') || lower.includes('exercise') || lower.includes('gym')) {
        if (lower.includes('miss') || lower.includes('skip') || lower.includes('fail')) {
            return "💪 Missing workouts happens to everyone! Try anchoring your workout to an existing habit — like right after your morning coffee. Starting with just 10 minutes removes the mental barrier. Consistency beats intensity every time.";
        }
        return "🏋️ Exercise is one of the highest-leverage habits! Try pairing it with something you already do daily. Morning workouts have the best completion rates since willpower is highest then.";
    }

    if (lower.includes('sleep') || lower.includes('tired') || lower.includes('rest')) {
        return "😴 Sleep is the foundation of all other habits! A consistent bed time beats everything else. Try a digital sunset — no screens 30 min before bed. Your morning habits will thank you.";
    }

    if (lower.includes('motivat') || lower.includes('lazy') || lower.includes('can\'t')) {
        return `⚡ Motivation is unreliable — systems are everything. With a ${maxStreak}-day streak and ${completionRate}% completion, you've already proved you can do this! Focus on making habits so small they feel ridiculous to skip.`;
    }

    if (lower.includes('streak') || lower.includes('streak miss') || lower.includes('forgot')) {
        if (maxStreak > 3) return `🔥 Your best streak is ${maxStreak} days — that's real proof you're capable! One missed day doesn't erase progress. The key rule: never miss twice in a row.`;
        return "🔥 Building a streak takes time. Start with just 3 days — that's all! Once you hit 3, aim for 7, then 14. Small wins build momentum.";
    }

    if (lower.includes('morning') || lower.includes('wake') || lower.includes('routine')) {
        return "🌅 Morning routines are the most powerful habit stacks. The first 30 minutes of your day set the tone. Try: wake → hydrate → move (even 5 min) → journal. This combo has an 80%+ habit retention rate.";
    }

    if (lower.includes('evening') || lower.includes('night') || lower.includes('10pm') || lower.includes('afternoon')) {
        return "🌙 Evening habits work great for reflection and wind-down. Your data shows evening is a tougher slot — consider moving time-sensitive habits to midday if possible. The 5pm energy dip is real!";
    }

    if (lower.includes('meditation') || lower.includes('mindful') || lower.includes('calm')) {
        return "🧘 Meditation is a superpower! Even 5 minutes daily compounds massively over months. Apps like Headspace or just a timer work. Pair it with an existing trigger: 'After I brush teeth, I meditate.'";
    }

    if (lower.includes('read') || lower.includes('book') || lower.includes('learn')) {
        return "📚 Reading is the meta-skill of productivity! 15 pages a day = 12+ books/year. Try the 'reading trigger': every time you pick up your phone habitually, read 5 pages instead.";
    }

    if (lower.includes('water') || lower.includes('drink') || lower.includes('hydrat')) {
        return "💧 Hydration affects focus, energy, and mood significantly! A simple trick: a big glass of water first thing in the morning before anything else. Keep a water bottle visible — out of sight means out of mind.";
    }

    if (lower.includes('stress') || lower.includes('anxious') || lower.includes('overwhelm')) {
        return `🌿 When overwhelmed, simplify ruthlessly. You already have a ${completionRate}% completion rate — that's strong! Consider cutting your habit list to just 3 non-negotiables and add more only when those feel automatic.`;
    }

    if (lower.includes('track') || lower.includes('progress') || lower.includes('improve')) {
        return `📊 Your progress is strong! At ${completionRate}% completion, you're in the top tier of habit builders. To improve further, look for patterns: which day of the week has lowest completion? That's your opportunity.`;
    }

    if (lower.includes('tip') || lower.includes('advice') || lower.includes('suggest') || lower.includes('help')) {
        return "🎯 Top habit science tips:\n1. Habit stack — link new habits to existing ones\n2. Two-minute rule — start with just 2 minutes\n3. Environment design — make good habits easier\n4. Never miss twice — perfection isn't the goal\n5. Track publicly — accountability accelerates results";
    }

    if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
        return `👋 Hey there! I'm your AI Habit Coach. I can see you've got a ${maxStreak}-day streak running strong at ${completionRate}% completion! Ask me about specific habits, motivation, timing, or anything you want to improve.`;
    }

    // Generic smart response based on their stats
    if (completionRate >= 80) {
        return `⭐ With a ${completionRate}% completion rate, you're doing exceptionally well! Tell me about a specific habit you want to improve — I can give you targeted strategies based on habit science.`;
    } else if (completionRate >= 60) {
        return `📈 You're at ${completionRate}% — solid foundation! The biggest gains come from being consistent with your highest-impact habits. Which habit feels hardest to stick to? Let's troubleshoot that one.`;
    } else {
        return `🌱 Every habit master started exactly where you are. The key insight: make it impossibly easy. What's one habit you want to fix? Tell me more and I'll give you a specific action plan.`;
    }
}

const QUICK_PROMPTS = [
    { icon: '💪', text: 'I keep missing workouts' },
    { icon: '📈', text: 'How can I improve my streak?' },
    { icon: '🌅', text: 'Best morning routine tips?' },
    { icon: '🧠', text: 'Give me habit science tips' },
];

export default function AICoach({ onClose, maxStreak = 0, completionRate = 0, habitsCount = 0 }: AICoachProps) {
    const [messages, setMessages] = useState<Message[]>([
        {
            id: 0,
            role: 'coach',
            text: `Hey! I'm your AI Habit Coach 🤖\n\nI can see you have ${habitsCount} habit${habitsCount !== 1 ? 's' : ''} tracked with a ${maxStreak}-day max streak and ${completionRate}% completion rate.\n\nAsk me anything about your habits, motivation, or how to improve!`,
        },
    ]);
    const [input, setInput] = useState('');
    const [typing, setTyping] = useState(false);
    const idRef = useRef(1);
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, typing]);

    const sendMessage = (text: string) => {
        if (!text.trim()) return;
        const userMsg: Message = { id: idRef.current++, role: 'user', text: text.trim() };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setTyping(true);

        const delay = 800 + Math.random() * 600;
        window.setTimeout(() => {
            const response = getCoachResponse(text, maxStreak, completionRate);
            const coachMsg: Message = { id: idRef.current++, role: 'coach', text: response };
            setMessages(prev => [...prev, coachMsg]);
            setTyping(false);
        }, delay);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        sendMessage(input);
    };

    return (
        <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-end sm:justify-end p-4 sm:p-6 pointer-events-none">
            <div className="pointer-events-auto w-full max-w-sm h-[550px] flex flex-col glass-card border-white/[0.12] shadow-2xl shadow-black/60 animate-slide-up overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] flex-shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
                            <Bot className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <p className="text-white font-semibold text-sm">AI Habit Coach</p>
                            <div className="flex items-center gap-1.5">
                                <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                                <p className="text-xs text-gray-500">Always ready to help</p>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.10] text-gray-500 hover:text-white transition-all border border-white/[0.07]"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Stats bar */}
                <div className="flex items-center gap-3 px-5 py-2.5 bg-white/[0.03] border-b border-white/[0.05] flex-shrink-0">
                    <div className="flex items-center gap-1.5 text-xs">
                        <Zap className="w-3.5 h-3.5 text-orange-400" />
                        <span className="text-gray-400">{maxStreak}d streak</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs">
                        <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="text-gray-400">{completionRate}% rate</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs">
                        <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                        <span className="text-gray-400">{habitsCount} habits</span>
                    </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 scroll-smooth">
                    {messages.map(msg => (
                        <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.role === 'coach' && (
                                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center mr-2 mt-0.5 flex-shrink-0">
                                    <Bot className="w-3.5 h-3.5 text-white" />
                                </div>
                            )}
                            <div
                                className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm whitespace-pre-wrap leading-relaxed ${msg.role === 'user'
                                        ? 'bg-gradient-to-br from-cyan-400 to-blue-500 text-white rounded-br-sm'
                                        : 'bg-white/[0.07] text-gray-200 border border-white/[0.08] rounded-bl-sm'
                                    }`}
                            >
                                {msg.text}
                            </div>
                        </div>
                    ))}

                    {typing && (
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0">
                                <Bot className="w-3.5 h-3.5 text-white" />
                            </div>
                            <div className="bg-white/[0.07] border border-white/[0.08] px-4 py-2.5 rounded-2xl rounded-bl-sm">
                                <div className="flex gap-1 items-center h-4">
                                    <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={bottomRef} />
                </div>

                {/* Quick prompts */}
                {messages.length <= 1 && (
                    <div className="px-4 pb-2 flex gap-2 flex-wrap flex-shrink-0">
                        {QUICK_PROMPTS.map(qp => (
                            <button
                                key={qp.text}
                                onClick={() => sendMessage(qp.text)}
                                className="text-xs px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-gray-300 border border-white/[0.08] transition-all whitespace-nowrap"
                            >
                                {qp.icon} {qp.text}
                            </button>
                        ))}
                    </div>
                )}

                {/* Input */}
                <form onSubmit={handleSubmit} className="flex items-center gap-2 px-4 py-3 border-t border-white/[0.08] flex-shrink-0">
                    <input
                        type="text"
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        placeholder="Ask anything about your habits..."
                        className="flex-1 bg-white/[0.06] border border-white/[0.10] rounded-xl px-4 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-400/40 focus:border-purple-400/40 transition-all"
                        disabled={typing}
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || typing}
                        className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 text-white hover:from-purple-400 hover:to-blue-400 transition-all active:scale-95 disabled:opacity-40 shadow-lg shadow-purple-500/20"
                    >
                        <Send className="w-4 h-4" />
                    </button>
                </form>
            </div>
        </div>
    );
}
