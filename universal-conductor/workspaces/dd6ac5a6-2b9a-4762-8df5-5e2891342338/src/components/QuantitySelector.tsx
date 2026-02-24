import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { Button } from "@/components/ui/button";

interface QuantitySelectorProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
}

/**
 * QuantitySelector component based on Figma ID 11:1817.
 */
const QuantitySelector: React.FC<QuantitySelectorProps> = ({
  value,
  onChange,
  className = '',
}) => {
  const handleDecrement = () => {
    if (value > 1) onChange(value - 1);
  };

  const handleIncrement = () => {
    onChange(value + 1);
  };

  return (
    <div
      className={`inline-flex flex-row items-center border border-[#DDDBDC] ${className}`}
      style={{
        padding: '12px', // layout_0SIVIU
        gap: '15px',     // layout_0SIVIU
      }}
    >
      <button
        onClick={handleDecrement}
        className="w-3 h-3 flex items-center justify-center text-[#262626] hover:opacity-70 transition-opacity"
      >
        <Minus size={12} />
      </button>
      
      <span
        style={{
          fontFamily: '"Maison Neue", sans-serif',
          fontWeight: 400,
          fontSize: '12px',
          lineHeight: '1.333em',
          color: '#000000',
          minWidth: '1em',
          textAlign: 'center',
        }}
      >
        {value}
      </span>

      <button
        onClick={handleIncrement}
        className="w-3 h-3 flex items-center justify-center text-[#262626] hover:opacity-70 transition-opacity"
      >
        <Plus size={12} />
      </button>
    </div>
  );
};

export default QuantitySelector;
