import { useEffect } from 'react';
import { CheckCircle, XCircle, Info, AlertTriangle, Zap } from 'lucide-react';
import type { Toast } from '../lib/useToast';
import { useAutoRemove } from '../lib/useToast';

interface ToastItemProps {
    toast: Toast;
    onRemove: (id: string) => void;
}

const config = {
    success: { icon: CheckCircle, bg: 'bg-green-500/15', border: 'border-green-500/30', text: 'text-green-300', iconColor: 'text-green-400' },
    error: { icon: XCircle, bg: 'bg-red-500/15', border: 'border-red-500/30', text: 'text-red-300', iconColor: 'text-red-400' },
    info: { icon: Info, bg: 'bg-blue-500/15', border: 'border-blue-500/30', text: 'text-blue-300', iconColor: 'text-blue-400' },
    warning: { icon: AlertTriangle, bg: 'bg-yellow-500/15', border: 'border-yellow-500/30', text: 'text-yellow-300', iconColor: 'text-yellow-400' },
    xp: { icon: Zap, bg: 'bg-purple-500/15', border: 'border-purple-500/30', text: 'text-purple-300', iconColor: 'text-purple-400' },
};

function ToastItem({ toast, onRemove }: ToastItemProps) {
    const c = config[toast.type];
    const Icon = c.icon;
    useAutoRemove(toast.id, toast.duration ?? 3000, onRemove);

    return (
        <div
            className={`flex items-center gap-3 px-4 py-3 rounded-2xl border backdrop-blur-2xl shadow-2xl shadow-black/60 min-w-[260px] max-w-[380px] animate-slide-in-right ${c.bg} ${c.border}`}
            style={{ willChange: 'transform, opacity' }}
        >
            <Icon className={`w-4 h-4 flex-shrink-0 ${c.iconColor}`} />
            <p className={`text-sm font-medium flex-1 ${c.text}`}>{toast.message}</p>
            <button
                onClick={() => onRemove(toast.id)}
                className="text-white/30 hover:text-white/70 transition-colors ml-1 flex-shrink-0"
            >
                ×
            </button>
        </div>
    );
}

interface ToastContainerProps {
    toasts: Toast[];
    onRemove: (id: string) => void;
}

export default function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
    if (toasts.length === 0) return null;
    return (
        <div className="fixed bottom-6 right-6 z-[200] flex flex-col gap-2 items-end pointer-events-none">
            {toasts.map(t => (
                <div key={t.id} className="pointer-events-auto">
                    <ToastItem toast={t} onRemove={onRemove} />
                </div>
            ))}
        </div>
    );
}
