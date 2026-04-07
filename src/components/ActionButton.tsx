// Large, high-contrast action button — designed for workshop/factory floor use
// Minimal cognitive load: one button = one action
import { ReactNode } from 'react';

interface Props {
  onClick: () => void;
  children: ReactNode;
  variant?: 'primary' | 'success' | 'danger' | 'warning';
  disabled?: boolean;
  size?: 'md' | 'lg' | 'xl';
  pulse?: boolean;
}

const variantStyles = {
  primary: 'bg-primary hover:bg-primary-hover active:bg-blue-800',
  success: 'bg-success hover:bg-green-600 active:bg-green-700',
  danger: 'bg-danger hover:bg-red-600 active:bg-red-700',
  warning: 'bg-warning hover:bg-amber-600 active:bg-amber-700 text-black',
};

const sizeStyles = {
  md: 'px-6 py-3 text-base rounded-xl',
  lg: 'px-8 py-4 text-xl rounded-2xl',
  xl: 'px-10 py-6 text-2xl rounded-2xl min-h-[80px]',
};

export function ActionButton({ onClick, children, variant = 'primary', disabled, size = 'lg', pulse }: Props) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        ${variantStyles[variant]} ${sizeStyles[size]}
        font-bold text-white transition-all duration-150
        disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:scale-100
        hover:scale-[1.02] active:scale-[0.98]
        ${pulse ? 'pulse-glow' : ''}
        w-full cursor-pointer select-none
      `}
    >
      {children}
    </button>
  );
}
