import React from 'react';

interface ProductCardProps {
  image: string;
  title: string;
  price: string;
  originalPrice?: string;
  color: string;
  className?: string;
}

const ProductCard: React.FC<ProductCardProps> = ({
  image,
  title,
  price,
  originalPrice,
  color,
  className = '',
}) => {
  return (
    <div className={`flex flex-col gap-[10px] w-full ${className}`}>
      <div className="w-full h-[392px] overflow-hidden bg-[#F5F4F4]">
        <img
          src={image}
          alt={title}
          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
        />
      </div>
      <div className="flex flex-col gap-[3px] w-full">
        <div className="flex justify-between items-start py-[8px] gap-[12px]">
          <h3 className="text-[12px] font-normal leading-[1.33] tracking-[0.016em] text-[#262626] uppercase">
            {title}
          </h3>
          <div className="flex gap-[4px] items-center">
            {originalPrice && (
              <span className="text-[12px] font-normal leading-[1.33] tracking-[0.016em] text-[#DDDBDC] line-through">
                {originalPrice}
              </span>
            )}
            <span className="text-[12px] font-semibold leading-[1.33] tracking-[0.016em] text-[#262626]">
              {price}
            </span>
          </div>
        </div>
        <p className="text-[12px] font-normal leading-[1.33] tracking-[0.016em] text-[#737373]">
          {color}
        </p>
      </div>
    </div>
  );
};

export default ProductCard;
