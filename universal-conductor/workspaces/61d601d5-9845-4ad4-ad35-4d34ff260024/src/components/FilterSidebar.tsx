import React from 'react';
import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";

const FilterSidebar = () => {
  return (
    <aside className="w-[240px] flex flex-col gap-[24px] pr-[20px]">
      <div className="flex justify-between items-center pb-[16px] border-b border-[#DDDBDC]">
        <h2 className="text-[16px] font-semibold uppercase tracking-wider">Filters</h2>
        <button className="text-[12px] text-[#737373] underline hover:text-[#262626]">Clear All</button>
      </div>

      <Accordion type="multiple" defaultValue={["category", "price", "size"]}>
        <AccordionItem value="category" className="border-b-[#DDDBDC]">
          <AccordionTrigger className="text-[14px] uppercase tracking-wider font-medium py-[16px]">Category</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-col gap-[12px]">
              {["Tees", "Denim", "Outerwear", "Shoes", "Accessories"].map((item) => (
                <div key={item} className="flex items-center gap-[10px]">
                  <Checkbox id={item} />
                  <label htmlFor={item} className="text-[14px] text-[#262626] cursor-pointer">{item}</label>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="price" className="border-b-[#DDDBDC]">
          <AccordionTrigger className="text-[14px] uppercase tracking-wider font-medium py-[16px]">Price Range</AccordionTrigger>
          <AccordionContent className="px-[10px] pt-[10px] pb-[20px]">
            <Slider defaultValue={[0, 500]} max={1000} step={1} />
            <div className="flex justify-between mt-[16px]">
              <span className="text-[12px] text-[#737373]">$0</span>
              <span className="text-[12px] text-[#737373]">$1000</span>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="size" className="border-b-[#DDDBDC]">
          <AccordionTrigger className="text-[14px] uppercase tracking-wider font-medium py-[16px]">Size</AccordionTrigger>
          <AccordionContent>
            <div className="grid grid-cols-4 gap-[8px]">
              {["XXS", "XS", "S", "M", "L", "XL", "XXL"].map((size) => (
                <button 
                  key={size} 
                  className="h-[32px] border border-[#DDDBDC] text-[12px] flex items-center justify-center hover:border-[#262626] transition-colors"
                >
                  {size}
                </button>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </aside>
  );
};

export default FilterSidebar;
