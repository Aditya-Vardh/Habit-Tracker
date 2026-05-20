import { useState, useCallback, useEffect, useRef } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'xp';

export interface Toast {
    id: string;
    message: string;
    type: ToastType;
    duration?: number;
}

export function useToast() {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const idRef = useRef(0);

    const addToast = useCallback((message: string, type: ToastType = 'info', duration = 3000) => {
        const id = `toast-${++idRef.current}`;
        setToasts(prev => [...prev, { id, message, type, duration }]);
        return id;
    }, []);

    const removeToast = useCallback((id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    const toast = {
        success: (msg: string, duration?: number) => addToast(msg, 'success', duration),
        error: (msg: string, duration?: number) => addToast(msg, 'error', duration),
        info: (msg: string, duration?: number) => addToast(msg, 'info', duration),
        warning: (msg: string, duration?: number) => addToast(msg, 'warning', duration),
        xp: (msg: string, duration?: number) => addToast(msg, 'xp', duration ?? 2000),
    };

    return { toasts, toast, removeToast };
}

// Global toast event bus (simple pub-sub, no context needed)
type ToastHandler = (message: string, type: ToastType, duration?: number) => void;
let _handler: ToastHandler | null = null;

export function registerToastHandler(h: ToastHandler) {
    _handler = h;
}

export function globalToast(message: string, type: ToastType = 'info', duration?: number) {
    if (_handler) _handler(message, type, duration);
}

export const toast = {
    success: (msg: string, d?: number) => globalToast(msg, 'success', d),
    error: (msg: string, d?: number) => globalToast(msg, 'error', d),
    info: (msg: string, d?: number) => globalToast(msg, 'info', d),
    warning: (msg: string, d?: number) => globalToast(msg, 'warning', d),
    xp: (msg: string, d?: number) => globalToast(msg, 'xp', d ?? 2000),
};

// Dummy export to allow hook usage inside components
export function useAutoRemove(id: string, duration: number, remove: (id: string) => void) {
    useEffect(() => {
        const t = window.setTimeout(() => remove(id), duration);
        return () => window.clearTimeout(t);
    }, [id, duration, remove]);
}
