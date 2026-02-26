import React from 'react';
import { Minus, Plus } from 'lucide-react';

interface QuantitySelectorProps {
  quantity: number;
  onIncrease: () => void;
  onDecrease: () => void;
}

const QuantitySelector: React.FC<QuantitySelectorProps> = ({ quantity, onIncrease, onDecrease }) => {
  return (
    <div className="flex items-center gap-[15px] border border-[#DDDBDC] px-[12px] py-[8px] h-[40px]">
      <button 
        onClick={onDecrease}
        className="text-[#262626] hover:opacity-70 transition-opacity"
        aria-label="Decrease quantity"
      >
        <Minus size={12} />
      </button>
      <span className="text-[12px] font-normal text-[#000000] min-w-[8px] text-center">
        {quantity}
      </span>
      <button 
        onClick={onIncrease}
        className="text-[#262626] hover:opacity-70 transition-opacity"
        aria-label="Increase quantity"
      >
        <Plus size={12} />
      </button>
    </div>
  );
};

export default QuantitySelector;
