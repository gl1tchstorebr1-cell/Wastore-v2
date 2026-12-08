import React from 'react';
import { Download } from 'lucide-react';
import { usePWA } from '../../src/contexts/PWAContext';

export interface InstallAppButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost' | 'compact';
  className?: string;
  label?: string;
}

export const InstallAppButton: React.FC<InstallAppButtonProps> = ({
  variant = 'secondary',
  className = '',
  label = 'Instalar aplicativo',
}) => {
  const { canInstall, isInstalled, installCapability, promptInstall, openInstallModal } = usePWA();

  if (isInstalled || !canInstall) {
    return null;
  }

  const handleClick = async () => {
    if (installCapability === 'native_prompt') {
      const outcome = await promptInstall();
      if (outcome === 'unavailable') {
        openInstallModal();
      }
      return;
    }
    openInstallModal();
  };

  const stylesByVariant: Record<NonNullable<InstallAppButtonProps['variant']>, string> = {
    primary:
      'bg-blue-700 hover:bg-blue-800 text-white border border-blue-700 shadow-sm min-h-[42px] sm:min-h-[38px] px-3.5',
    secondary:
      'bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-800 dark:text-gray-100 border border-gray-200 dark:border-gray-700 min-h-[40px] sm:min-h-[36px] px-3',
    ghost:
      'text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 min-h-[40px] px-3',
    compact:
      'bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 min-h-[40px] sm:min-h-[36px] px-2.5 sm:px-3',
  };

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${stylesByVariant[variant]} ${className}`}
    >
      <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
      <span className={variant === 'compact' ? 'hidden sm:inline' : ''}>{label}</span>
    </button>
  );
};
