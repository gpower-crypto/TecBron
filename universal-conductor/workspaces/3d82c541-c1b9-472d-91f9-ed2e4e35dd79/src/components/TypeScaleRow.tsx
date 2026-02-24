import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

interface TypeScaleRowProps {
  /** The scale name, e.g., "Display 900" (ID: 11:2505) */
  heading: string;
  /** The text to display for the 'Book' weight (ID: 11:2506) */
  bookLabel: string;
  /** The text to display for the 'Demi' weight (ID: 11:2690) */
  demiLabel: string;
  /** Tailwind classes for the 'Book' weight typography style */
  bookClassName?: string;
  /** Tailwind classes for the 'Demi' weight typography style */
  demiClassName?: string;
}

/**
 * TypeScaleRow component (ID: 11:2503)
 * Displays a heading and two weight variations of a typography scale.
 */
const TypeScaleRow = ({
  heading,
  bookLabel,
  demiLabel,
  bookClassName,
  demiClassName,
}: TypeScaleRowProps) => {
  return (
    <div className="flex flex-col gap-[32px] w-full self-stretch">
      {/* Header section (ID: 11:2504) */}
      <div className="flex flex-col">
        <div className="flex flex-row items-center gap-[16px] pb-[16px]">
          <h3 className="text-[16px] font-[400] leading-[2em] text-[#767676]">
            {heading}
          </h3>
        </div>
        {/* Separator representing the stroke_URURJP (ID: 11:2504 border-bottom) */}
        <Separator className="bg-[#E4E4E4] h-[1px]" />
      </div>
      
      {/* Content Row: Displays the typography examples (ID: 11:2674) */}
      <div className="flex flex-row gap-[32px] items-baseline self-stretch">
        {/* Book weight example (ID: 11:2506) */}
        <div className={cn("text-[#000000] flex-1", bookClassName)}>
          {bookLabel}
        </div>
        {/* Demi weight example (ID: 11:2690) */}
        <div className={cn("text-[#000000] flex-1", demiClassName)}>
          {demiLabel}
        </div>
      </div>
    </div>
  );
};

export default TypeScaleRow;
