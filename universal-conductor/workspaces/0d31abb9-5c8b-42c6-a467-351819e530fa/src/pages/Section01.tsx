import React from 'react';
import SearchBar from '../components/SearchBar'; // Assuming SearchBar is in components/
import { Button } from '@/components/ui/button'; // Assuming Button is from shadcn/ui

const Section01: React.FC = () => {
  // layout_P0KY50: { mode: "row", padding: "24px 326px", sizing: { horizontal: "fill", vertical: "hug" } }
  //   -> flex flex-row items-center justify-between py-6 px-[326px] w-full
  // Text/200: { fontSize: 12, fontWeight: 400, lineHeight: "1.33", letterSpacing: "1.67%", ... }
  //   -> text-xs font-normal tracking-[0.0167em] leading-[1.33]
  // fills: "300": "#737373" (dark gray)
  // fills: "200": "#DDDBDC" (light gray border/background)

  return (
    <div className="flex flex-row items-center justify-between py-6 px-[326px] w-full">
      {/* Frame 1 (6:446) containing Search text (6:445) */}
      {/* Using existing SearchBar component. Assuming it handles the input and placeholder "Search". */}
      <SearchBar />

      {/* Frame 2 (6:448) containing Cancel text (6:449) */}
      {/* Using shadcn Button */}
      <Button variant="outline" className="text-[#737373] border-[#DDDBDC] py-2 px-4 rounded-md">
        Cancel
      </Button>
    </div>
  );
};

export default Section01;
