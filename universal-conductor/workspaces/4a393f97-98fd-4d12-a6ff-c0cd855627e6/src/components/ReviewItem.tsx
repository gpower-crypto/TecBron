import React from 'react';
import { Star, CheckCircle } from 'lucide-react';

interface ReviewItemProps {
  author: string;
  verified: boolean;
  height: string;
  weight: string;
  bodyType: string;
  sizePurchased: string;
  usualSize: string;
  rating: number;
  title: string;
  content: string;
  date: string;
  isLast?: boolean;
}

const ReviewItem: React.FC<ReviewItemProps> = ({
  author,
  verified,
  height,
  weight,
  bodyType,
  sizePurchased,
  usualSize,
  rating,
  title,
  content,
  date,
  isLast = false,
}) => {
  return (
    <div className={`flex flex-col w-full py-[40px] ${!isLast ? 'border-b border-[#DDDBDC]' : ''} ${author === 'ElizabethRBklyn' ? 'pt-0' : ''}`}>
      <div className="flex flex-col md:flex-row gap-[10px] w-full">
        {/* User Info Column */}
        <div className="w-full md:w-[230px] shrink-0 flex flex-col">
          <span className="text-[16px] font-semibold text-black leading-[1.5] tracking-[0.0125em]">
            {author}
          </span>
          {verified && (
            <div className="flex items-center gap-[4px] py-[8px] pb-[20px]">
              <div className="bg-[#262626] rounded-full p-[2px]">
                <CheckCircle className="w-[14px] h-[14px] text-white" />
              </div>
              <span className="text-[12px] text-[#262626]">Verified</span>
            </div>
          )}
          <div className="flex flex-col gap-[4px]">
            <div className="flex items-center gap-[4px]">
              <span className="text-[12px] font-semibold text-[#262626]">Height:</span>
              <span className="text-[12px] text-[#262626]">{height}</span>
            </div>
            <div className="flex items-center gap-[4px]">
              <span className="text-[12px] font-semibold text-[#262626]">Weight (lbs):</span>
              <span className="text-[12px] text-[#262626]">{weight}</span>
            </div>
            <div className="flex items-center gap-[4px]">
              <span className="text-[12px] font-semibold text-[#262626]">Body Type:</span>
              <span className="text-[12px] text-[#262626]">{bodyType}</span>
            </div>
            <div className="flex items-center gap-[4px]">
              <span className="text-[12px] font-semibold text-[#262626]">Size Purchased:</span>
              <span className="text-[12px] text-[#262626]">{sizePurchased}</span>
            </div>
            <div className="flex items-center gap-[4px]">
              <span className="text-[12px] font-semibold text-[#262626]">Usual Size:</span>
              <span className="text-[12px] text-[#262626]">{usualSize}</span>
            </div>
          </div>
        </div>

        {/* Review Content Column */}
        <div className="flex-1 flex flex-col gap-[12px]">
          <div className="flex gap-[4px]">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-[20px] h-[20px] ${
                  i < rating ? 'fill-[#262626] text-[#262626]' : 'text-[#DDDBDC]'
                }`}
              />
            ))}
          </div>
          <h4 className="text-[16px] font-semibold text-black leading-[1.5] tracking-[0.0125em]">
            {title}
          </h4>
          <p className="text-[14px] text-black leading-[1.2] tracking-[0.1em]">
            {content}
          </p>
        </div>

        {/* Date Column */}
        <div className="shrink-0 pt-1">
          <span className="text-[12px] text-[#737373] whitespace-nowrap">
            {date}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ReviewItem;
