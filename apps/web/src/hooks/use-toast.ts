'use client';

import { useCallback, useState } from 'react';

type ToastVariant = 'default' | 'destructive' | 'success';

interface Toast {
  id: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
}

let toastState: { toasts: Toast[] } = { toasts: [] };
let listeners: Array<(toasts: Toast[]) => void> = [];

function notify() {
  listeners.forEach((listener) => listener(toastState.toasts));
}

export function useToast() {
  const [, forceUpdate] = useState({});

  const toast = useCallback((props: Omit<Toast, 'id' | 'dismiss'>) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: Toast = {
      ...props,
      id,
      dismiss: () => {
        toastState.toasts = toastState.toasts.filter((t) => t.id !== id);
        notify();
      },
    };
    toastState.toasts = [...toastState.toasts, newToast];
    notify();
    return id;
  }, []);

  const dismiss = useCallback((id: string) => {
    toastState.toasts = toastState.toasts.filter((t) => t.id !== id);
    notify();
  }, []);

  return { toasts: toastState.toasts, toast, dismiss };
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
}