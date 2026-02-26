import React from 'react';
import { Button } from "@/components/ui/button";

interface CartSummaryProps {
  subtotal: number;
  itemCount: number;
  onCheckout: () => void;
}

const CartSummary: React.FC<CartSummaryProps> = ({ subtotal, itemCount, onCheckout }) => {
  return (
    <div className="flex flex-col gap-[32px] p-[20px] bg-white shadow-[0px_-6px_18px_0px_rgba(0,0,0,0.25)] mt-auto border-t border-[#DDDBDC]">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-[4px]">
          <span className="text-[16px] font-semibold text-[#000000]">Subtotal</span>
          <span className="text-[14px] text-[#000000]">({itemCount} {itemCount === 1 ? 'item' : 'items'})</span>
        </div>
        <span className="text-[16px] font-semibold text-[#000000]">${subtotal}</span>
      </div>
      
      <div className="flex flex-col gap-[10px]">
        <Button 
          onClick={onCheckout}
          className="w-full bg-[#262626] hover:bg-[#000000] text-white text-[14px] font-normal py-[24px] rounded-none uppercase tracking-[0.1em]"
        >
          Continue to Checkout
        </Button>
        <p className="text-[12px] font-semibold text-[#000000] text-center">
          Psst, get it now before it sells out.
        </p>
      </div>
    </div>
  );
};

export default CartSummary;
