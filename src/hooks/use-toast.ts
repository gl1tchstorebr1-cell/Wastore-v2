import React, { useCallback, useState } from 'react';

type ToastVariant = 'default' | 'destructive';

interface Toast {
  id: string;
  title?: string;
  description?: string;
  variant?: ToastVariant;
}

let toastListeners: ((toast: Toast) => void)[] = [];

export const toast = (opts: Omit<Toast, 'id'>) => {
  const t: Toast = { ...opts, id: Math.random().toString(36).slice(2) };
  toastListeners.forEach(fn => fn(t));
};

export const useToast = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  
  const addToast = useCallback((t: Toast) => {
    setToasts(prev => [...prev, t]);
    setTimeout(() => setToasts(prev => prev.filter(x => x.id !== t.id)), 3000);
  }, []);

  React.useEffect(() => {
    toastListeners.push(addToast);
    return () => { toastListeners = toastListeners.filter(fn => fn !== addToast); };
  }, [addToast]);

  return {
    toast: (opts: Omit<Toast, 'id'>) => {
      const t: Toast = { ...opts, id: Math.random().toString(36).slice(2) };
      addToast(t);
    },
    toasts,
  };
};
