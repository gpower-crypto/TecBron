import React from 'react';
import ArrowRight from './ArrowRight';

interface FeaturedShopCardProps {
  title: string;
  image: string;
}

const FeaturedShopCard: React.FC<FeaturedShopCardProps> = ({ title, image }) => {
  return (
    <div
      className="flex flex-col items-end justify-end gap-3 p-4 bg-cover bg-no-repeat h-[262px] flex-grow"
      style={{ backgroundImage: `url(${image})` }}
    >
      <h3 className="text-white text-[24px] font-semibold leading-[1.385em] text-left">
        {title}
      </h3>
      <ArrowRight className="w-6 h-6" stroke="#FFFFFF" strokeWidth="2px" />
    </div>
  );
};

export default FeaturedShopCard;
