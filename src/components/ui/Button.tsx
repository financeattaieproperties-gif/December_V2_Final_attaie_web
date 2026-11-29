import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, disabled, children, ...props }, ref) => {
    const { t } = useTranslation();
    const baseStyles =
      'inline-flex items-center justify-center font-semibold rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed';

    const variants = {
      primary: 'ap-ui-primary',
      secondary: 'ap-ui-secondary hover:bg-brand-cream',
      outline: 'ap-ui-secondary hover:bg-brand-gold-lt',
      ghost: 'bg-transparent text-brand-navy border border-transparent hover:bg-brand-gold-lt',
    };

    const sizes = {
      sm: 'h-9 px-4 text-sm',
      md: 'h-11 px-6 text-base',
      lg: 'h-14 px-8 text-lg',
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={loading || disabled}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && (
          <>
            <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
            <span className="sr-only">{t('nav.loading')}</span>
          </>
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
