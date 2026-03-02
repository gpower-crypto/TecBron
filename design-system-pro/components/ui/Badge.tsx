
import React from 'react';
import { cn } from '../../lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info' | 'pulse';
  className?: string;
}

const Badge: React.FC<BadgeProps> = ({ children, variant = 'default', className }) => {
  const variants = {
    default: "bg-background-elevated text-foreground-secondary border-border",
    success: "bg-success/10 text-success border-success/20",
    warning: "bg-warning/10 text-warning border-warning/20",
    error: "bg-error/10 text-error border-error/20",
    info: "bg-primary/10 text-primary border-primary/20",
    pulse: "bg-primary/10 text-primary border-primary/20 animate-pulse ring-2 ring-primary/20",
  };

  return (
    <span className={cn(
      "px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border inline-flex items-center transition-colors shrink-0",
      variants[variant],
      className
    )}>
      {variant === 'pulse' && <span className="w-1 h-1 bg-primary rounded-full mr-1.5" />}
      {children}
    </span>
  );
};

export default Badge;
