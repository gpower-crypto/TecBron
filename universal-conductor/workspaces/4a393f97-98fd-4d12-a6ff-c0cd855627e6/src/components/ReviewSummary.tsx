import React from 'react';
import { Star } from 'lucide-react';

const ReviewSummary: React.FC = () => {
  const ratings = [
    { label: '5', count: 2, percentage: 100 },
    { label: '4', count: 0, percentage: 0 },
    { label: '3', count: 0, percentage: 0 },
    { label: '2', count: 0, percentage: 0 },
    { label: '1', count: 0, percentage: 0 },
  ];

  return (
    <div className="flex flex-col md:flex-row gap-[55px] bg-[#F5F4F4] px-[56px] py-[36px] pb-[84px] w-full">
      {/* Overall Rating */}
      <div className="flex flex-col gap-[15px] flex-1">
        <h3 className="text-[16px] font-semibold text-[#262626] leading-[1.5] tracking-[0.0125em]">
          5.0 Overall Rating
        </h3>
        <div className="flex gap-[4px]">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className="w-[22px] h-[22px] fill-[#262626] text-[#262626]" />
          ))}
        </div>
      </div>

      {/* Rating Bars */}
      <div className="flex flex-col gap-[8px] flex-1">
        {ratings.map((rating) => (
          <div key={rating.label} className="flex items-center gap-[4px] w-full">
            <span className="text-[12px] text-[#737373] w-[10px]">{rating.label}</span>
            <Star className="w-[18px] h-[18px] fill-[#262626] text-[#262626]" />
            <div className="flex-1 h-[6px] bg-[#DDDBDC] relative">
              <div
                className="absolute left-0 top-0 h-full bg-[#262626]"
                style={{ width: `${rating.percentage}%` }}
              />
            </div>
            <span className="text-[12px] text-[#737373] w-[10px] text-right">{rating.count}</span>
          </div>
        ))}
      </div>

      {/* Fit Scale */}
      <div className="flex flex-col flex-1">
        <h3 className="text-[16px] font-semibold text-[#262626] leading-[1.5] tracking-[0.0125em]">
          Runs slightly large
        </h3>
        <div className="flex gap-[4px] pt-[16px] pb-[8px]">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className={`h-[8px] flex-1 ${i === 3 ? 'bg-[#262626]' : 'bg-[#DDDBDC]'}`}
            />
          ))}
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[12px] text-[#262626]">Run small</span>
          <span className="text-[12px] text-[#262626]">Run large</span>
        </div>
      </div>
    </div>
  );
};

export default ReviewSummary;
