import { FC } from 'react';
import { Separator } from "@/components/ui/separator";

interface TypeScaleRowProps {
  label: string;
  bookText: string;
  demiText: string;
  bookStyle?: string; // Custom Tailwind classes for specific font styles
  demiStyle?: string; // Custom Tailwind classes for specific font styles
}

/**
 * TypeScaleRow component (ID: 11:2503)
 * Used to display typography scale comparisons.
 */
const TypeScaleRow: FC<TypeScaleRowProps> = ({
  label,
  bookText,
  demiText,
  bookStyle = "",
  demiStyle = ""
}) => {
  return (
    <div className="flex flex-col gap-[32px] self-stretch w-full">
      {/* Header Section (ID: 11:2504) */}
      <div className="flex flex-col self-stretch">
        <div className="flex flex-row items-center gap-[16px] pb-[16px] self-stretch">
          <h3 className="text-[#767676] font-['Helvetica_Now_Text',_sans-serif] font-normal text-[16px] leading-[2em] text-left">
            {label}
          </h3>
        </div>
        {/* Separator representing the 1px bottom stroke (ID: 11:2504 stroke) */}
        <Separator className="bg-[#E4E4E4] h-[1px]" />
      </div>

      {/* Content Section (ID: 11:2674) */}
      <div className="flex flex-row justify-stretch items-stretch gap-[32px] self-stretch">
        {/* Display Book (ID: 11:2506) */}
        <div className={`flex-1 text-black text-left ${bookStyle}`}>
          {bookText}
        </div>
        {/* Display Demi (ID: 11:2690) */}
        <div className={`flex-1 text-black text-left ${demiStyle}`}>
          {demiText}
        </div>
      </div>
    </div>
  );
};

export default TypeScaleRow;
