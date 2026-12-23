'use client';

import { useToast } from '@/hooks/use-toast';
import { cn } from '@seller-hub/shared/utils';
import { X } from 'lucide-react';

export function Toaster() {
  const { toasts } = useToast();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-1rem)]">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'flex items-start gap-3 p-4 rounded-lg border shadow-lg bg-card animate-in slide-in-from-right',
            toast.variant === 'destructive' && 'border-destructive/50 bg-destructive/10 text-destructive',
            toast.variant === 'success' && 'border-success/50 bg-success/10 text-success'
          )}
          role="alert"
          aria-live="polite"
        >
          <div className="flex-1">
            <p className="text-sm font-medium">{toast.title}</p>
            {toast.description && (
              <p className="text-sm text-muted-foreground mt-1">{toast.description}</p>
            )}
          </div>
          <button
            onClick={() => toast.dismiss()}
            className="flex-shrink-0 p-1 rounded hover:bg-accent transition-colors"
            aria-label="Fechar notificação"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}