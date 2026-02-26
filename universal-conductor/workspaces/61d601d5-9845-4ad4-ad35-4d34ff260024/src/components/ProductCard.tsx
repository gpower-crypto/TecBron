import React from 'react';
import { Star, ShoppingCart } from 'lucide-react';

interface ProductCardProps {
  image: string;
  title: string;
  price: string;
  rating?: number;
  reviews?: number;
}

const ProductCard = ({ image, title, price, rating = 4.5, reviews = 120 }: ProductCardProps) => {
  return (
    <div className="flex flex-col gap-[12px] group cursor-pointer">
      <div className="relative aspect-[3/4] overflow-hidden bg-[#F5F4F4]">
        <img 
          src={image} 
          alt={title} 
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <button className="absolute bottom-[16px] left-[16px] right-[16px] h-[40px] bg-white text-[#262626] text-[12px] font-semibold uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-[8px] border border-[#262626] hover:bg-[#262626] hover:text-white">
          <ShoppingCart className="w-[14px] h-[14px]" />
          Add to Cart
        </button>
      </div>
      <div className="flex flex-col gap-[4px]">
        <div className="flex justify-between items-start">
          <h3 className="text-[14px] text-[#262626] font-medium leading-tight flex-1 pr-2">
            {title}
          </h3>
          <span className="text-[14px] text-[#262626] font-semibold">
            {price}
          </span>
        </div>
        <div className="flex items-center gap-[4px]">
          <div className="flex items-center">
            {[...Array(5)].map((_, i) => (
              <Star 
                key={i} 
                className={`w-[12px] h-[12px] ${i < Math.floor(rating) ? 'fill-[#262626] text-[#262626]' : 'text-[#DDDBDC]'}`} 
              />
            ))}
          </div>
          <span className="text-[12px] text-[#737373]">({reviews})</span>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
