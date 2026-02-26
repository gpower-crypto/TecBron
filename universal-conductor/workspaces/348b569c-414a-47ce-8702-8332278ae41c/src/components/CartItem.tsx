import React from 'react';
import { Trash2 } from 'lucide-react';
import QuantitySelector from './QuantitySelector';

interface CartItemProps {
  id: string;
  image: string;
  title: string;
  variant: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  quantity: number;
  onUpdateQuantity: (id: string, newQuantity: number) => void;
  onRemove: (id: string) => void;
}

const CartItem: React.FC<CartItemProps> = ({
  id,
  image,
  title,
  variant,
  price,
  originalPrice,
  discount,
  quantity,
  onUpdateQuantity,
  onRemove,
}) => {
  return (
    <div className="flex gap-[16px] w-full group/item">
      <div className="w-[70px] h-[100px] flex-shrink-0 overflow-hidden">
        <img 
          src={image} 
          alt={title} 
          className="w-full h-full object-cover transition-transform duration-500 ease-in-out group-hover/item:scale-110"
        />
      </div>
      <div className="flex flex-col justify-between flex-grow py-[2px]">
        <div className="flex justify-between items-start gap-[12px]">
          <div className="flex flex-col gap-[4px]">
            <h3 className="text-[14px] leading-[1.2] text-[#000000] font-normal">
              {title}
            </h3>
            <p className="text-[12px] text-[#737373] font-normal">
              {variant}
            </p>
          </div>
          <button 
            onClick={() => onRemove(id)}
            className="text-[#737373] hover:text-[#000000] transition-colors"
            aria-label="Remove item"
          >
            <Trash2 size={14} strokeWidth={1.5} />
          </button>
        </div>
        
        <div className="flex justify-between items-center gap-[26px]">
          <div className="flex flex-col gap-[2px]">
            <div className="flex items-center gap-[4px]">
              {originalPrice && (
                <span className="text-[12px] text-[#737373] line-through">
                  ${originalPrice}
                </span>
              )}
              <span className="text-[12px] font-semibold text-[#262626]">
                ${price}
              </span>
            </div>
            {discount && (
              <span className="text-[12px] text-[#D0021B]">
                ({discount})
              </span>
            )}
          </div>
          <QuantitySelector 
            quantity={quantity} 
            onIncrease={() => onUpdateQuantity(id, quantity + 1)} 
            onDecrease={() => onUpdateQuantity(id, Math.max(1, quantity - 1))} 
          />
        </div>
      </div>
    </div>
  );
};

export default CartItem;
