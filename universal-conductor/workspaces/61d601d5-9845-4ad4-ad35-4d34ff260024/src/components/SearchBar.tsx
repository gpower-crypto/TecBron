import React from 'react';
import { Search, ChevronDown } from 'lucide-react';

const SearchBar = () => {
  return (
    <div className="flex items-center w-full max-w-[600px] h-[40px] bg-white border border-[#DDDBDC] px-[12px] gap-[10px]">
      <Search className="w-[16px] h-[16px] text-[#737373]" />
      <input 
        type="text" 
        placeholder="Search products..." 
        className="flex-1 h-full text-[14px] outline-none placeholder:text-[#737373]"
      />
      <div className="h-[20px] w-[1px] bg-[#DDDBDC]" />
      <button className="flex items-center gap-[4px] text-[12px] text-[#262626] uppercase font-medium">
        All Categories
        <ChevronDown className="w-[12px] h-[12px]" />
      </button>
    </div>
  );
};

export default SearchBar;
