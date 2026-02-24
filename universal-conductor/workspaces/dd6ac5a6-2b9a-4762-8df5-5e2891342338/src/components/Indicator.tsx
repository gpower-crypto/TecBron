import React from 'react';
import { cn } from "@/lib/utils";

interface IndicatorProps {
  count: number;
  activeIndex: number;
  className?: string;
}

/**
 * Indicator component based on Figma ID 4:287.
 * Used for carousels or pagination dots.
 */
const Indicator: React.FC<IndicatorProps> = ({
  count,
  activeIndex,
  className = '',
}) => {
  return (
    <div className={cn("flex flex-row gap-3", className)}>
      {[...Array(count)].map((_, i) => (
        <div
          key={i}
          className="rounded-full transition-colors duration-200"
          style={{
            width: '7px',
            height: '7px',
            backgroundColor: i === activeIndex ? '#262626' : '#DDDBDC', // 500 vs 200
          }}
        />
      ))}
    </div>
  );
};

export default Indicator;
