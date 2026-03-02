
import React from 'react';
import { cn } from '../../lib/utils';

interface CardProps {
  children: React.ReactNode;
  header?: React.ReactNode;
  /**
   * Optional title string that renders in a standard header style if 'header' prop is not provided.
   * Fixes Property 'title' does not exist on type 'IntrinsicAttributes & CardProps'.
   */
  title?: string;
  footer?: React.ReactNode;
  className?: string;
  /**
   * Optional style object for inline CSS.
   * Fixes Property 'style' does not exist on type 'IntrinsicAttributes & CardProps'.
   */
  style?: React.CSSProperties;
  onClick?: () => void;
}

const Card: React.FC<CardProps> = ({ children, header, title, footer, className, style, onClick }) => {
  return (
    <div 
      className={cn(
        "bg-background-card border border-border rounded-xl overflow-hidden flex flex-col transition-all",
        onClick && "cursor-pointer hover:border-primary/50 hover:shadow-lg active:scale-[0.99]",
        className
      )}
      style={style}
      onClick={onClick}
    >
      {(header || title) && (
        <div className="px-6 py-4 border-b border-border">
          {header || (title && <h3 className="font-bold text-lg">{title}</h3>)}
        </div>
      )}
      <div className="flex-1 p-6">
        {children}
      </div>
      {footer && (
        <div className="px-6 py-4 border-t border-border bg-background-elevated/50">
          {footer}
        </div>
      )}
    </div>
  );
};

export default Card;
