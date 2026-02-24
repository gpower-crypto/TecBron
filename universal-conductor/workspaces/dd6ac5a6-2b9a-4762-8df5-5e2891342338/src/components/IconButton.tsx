import React from 'react';
import { cn } from "@/lib/utils";

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

/**
 * IconButton component based on Figma ID 4:431.
 */
const IconButton: React.FC<IconButtonProps> = ({ children, className, ...props }) => {
  return (
    <button
      className={cn(
        "flex items-center justify-center bg-white rounded-full transition-shadow hover:shadow-md",
        className
      )}
      style={{
        width: '30px',
        height: '30px',
      }}
      {...props}
    >
      {children}
    </button>
  );
};

export default IconButton;
