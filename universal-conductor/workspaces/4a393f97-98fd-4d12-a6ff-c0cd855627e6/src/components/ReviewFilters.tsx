import React from 'react';
import { List, ChevronDown } from 'lucide-react';

const ReviewFilters: React.FC = () => {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-center gap-[40px] w-full mt-[40px] mb-[40px]">
      <button className="flex items-center gap-[10px] px-[16px] py-[16px] border border-[#DDDBDC] w-full sm:w-[240px] hover:bg-gray-50 transition-colors">
        <span className="text-[24px] font-semibold text-black leading-[1.385] flex-1 text-left">
          Filter
        </span>
        <List className="w-[24px] h-[24px] text-[#262626]" />
      </button>

      <button className="flex items-center gap-[10px] px-[16px] py-[16px] border border-[#DDDBDC] w-full sm:w-[240px] hover:bg-gray-50 transition-colors">
        <div className="flex flex-col items-start flex-1">
          <span className="text-[24px] font-semibold text-black leading-[1.385]">
            Sort by:
          </span>
          <span className="text-[12px] text-[#737373]">
            Highest to Lowest Rating
          </span>
        </div>
        <ChevronDown className="w-[24px] h-[24px] text-[#262626]" />
      </button>
    </div>
  );
};

export default ReviewFilters;
