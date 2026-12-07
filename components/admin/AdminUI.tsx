import React from 'react';

type DivProps = React.HTMLAttributes<HTMLDivElement>;

export const Card: React.FC<DivProps> = ({ className = '', children, ...props }) => (
  <div
    className={`bg-white rounded-2xl border border-gray-100 shadow-sm ${className}`}
    {...props}
  >
    {children}
  </div>
);

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  icon?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions, icon }) => (
  <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-3.5 sm:gap-4 mb-5 sm:mb-7">
    <div className="flex items-start sm:items-center gap-3 min-w-0">
      {icon && (
        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <h1 className="zs-title-page font-bold text-gray-900 break-words">{title}</h1>
        {description && (
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5 leading-relaxed">{description}</p>
        )}
      </div>
    </div>
    {actions && (
      <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto [&>*]:max-w-full">
        {actions}
      </div>
    )}
  </header>
);

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-blue-700 text-white hover:bg-blue-800 shadow-sm',
  secondary: 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50',
  ghost: 'text-gray-600 hover:text-gray-900 hover:bg-gray-100',
  danger: 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-100',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] sm:min-h-[34px] px-3 py-1.5 text-xs',
  md: 'min-h-[44px] sm:min-h-[40px] px-4 py-2.5 text-sm',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) => (
  <button
    className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    {...props}
  >
    {children}
  </button>
);

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: 'neutral' | 'danger' | 'primary';
}

export const IconButton: React.FC<IconButtonProps> = ({
  tone = 'neutral',
  className = '',
  children,
  ...props
}) => {
  const tones = {
    neutral: 'text-gray-500 hover:text-gray-900 hover:bg-gray-100',
    danger: 'text-gray-500 hover:text-red-600 hover:bg-red-50',
    primary: 'text-gray-500 hover:text-blue-700 hover:bg-blue-50',
  };
  return (
    <button
      type={props.type ?? 'button'}
      className={`w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-xl sm:rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${tones[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

interface BadgeProps {
  children: React.ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ children, tone = 'neutral', className = '' }) => {
  const tones = {
    neutral: 'bg-gray-100 text-gray-600',
    success: 'bg-green-50 text-green-700',
    warning: 'bg-amber-50 text-amber-700',
    danger: 'bg-red-50 text-red-600',
    info: 'bg-blue-50 text-blue-700',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className = '',
  ...props
}) => (
  <input
    className={`w-full min-h-[44px] sm:min-h-[40px] bg-white border border-gray-200 rounded-xl sm:rounded-lg px-3.5 py-2.5 text-base sm:text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all ${className}`}
    {...props}
  />
);

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({
  className = '',
  ...props
}) => (
  <textarea
    className={`w-full bg-white border border-gray-200 rounded-xl sm:rounded-lg px-3.5 py-2.5 text-base sm:text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all resize-none ${className}`}
    {...props}
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <select
    className={`w-full min-h-[44px] sm:min-h-[40px] bg-white border border-gray-200 rounded-xl sm:rounded-lg px-3.5 py-2.5 text-base sm:text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all cursor-pointer ${className}`}
    {...props}
  >
    {children}
  </select>
);

export const Field: React.FC<{ label: string; hint?: string; error?: string; children: React.ReactNode }> = ({
  label,
  hint,
  error,
  children,
}) => (
  <div className="space-y-1.5 min-w-0">
    <label className="block text-xs font-semibold text-gray-700">{label}</label>
    {children}
    {error ? (
      <p className="text-xs font-medium text-red-600">{error}</p>
    ) : (
      hint && <p className="text-xs text-gray-400 leading-relaxed">{hint}</p>
    )}
  </div>
);
