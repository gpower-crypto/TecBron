
import React from 'react';
import { cn } from '../../lib/utils';

interface LogoProps {
  className?: string;
  isCollapsed?: boolean;
}

const Logo: React.FC<LogoProps> = ({ className, isCollapsed = false }) => {
  return (
    <div className={cn("flex items-center gap-3 font-sans font-black text-xl group select-none", className)}>
      <div className="relative flex items-center justify-center shrink-0">
        <div className="absolute inset-0 bg-primary/20 blur-lg rounded-full group-hover:bg-primary/40 transition-all duration-500 opacity-0 group-hover:opacity-100" />
        <svg 
          viewBox="0 0 24 24" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg" 
          className="w-7 h-7 relative z-10 group-hover:rotate-[15deg] transition-transform duration-500"
        >
          <path 
            d="M12 2L3 7V17L12 22L21 17V7L12 2Z" 
            stroke="currentColor" 
            strokeWidth="2.5" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            className="text-primary transition-all duration-300 group-hover:stroke-[3px]"
          />
          <path 
            d="M12 22V12" 
            stroke="currentColor" 
            strokeWidth="1.5" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            className="text-primary/40"
          />
          <path 
            d="M21 7L12 12L3 7" 
            stroke="currentColor" 
            strokeWidth="1.5" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            className="text-primary/40"
          />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" className="text-primary animate-pulse shadow-primary/50 shadow-lg" />
        </svg>
      </div>
      {!isCollapsed && (
        <span className="tracking-tight leading-none overflow-hidden animate-in fade-in slide-in-from-left-2 duration-300">
          Code<span className="text-primary">Forge</span>
        </span>
      )}
    </div>
  );
};

export default Logo;
