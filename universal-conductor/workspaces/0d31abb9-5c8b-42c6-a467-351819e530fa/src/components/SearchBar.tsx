import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const SearchBar = () => {
  return (
    <div className="flex items-center px-[16px] py-[16px] gap-[10px] bg-[#F5F4F4] rounded-md">
      <Input
        placeholder="Search"
        className="flex-1 text-[12px] font-normal placeholder:text-[#737373] placeholder:text-[12px] placeholder:font-normal border-none focus-visible:ring-0 focus-visible:ring-transparent focus-visible:ring-offset-0 p-0 h-auto bg-transparent shadow-none"
        style={{
          fontFamily: 'Maison Neue',
          lineHeight: '1.333em',
          letterSpacing: '1.666%',
        }}
      />
      <Button
        variant="ghost"
        className="text-[#737373] text-[12px] font-normal p-0 h-auto hover:bg-transparent hover:text-[#737373]"
        style={{
          fontFamily: 'Maison Neue',
          lineHeight: '1.333em',
          letterSpacing: '1.666%',
        }}
      >
        Cancel
      </Button>
    </div>
  );
};

export default SearchBar;
