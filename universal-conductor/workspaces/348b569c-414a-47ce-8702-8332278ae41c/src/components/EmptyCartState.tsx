import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

const EmptyCartState: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center py-[60px] px-[20px] text-center">
      <div className="mb-[24px] text-[#DDDBDC]">
        <ShoppingBag size={64} strokeWidth={1} />
      </div>
      <h2 className="text-[20px] font-semibold text-[#000000] mb-[8px]">Your cart is empty</h2>
      <p className="text-[14px] text-[#737373] mb-[32px] max-w-[280px]">
        Looks like you haven't added anything to your cart yet.
      </p>
      <Button 
        onClick={() => navigate('/')}
        className="bg-[#262626] hover:bg-[#000000] text-white text-[14px] px-[40px] py-[24px] rounded-none uppercase tracking-[0.1em]"
      >
        Continue Shopping
      </Button>
    </div>
  );
};

export default EmptyCartState;
