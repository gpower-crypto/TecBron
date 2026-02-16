
import React from 'react';
import { cn } from '../../lib/utils';

interface TooltipProps {
  content: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactNode;
}

const Tooltip: React.FC<TooltipProps> = ({ content, position = 'top', children }) => {
  const positions = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
    left: "right-full top-1/2 -translate-y-1/2 mr-2",
    right: "left-full top-1/2 -translate-y-1/2 ml-2"
  };

  return (
    <div className="relative group inline-block">
      {children}
      <div className={cn(
        "absolute z-50 invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-200 px-2 py-1 bg-foreground-primary text-background rounded text-xs whitespace-nowrap pointer-events-none",
        positions[position]
      )}>
        {content}
        {/* Arrow could be added here */}
      </div>
    </div>
  );
};

export default Tooltip;
