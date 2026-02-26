import React from 'react';

interface StoreCardProps {
  city: string;
  location: string;
  image: string;
}

const StoreCard = ({ city, location, image }: StoreCardProps) => {
  return (
    <div className="flex flex-col gap-[8px] w-full group cursor-pointer">
      <div className="w-full h-[280px] overflow-hidden bg-[#F5F4F4]">
        <img 
          src={image} 
          alt={`${city} - ${location}`} 
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-col gap-[4px]">
        <span className="text-[10px] text-[#262626] uppercase tracking-[0.1em] font-medium">
          {city}
        </span>
        <h3 className="text-[16px] text-[#262626] tracking-[0.04em] font-normal">
          {location}
        </h3>
      </div>
    </div>
  );
};

export default StoreCard;
