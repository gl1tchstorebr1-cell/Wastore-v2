import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

export const Dialog: React.FC<DialogProps> = ({ open, onOpenChange, children }) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange?.(false);
    };
    if (open) document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onOpenChange]);

  return (
    <>
      {React.Children.map(children, child => {
        if (React.isValidElement(child) && (child.type as React.FC).displayName === 'DialogTrigger') {
          return React.cloneElement(child as React.ReactElement<{ onClick?: () => void }>, {
            onClick: () => onOpenChange?.(true)
          });
        }
        if (React.isValidElement(child) && (child.type as React.FC).displayName === 'DialogContent') {
          if (!open) return null;
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center">
              <div className="absolute inset-0 bg-black/50" onClick={() => onOpenChange?.(false)} />
              <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto mx-4">
                {child}
              </div>
            </div>
          );
        }
        return child;
      })}
    </>
  );
};

interface DialogTriggerProps {
  children: React.ReactNode;
  asChild?: boolean;
  onClick?: () => void;
}

export const DialogTrigger: React.FC<DialogTriggerProps> = ({ children, onClick }) => {
  return React.cloneElement(React.Children.only(children) as React.ReactElement<{ onClick?: () => void }>, { onClick });
};
DialogTrigger.displayName = 'DialogTrigger';

export const DialogContent: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`p-6 ${className}`}>{children}</div>
);
DialogContent.displayName = 'DialogContent';

export const DialogHeader: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="mb-4">{children}</div>
);

export const DialogTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="text-xl font-black text-gray-900">{children}</h2>
);
