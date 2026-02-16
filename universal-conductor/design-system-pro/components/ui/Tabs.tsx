
import React from 'react';
import { cn } from '../../lib/utils';

interface TabsProps {
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ value, onValueChange, children, className }) => {
  return (
    <div className={cn("space-y-4", className)}>
      {React.Children.map(children, child => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child as React.ReactElement<any>, { activeValue: value, onValueChange });
        }
        return child;
      })}
    </div>
  );
};

export const TabList: React.FC<{ children: React.ReactNode, activeValue?: string, onValueChange?: (v: string) => void, className?: string }> = ({ children, activeValue, onValueChange, className }) => {
  return (
    <div className={cn("flex p-1 bg-background-elevated rounded-lg border border-border w-fit", className)}>
      {React.Children.map(children, child => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child as React.ReactElement<any>, { activeValue, onValueChange });
        }
        return child;
      })}
    </div>
  );
};

// Added className to Tab props and applied data-state for styling hooks
export const Tab: React.FC<{ value: string, children: React.ReactNode, activeValue?: string, onValueChange?: (v: string) => void, className?: string }> = ({ value, children, activeValue, onValueChange, className }) => {
  const isActive = activeValue === value;
  return (
    <button
      onClick={() => onValueChange?.(value)}
      data-state={isActive ? 'active' : 'inactive'}
      className={cn(
        "px-4 py-1.5 text-sm font-medium rounded-md transition-all",
        isActive 
          ? "bg-background shadow-sm text-primary" 
          : "text-foreground-secondary hover:text-foreground-primary",
        className
      )}
    >
      {children}
    </button>
  );
};

export const TabPanel: React.FC<{ value: string, children: React.ReactNode, activeValue?: string }> = ({ value, children, activeValue }) => {
  if (value !== activeValue) return null;
  return (
    <div className="animate-in fade-in slide-in-from-top-2 duration-200">
      {children}
    </div>
  );
};
