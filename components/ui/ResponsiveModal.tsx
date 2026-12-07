import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface ResponsiveModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fullScreenOnMobile?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ResponsiveModalProps['size']>, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-xl',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
};

/**
 * Modal/Bottom-Sheet adaptativo global:
 * - Mobile (< 640px): bottom sheet com alça ou tela cheia para formulários complexos,
 *   cabeçalho fixo, corpo rolável e rodapé fixo com safe-area.
 * - Tablet/Desktop (>= 640px): modal centralizado com altura limitada a 90dvh.
 */
export const ResponsiveModal: React.FC<ResponsiveModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  description,
  size = 'md',
  fullScreenOnMobile = false,
  footer,
  children,
}) => {
  const modalSubtitle = subtitle ?? description;
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${SIZE_CLASSES[size]} bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xl flex flex-col overflow-hidden ${
          fullScreenOnMobile
            ? 'h-[100dvh] sm:h-auto sm:max-h-[90dvh] rounded-none sm:rounded-2xl'
            : 'max-h-[92dvh] sm:max-h-[90dvh] rounded-t-3xl sm:rounded-2xl'
        }`}
      >
        {!fullScreenOnMobile && (
          <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
            <span className="w-10 h-1.5 rounded-full bg-gray-300 dark:bg-gray-700" />
          </div>
        )}

        <header className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-gray-900 dark:text-gray-100 truncate">
              {title}
            </h2>
            {modalSubtitle && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">{modalSubtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="w-11 h-11 sm:w-9 sm:h-9 rounded-xl sm:rounded-lg inline-flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 shrink-0 transition-colors"
          >
            <X className="w-5 h-5 sm:w-4 sm:h-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">{children}</div>

        {footer && (
          <footer className="px-4 sm:px-6 py-3.5 border-t border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/90 shrink-0 pb-safe">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
};
